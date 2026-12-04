//go:build !linux

package main

import (
	"context"
	"net"
)

// limitUnacknowledgedSends does nothing where TCP_USER_TIMEOUT is not
// available; the API runs on Linux in production.
func limitUnacknowledgedSends(ctx context.Context, _ net.Conn) context.Context { return ctx }
