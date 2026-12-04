package httpserver

import (
	"context"
	"errors"
	"io"
	"net/http"
	"sync"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/ictsc/ictsc-regalia/backend/internal/session"
)

// StreamLimits bounds the SSE streams one API instance serves. Zero or less
// disables a limit. The counts live in this process only: an account may
// hold up to its limit on every instance, so its real maximum is the limit
// times the number of instances.
type StreamLimits struct {
	// PerContestant and PerAdmin bound the open streams of one account,
	// deployments and answers together. A stream over the limit is refused
	// with 429; open streams are never closed to make room.
	PerContestant int
	PerAdmin      int
	// PerInstance caps every stream this instance serves, as a safety valve
	// against memory exhaustion. A stream over it is refused with 503.
	PerInstance int
}

// streamRetryAfter is what a refused stream is told to wait.
const streamRetryAfter = 10 * time.Second

// streamAccount names whose limit a stream counts against: the contestant, or
// the admin by Discord ID, since display names are not unique. An admin
// impersonating a contestant counts against that admin's own limit, so they
// can neither use up nor be blocked by the contestant's own streams.
// Impersonation sessions from before the Discord ID was recorded fall back to
// the admin's display name.
func streamAccount(data session.Data, limits StreamLimits) (string, int) {
	switch {
	case data.Kind == session.KindContestant && data.ImpersonatorDiscordID != "":
		return "admin:" + data.ImpersonatorDiscordID, limits.PerAdmin
	case data.Kind == session.KindContestant && data.ImpersonatedBy != "":
		return "admin-name:" + data.ImpersonatedBy, limits.PerAdmin
	case data.Kind == session.KindContestant && data.ContestantName != "":
		return "contestant:" + data.ContestantName, limits.PerContestant
	case data.Kind == session.KindAdmin && data.Discord.ID != "":
		return "admin:" + data.Discord.ID, limits.PerAdmin
	case data.Kind == session.KindAdmin && data.AdminName != "":
		return "admin-name:" + data.AdminName, limits.PerAdmin
	}
	return "", 0
}

// streamCounter counts the open streams of this instance, in total and per
// account. Its zero value is ready to use.
type streamCounter struct {
	mu         sync.Mutex
	total      int
	perAccount map[string]int
}

// streamLease ties an SSE stream's slots, subscription and producer to the
// HTTP request that serves it. The stream middleware (serveStream) creates
// one per SSE request and ends it only after the response has made its last
// write and flush. Ending it closes the response pipe, waits for the
// producer goroutine to exit, then runs the registered cleanups (closing the
// subscription, giving the slots back) in reverse order. Every path is
// covered, errors and panics included, because the middleware ends it in a
// defer.
type streamLease struct {
	mu       sync.Mutex
	pipes    []*io.PipeReader
	producer chan struct{}
	cleanups []func()
}

type streamLeaseKey struct{}

func leaseFrom(ctx context.Context) *streamLease {
	lease, _ := ctx.Value(streamLeaseKey{}).(*streamLease)
	return lease
}

// onEnd registers cleanup to run when the stream ends.
func (l *streamLease) onEnd(cleanup func()) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.cleanups = append(l.cleanups, cleanup)
}

// produce starts the goroutine that writes the stream body and returns the
// body to respond with. The goroutine must return once ctx is done or a
// write fails.
func (l *streamLease) produce(write func(io.Writer)) io.Reader {
	reader, writer := io.Pipe()
	done := make(chan struct{})
	l.mu.Lock()
	l.pipes = append(l.pipes, reader)
	l.producer = done
	l.mu.Unlock()
	go func() {
		defer close(done)
		defer writer.Close()
		write(writer)
	}()
	return reader
}

func (l *streamLease) end() {
	l.mu.Lock()
	pipes, producer, cleanups := l.pipes, l.producer, l.cleanups
	l.mu.Unlock()
	for _, pipe := range pipes {
		_ = pipe.CloseWithError(io.ErrClosedPipe)
	}
	if producer != nil {
		<-producer
	}
	for i := len(cleanups) - 1; i >= 0; i-- {
		cleanups[i]()
	}
}

// acquireStream admits a stream for the current principal and returns the
// lease of its request, which gives the slots back when the response ends.
func (h *Handler) acquireStream(ctx context.Context) (*streamLease, error) {
	lease := leaseFrom(ctx)
	if lease == nil {
		return nil, errors.New("SSE handler ran outside the stream middleware")
	}
	limits := h.options.StreamLimits
	key, limit := streamAccount(principal(ctx).Session, limits)
	c := &h.streams
	c.mu.Lock()
	defer c.mu.Unlock()
	if limits.PerInstance > 0 && c.total >= limits.PerInstance {
		return nil, &core.Error{
			Status: http.StatusServiceUnavailable, Code: "stream_capacity_exceeded",
			Message: "Too many live update streams are open on this server", RetryAfter: streamRetryAfter,
		}
	}
	if key != "" && limit > 0 && c.perAccount[key] >= limit {
		return nil, &core.Error{
			Status: http.StatusTooManyRequests, Code: "stream_limit_exceeded",
			Message: "This account has too many live update streams open; close other tabs", RetryAfter: streamRetryAfter,
		}
	}
	c.total++
	if key != "" {
		if c.perAccount == nil {
			c.perAccount = make(map[string]int)
		}
		c.perAccount[key]++
	}
	lease.onEnd(func() {
		c.mu.Lock()
		defer c.mu.Unlock()
		c.total--
		if key == "" {
			return
		}
		if c.perAccount[key] <= 1 {
			delete(c.perAccount, key)
		} else {
			c.perAccount[key]--
		}
	})
	return lease, nil
}

// openStreams reports how many streams this instance holds, for tests.
func (h *Handler) openStreams() int {
	h.streams.mu.Lock()
	defer h.streams.mu.Unlock()
	return h.streams.total
}
