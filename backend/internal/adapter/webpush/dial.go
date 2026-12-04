package webpush

import (
	"context"
	"errors"
	"fmt"
	"net"
	"net/netip"
	"strings"
	"syscall"
	"time"
)

// ErrAddressNotAllowed reports a connection to an address that is not a
// public unicast address, such as a loopback or private network address.
var ErrAddressNotAllowed = errors.New("Web Push connection to a non-public address is not allowed")

// blockedPrefixes are special-purpose ranges that netip's predicates do not
// cover but that must never be reached from the push sender.
var blockedPrefixes = func() []netip.Prefix {
	prefixes := []string{
		"0.0.0.0/8",         // "this network"
		"100.64.0.0/10",     // shared address space (CGNAT)
		"192.0.0.0/24",      // IETF protocol assignments
		"192.0.2.0/24",      // TEST-NET-1
		"198.18.0.0/15",     // benchmarking
		"198.51.100.0/24",   // TEST-NET-2
		"203.0.113.0/24",    // TEST-NET-3
		"240.0.0.0/4",       // reserved, including broadcast
		"::/96",             // IPv4-compatible (deprecated)
		"64:ff9b::/96",      // NAT64 well-known prefix
		"64:ff9b:1::/48",    // local-use NAT64
		"100::/64",          // discard-only
		"100:0:0:1::/64",    // dummy IPv6 prefix
		"2001::/23",         // IETF protocol assignments, including Teredo
		"2001:db8::/32",     // documentation
		"2002::/16",         // 6to4
		"3fff::/20",         // documentation
		"2620:4f:8000::/48", // direct delegation AS112 service
		"5f00::/16",         // segment routing SIDs
	}
	result := make([]netip.Prefix, 0, len(prefixes))
	for _, prefix := range prefixes {
		result = append(result, netip.MustParsePrefix(prefix))
	}
	return result
}()

// IsPublicAddress reports whether addr is a globally routable unicast
// address that the push sender may connect to.
func IsPublicAddress(addr netip.Addr) bool {
	addr = addr.Unmap()
	if !addr.IsValid() || addr.Zone() != "" || !addr.IsGlobalUnicast() ||
		addr.IsPrivate() || addr.IsLoopback() || addr.IsLinkLocalUnicast() ||
		addr.IsMulticast() || addr.IsUnspecified() {
		return false
	}
	// Native IPv6 must be in the global unicast allocation; netip's
	// IsGlobalUnicast also accepts unallocated and special-purpose space.
	if addr.Is6() && !globalUnicastIPv6.Contains(addr) {
		return false
	}
	for _, prefix := range blockedPrefixes {
		if prefix.Contains(addr) {
			return false
		}
	}
	return true
}

var globalUnicastIPv6 = netip.MustParsePrefix("2000::/3")

type resolver interface {
	LookupNetIP(ctx context.Context, network, host string) ([]netip.Addr, error)
}

// guardedDialer resolves the push service itself, drops non-public
// addresses, and checks the address again right before each connect so that
// a changed DNS answer cannot redirect the connection.
type guardedDialer struct {
	resolver  resolver
	allowAddr func(netip.Addr) bool
	// allowAnyPort lets in-package tests dial httptest servers.
	allowAnyPort bool
	// testPort, when set by in-package tests, replaces the port dialed so
	// that endpoints on the default port reach an httptest server.
	testPort string
	dialer   net.Dialer
}

func newGuardedDialer() *guardedDialer {
	d := &guardedDialer{resolver: net.DefaultResolver, allowAddr: IsPublicAddress}
	d.dialer = net.Dialer{Timeout: 5 * time.Second, KeepAlive: 30 * time.Second, Control: d.control}
	return d
}

func (d *guardedDialer) checkAddrPort(addrPort netip.AddrPort) error {
	if !d.allowAnyPort && addrPort.Port() != 443 {
		return fmt.Errorf("%w: port %d", ErrAddressNotAllowed, addrPort.Port())
	}
	if !d.allowAddr(addrPort.Addr().Unmap()) {
		return fmt.Errorf("%w: %s", ErrAddressNotAllowed, addrPort.Addr())
	}
	return nil
}

// control runs after the address is final and before the socket connects.
func (d *guardedDialer) control(network, address string, _ syscall.RawConn) error {
	if network != "tcp4" && network != "tcp6" {
		return fmt.Errorf("%w: network %s", ErrAddressNotAllowed, network)
	}
	addrPort, err := netip.ParseAddrPort(address)
	if err != nil {
		return fmt.Errorf("%w: %s", ErrAddressNotAllowed, address)
	}
	return d.checkAddrPort(addrPort)
}

func (d *guardedDialer) DialContext(ctx context.Context, network, address string) (net.Conn, error) {
	if network != "tcp" && network != "tcp4" && network != "tcp6" {
		return nil, fmt.Errorf("%w: network %s", ErrAddressNotAllowed, network)
	}
	host, portText, err := net.SplitHostPort(address)
	if err != nil {
		return nil, err
	}
	if d.testPort != "" {
		portText = d.testPort
	}
	port, err := net.LookupPort(network, portText)
	if err != nil {
		return nil, err
	}
	var addrs []netip.Addr
	if literal, err := netip.ParseAddr(host); err == nil {
		addrs = []netip.Addr{literal}
	} else if addrs, err = d.resolver.LookupNetIP(ctx, "ip", absoluteName(host)); err != nil {
		return nil, err
	}
	var errs []error
	for _, addr := range addrs {
		addrPort := netip.AddrPortFrom(addr.Unmap(), uint16(port))
		if err := d.checkAddrPort(addrPort); err != nil {
			errs = append(errs, err)
			continue
		}
		conn, err := d.dialer.DialContext(ctx, network, addrPort.String())
		if err == nil {
			return conn, nil
		}
		errs = append(errs, err)
		if ctx.Err() != nil {
			break
		}
	}
	if len(errs) == 0 {
		return nil, &net.DNSError{Err: "no addresses", Name: host, IsNotFound: true}
	}
	return nil, errors.Join(errs...)
}

// absoluteName makes host a fully qualified DNS name so that the resolver's
// search domains are never appended to it.
func absoluteName(host string) string {
	if strings.HasSuffix(host, ".") {
		return host
	}
	return host + "."
}
