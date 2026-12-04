package httpserver

import (
	"context"
	"io"
	"net/http"
	"sync"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/service"
)

// sseKeepaliveInterval is a variable so tests can shorten it.
var sseKeepaliveInterval = 15 * time.Second

func subscribe(ctx context.Context, bus service.EventBus) (service.Subscription, error) {
	if bus == nil {
		return nil, nil
	}
	return bus.Subscribe(ctx)
}

func closeSubscription(subscription service.Subscription) {
	if subscription != nil {
		_ = subscription.Close()
	}
}

// streamSubscription writes a keepalive comment every 15 seconds and one SSE
// event for each bus message that mapMessage accepts, until the client goes
// away, the subscription ends or the server shuts down (ctx is done in both
// of the other cases; see serveStream). A nil subscription only sends
// keepalives. Browsers reconnect by themselves after it returns.
func (h *Handler) streamSubscription(ctx context.Context, writer io.Writer, subscription service.Subscription, mapMessage func([]byte) (event, id string, body any, ok bool)) {
	ticker := time.NewTicker(sseKeepaliveInterval)
	defer ticker.Stop()
	var messages <-chan []byte
	if subscription != nil {
		messages = subscription.Messages()
	}
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if _, err := io.WriteString(writer, ": keepalive\n\n"); err != nil {
				return
			}
		case payload, ok := <-messages:
			if !ok {
				return
			}
			event, id, body, include := mapMessage(payload)
			if include && writeSSE(writer, event, id, body) != nil {
				return
			}
		}
	}
}

// sseWriteTimeout bounds every write of an SSE response, keepalives
// included. A client that stopped reading fills the TCP buffer and blocks
// the write; past this timeout the write fails, the response ends and the
// stream gives its slots back.
var sseWriteTimeout = 30 * time.Second

// serveStream runs SSE requests under the rules every stream shares:
//   - every write and flush has sseWriteTimeout as its deadline;
//   - the request context is cancelled when the server starts shutting down
//     (done closes), so subscribing, the snapshot query and the queries made
//     for each event all stop, and the write deadline moves to now so a
//     stalled write fails at once;
//   - the stream's lease (see streamLease) ends only after the response has
//     made its last write: the pipe is closed, the context cancelled, the
//     producer has exited, and only then are the slots given back. This
//     also holds when the handler failed or panicked.
func serveStream(done <-chan struct{}, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !isSSEPath(r.URL.Path) {
			next.ServeHTTP(w, r)
			return
		}
		writer := &deadlineWriter{ResponseWriter: w, controller: http.NewResponseController(w)}
		ctx, cancel := context.WithCancel(r.Context())
		lease := &streamLease{}
		ctx = context.WithValue(ctx, streamLeaseKey{}, lease)
		finished := make(chan struct{})
		defer func() {
			close(finished)
			cancel()
			lease.end()
			// The connection may serve another request after this one.
			writer.clear()
		}()
		if done != nil {
			go func() {
				select {
				case <-done:
					cancel()
					writer.stop()
				case <-finished:
				}
			}()
		}
		next.ServeHTTP(writer, r.WithContext(ctx))
	})
}

// deadlineWriter moves the write deadline before every write and flush.
type deadlineWriter struct {
	http.ResponseWriter
	controller *http.ResponseController
	mu         sync.Mutex
	stopped    bool
}

func (w *deadlineWriter) arm() {
	w.mu.Lock()
	defer w.mu.Unlock()
	if !w.stopped {
		_ = w.controller.SetWriteDeadline(time.Now().Add(sseWriteTimeout))
	}
}

// stop fails every write from now on.
func (w *deadlineWriter) stop() {
	w.mu.Lock()
	defer w.mu.Unlock()
	w.stopped = true
	_ = w.controller.SetWriteDeadline(time.Now())
}

func (w *deadlineWriter) clear() {
	w.mu.Lock()
	defer w.mu.Unlock()
	w.stopped = true
	_ = w.controller.SetWriteDeadline(time.Time{})
}

func (w *deadlineWriter) Write(p []byte) (int, error) {
	w.arm()
	return w.ResponseWriter.Write(p)
}

func (w *deadlineWriter) Flush() {
	w.arm()
	_ = w.controller.Flush()
}

func (w *deadlineWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }
