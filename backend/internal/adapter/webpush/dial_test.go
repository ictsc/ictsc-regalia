package webpush

import (
	"context"
	"errors"
	"net"
	"net/netip"
	"strings"
	"sync/atomic"
	"testing"
)

func TestIsPublicAddress(t *testing.T) {
	for address, want := range map[string]bool{
		"8.8.8.8":                   true,
		"142.250.196.106":           true,
		"2001:4860:4860::8888":      true,
		"2a00:1450:4001::200a":      true,
		"::ffff:8.8.8.8":            true,
		"127.0.0.1":                 false,
		"10.0.0.1":                  false,
		"172.16.0.1":                false,
		"192.168.1.1":               false,
		"169.254.169.254":           false,
		"100.64.0.1":                false,
		"0.0.0.0":                   false,
		"0.1.2.3":                   false,
		"192.0.0.170":               false,
		"192.0.2.1":                 false,
		"198.18.0.1":                false,
		"224.0.0.1":                 false,
		"240.0.0.1":                 false,
		"255.255.255.255":           false,
		"::":                        false,
		"::1":                       false,
		"::127.0.0.1":               false,
		"fe80::1":                   false,
		"fc00::1":                   false,
		"fd12:3456::1":              false,
		"ff02::1":                   false,
		"::ffff:127.0.0.1":          false,
		"::ffff:10.0.0.1":           false,
		"::ffff:169.254.169.254":    false,
		"64:ff9b::a9fe:a9fe":        false,
		"64:ff9b:1::1":              false,
		"2002:7f00:1::1":            false,
		"2001::1":                   false,
		"2001:db8::1":               false,
		"100::1":                    false,
		"fe80::1%eth0":              false,
		"2001:4860:4860::8888%eth0": false,
	} {
		if got := IsPublicAddress(netip.MustParseAddr(address)); got != want {
			t.Errorf("IsPublicAddress(%s) = %v, want %v", address, got, want)
		}
	}
}

// TestIsPublicAddressRejectsIANASpecialPurposeIPv6 pins every entry of the
// IANA IPv6 Special-Purpose Address Registry. The push sender refuses all of
// them, including the few the registry marks globally reachable (such as
// AS112 and anycast service addresses), since no push service uses them.
func TestIsPublicAddressRejectsIANASpecialPurposeIPv6(t *testing.T) {
	for _, prefix := range []string{
		"::1/128",           // loopback
		"::/128",            // unspecified
		"::ffff:0:0/96",     // IPv4-mapped (checked as the embedded IPv4)
		"64:ff9b::/96",      // IPv4-IPv6 translation
		"64:ff9b:1::/48",    // local-use IPv4-IPv6 translation
		"100::/64",          // discard-only
		"100:0:0:1::/64",    // dummy IPv6 prefix
		"2001::/23",         // IETF protocol assignments
		"2001::/32",         // TEREDO
		"2001:1::1/128",     // port control protocol anycast
		"2001:1::2/128",     // TURN anycast
		"2001:1::3/128",     // DNS-SD service registration protocol anycast
		"2001:2::/48",       // benchmarking
		"2001:3::/32",       // AMT
		"2001:4:112::/48",   // AS112-v6
		"2001:10::/28",      // deprecated ORCHID
		"2001:20::/28",      // ORCHIDv2
		"2001:30::/28",      // drone remote ID
		"2001:db8::/32",     // documentation
		"2002::/16",         // 6to4
		"2620:4f:8000::/48", // direct delegation AS112 service
		"3fff::/20",         // documentation
		"5f00::/16",         // segment routing SIDs
		"fc00::/7",          // unique-local
		"fe80::/10",         // link-local unicast
		"ff00::/8",          // multicast
	} {
		parsed := netip.MustParsePrefix(prefix)
		first := parsed.Addr()
		if parsed.Addr().Is4In6() {
			first = netip.MustParseAddr("::ffff:10.0.0.1")
		}
		last := lastAddr(parsed)
		if parsed.Addr().Is4In6() {
			last = netip.MustParseAddr("::ffff:127.255.255.255")
		}
		for _, addr := range []netip.Addr{first, first.Next(), last} {
			if !parsed.Contains(addr) && !parsed.Addr().Is4In6() {
				continue
			}
			if IsPublicAddress(addr) {
				t.Errorf("IsPublicAddress(%s) in %s = true, want false", addr, prefix)
			}
		}
	}
	for _, address := range []string{"4000::1", "8000::1", "1fff:ffff::1", "4000::", "e000::1"} {
		if IsPublicAddress(netip.MustParseAddr(address)) {
			t.Errorf("IsPublicAddress(%s) outside 2000::/3 = true, want false", address)
		}
	}
}

func lastAddr(prefix netip.Prefix) netip.Addr {
	bytes := prefix.Masked().Addr().As16()
	for bit := prefix.Bits(); bit < 128; bit++ {
		bytes[bit/8] |= 1 << (7 - bit%8)
	}
	return netip.AddrFrom16(bytes)
}

func TestDialerControlChecksTheConnectedAddress(t *testing.T) {
	dialer := newGuardedDialer()
	for _, tc := range []struct {
		network, address string
		allowed          bool
	}{
		{"tcp4", "8.8.8.8:443", true},
		{"tcp6", "[2001:4860:4860::8888]:443", true},
		{"tcp4", "8.8.8.8:80", false},
		{"tcp4", "127.0.0.1:443", false},
		{"tcp6", "[::1]:443", false},
		{"tcp6", "[::ffff:127.0.0.1]:443", false},
		{"tcp6", "[::ffff:10.0.0.1]:443", false},
		{"tcp4", "169.254.169.254:443", false},
		{"udp4", "8.8.8.8:443", false},
	} {
		err := dialer.control(tc.network, tc.address, nil)
		if (err == nil) != tc.allowed {
			t.Errorf("control(%s, %s) = %v, want allowed %v", tc.network, tc.address, err, tc.allowed)
		}
	}
}

// The socket-level check also guards dials that bypass the resolver step.
func TestDialerRefusesLoopbackAtConnect(t *testing.T) {
	listener, accepted := countingListener(t)
	dialer := newGuardedDialer()
	dialer.allowAnyPort = true
	_, err := dialer.dialer.DialContext(t.Context(), "tcp", listener.Addr().String())
	if !errors.Is(err, ErrAddressNotAllowed) {
		t.Fatalf("dial error = %v, want ErrAddressNotAllowed", err)
	}
	if accepted.Load() != 0 {
		t.Fatalf("listener accepted %d connections, want 0", accepted.Load())
	}
}

func TestDialContextRefusesHostsResolvingToNonPublicAddresses(t *testing.T) {
	listener, accepted := countingListener(t)
	_, port, _ := net.SplitHostPort(listener.Addr().String())
	dialer := newGuardedDialer()
	dialer.allowAnyPort = true
	dialer.resolver = staticResolver{"push.example.com": {"127.0.0.1", "::ffff:127.0.0.1", "10.0.0.1"}}
	_, err := dialer.DialContext(t.Context(), "tcp", net.JoinHostPort("push.example.com", port))
	if !errors.Is(err, ErrAddressNotAllowed) {
		t.Fatalf("dial error = %v, want ErrAddressNotAllowed", err)
	}
	_, err = dialer.DialContext(t.Context(), "tcp", listener.Addr().String())
	if !errors.Is(err, ErrAddressNotAllowed) {
		t.Fatalf("dial to IP literal error = %v, want ErrAddressNotAllowed", err)
	}
	if accepted.Load() != 0 {
		t.Fatalf("listener accepted %d connections, want 0", accepted.Load())
	}
}

func TestDialContextSkipsDisallowedAnswers(t *testing.T) {
	listener, _ := countingListener(t)
	_, port, _ := net.SplitHostPort(listener.Addr().String())
	dialer := newGuardedDialer()
	dialer.allowAnyPort = true
	// 127.0.0.1 stands in for the push service's public address.
	dialer.allowAddr = func(addr netip.Addr) bool { return addr == netip.MustParseAddr("127.0.0.1") }
	dialer.resolver = staticResolver{"push.example.com": {"10.0.0.1", "127.0.0.1"}}
	conn, err := dialer.DialContext(t.Context(), "tcp", net.JoinHostPort("push.example.com", port))
	if err != nil {
		t.Fatal(err)
	}
	_ = conn.Close()
	if got := conn.RemoteAddr().String(); got != listener.Addr().String() {
		t.Fatalf("connected to %s, want %s", got, listener.Addr())
	}
}

type staticResolver map[string][]string

func (r staticResolver) LookupNetIP(_ context.Context, _, host string) ([]netip.Addr, error) {
	if !strings.HasSuffix(host, ".") {
		return nil, &net.DNSError{Err: "relative name would use search domains", Name: host}
	}
	addresses, ok := r[strings.TrimSuffix(host, ".")]
	if !ok {
		return nil, &net.DNSError{Err: "no such host", Name: host, IsNotFound: true}
	}
	result := make([]netip.Addr, 0, len(addresses))
	for _, address := range addresses {
		result = append(result, netip.MustParseAddr(address))
	}
	return result, nil
}

func countingListener(t *testing.T) (net.Listener, *atomic.Int64) {
	t.Helper()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = listener.Close() })
	accepted := &atomic.Int64{}
	go func() {
		for {
			conn, err := listener.Accept()
			if err != nil {
				return
			}
			accepted.Add(1)
			_ = conn.Close()
		}
	}()
	return listener, accepted
}
