package httpserver

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"sync"
	"testing"
	"time"
)

// stalledWriter blocks every Write like a client that stopped reading, until
// its write deadline passes.
type stalledWriter struct {
	header   http.Header
	once     sync.Once
	deadline chan struct{}
	mu       sync.Mutex
	timer    *time.Timer
}

func (w *stalledWriter) Header() http.Header { return w.header }
func (w *stalledWriter) WriteHeader(int)     {}
func (w *stalledWriter) Write([]byte) (int, error) {
	<-w.deadline
	return 0, os.ErrDeadlineExceeded
}
func (w *stalledWriter) SetWriteDeadline(at time.Time) error {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.timer != nil {
		w.timer.Stop()
		w.timer = nil
	}
	if at.IsZero() {
		return nil
	}
	expire := func() { w.once.Do(func() { close(w.deadline) }) }
	if wait := time.Until(at); wait > 0 {
		w.timer = time.AfterFunc(wait, expire)
	} else {
		expire()
	}
	return nil
}

func TestShutdownUnblocksStalledStreamWrites(t *testing.T) {
	done := make(chan struct{})
	writeErr := make(chan error, 1)
	handler := controlStreamWrites(done, http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, err := w.Write([]byte("event: ready\n\n"))
		writeErr <- err
	}))
	writer := &stalledWriter{header: http.Header{}, deadline: make(chan struct{})}
	served := make(chan struct{})
	go func() {
		handler.ServeHTTP(writer, httptest.NewRequest(http.MethodGet, "/api/v1/contestant/answers/stream", nil))
		close(served)
	}()
	select {
	case <-writeErr:
		t.Fatal("write returned before shutdown")
	case <-time.After(50 * time.Millisecond):
	}
	close(done)
	select {
	case err := <-writeErr:
		if !errors.Is(err, os.ErrDeadlineExceeded) {
			t.Fatalf("write error = %v", err)
		}
	case <-time.After(time.Second):
		t.Fatal("stalled write was not unblocked at shutdown")
	}
	<-served
}

func TestShutdownLeavesOrdinaryResponsesAlone(t *testing.T) {
	done := make(chan struct{})
	close(done)
	handler := controlStreamWrites(done, http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		time.Sleep(20 * time.Millisecond)
		_, _ = w.Write([]byte("ok"))
	}))
	writer := &stalledWriter{header: http.Header{}, deadline: make(chan struct{})}
	finished := make(chan struct{})
	go func() {
		handler.ServeHTTP(writer, httptest.NewRequest(http.MethodGet, "/api/v1/contestant/problems", nil))
		close(finished)
	}()
	select {
	case <-finished:
		t.Fatal("ordinary response had its write deadline moved")
	case <-time.After(200 * time.Millisecond):
	}
	writer.SetWriteDeadline(time.Now())
	<-finished
}
