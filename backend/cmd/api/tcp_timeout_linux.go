//go:build linux

package main

import (
	"context"
	"net"
	"syscall"
	"time"
)

// tcpUserTimeout closes a connection whose sent data stays unacknowledged
// this long. An SSE client that vanished without closing its connection
// leaves the keepalive comments unacknowledged, so its stream ends and gives
// its slots back within about this long after the next keepalive, instead of
// after the kernel's default of roughly 15 minutes of retransmissions.
const tcpUserTimeout = 30 * time.Second

// limitUnacknowledgedSends is an http.Server ConnContext that applies
// tcpUserTimeout to every accepted TCP connection.
func limitUnacknowledgedSends(ctx context.Context, conn net.Conn) context.Context {
	if tcp, ok := conn.(*net.TCPConn); ok {
		_ = setTCPUserTimeout(tcp, tcpUserTimeout)
	}
	return ctx
}

func setTCPUserTimeout(conn *net.TCPConn, timeout time.Duration) error {
	raw, err := conn.SyscallConn()
	if err != nil {
		return err
	}
	var sockErr error
	if err := raw.Control(func(fd uintptr) {
		sockErr = syscall.SetsockoptInt(int(fd), syscall.IPPROTO_TCP, syscall.TCP_USER_TIMEOUT, int(timeout.Milliseconds()))
	}); err != nil {
		return err
	}
	return sockErr
}
