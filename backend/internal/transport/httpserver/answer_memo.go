package httpserver

import (
	"context"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

// adminAnswerMemo holds the rows one admin answer list reads repeatedly. It
// lives only for that request, so nothing goes stale between requests.
type adminAnswerMemo struct {
	teams       map[int64]core.Team
	contestants map[string]core.Contestant
	contents    map[string]core.ContentSnapshot
}

type adminAnswerMemoKey struct{}

func withAdminAnswerMemo(ctx context.Context) context.Context {
	return context.WithValue(ctx, adminAnswerMemoKey{}, &adminAnswerMemo{
		teams:       map[int64]core.Team{},
		contestants: map[string]core.Contestant{},
		contents:    map[string]core.ContentSnapshot{},
	})
}

// adminAnswerMemoFrom returns the request's memo, or one with nil maps that
// reads through every time when the request did not set one up.
func adminAnswerMemoFrom(ctx context.Context) *adminAnswerMemo {
	if memo, ok := ctx.Value(adminAnswerMemoKey{}).(*adminAnswerMemo); ok {
		return memo
	}
	return &adminAnswerMemo{}
}

func memoized[K comparable, V any](cache map[K]V, key K, load func() (V, error)) (V, error) {
	if cache != nil {
		if value, ok := cache[key]; ok {
			return value, nil
		}
	}
	value, err := load()
	if err != nil {
		return value, err
	}
	if cache != nil {
		cache[key] = value
	}
	return value, nil
}
