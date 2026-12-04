package httpserver

import (
	"context"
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

// acquireStream admits a stream for the current principal and returns the
// function that gives its slots back. The caller must call it exactly when the
// stream ends, on every path, including errors before the stream starts;
// calling it again does nothing.
func (h *Handler) acquireStream(ctx context.Context) (func(), error) {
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
	var once sync.Once
	return func() {
		once.Do(func() {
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
	}, nil
}
