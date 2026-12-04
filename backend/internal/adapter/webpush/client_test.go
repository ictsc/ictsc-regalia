package webpush

import (
	"context"
	"crypto/ecdh"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"net"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strings"
	"sync"
	"sync/atomic"
	"testing"

	webpush "github.com/SherClockHolmes/webpush-go"
	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

// pushServer is a TLS push service on loopback whose certificate is valid
// for example.com, which the tests resolve to it.
type pushServer struct {
	*httptest.Server
	requests atomic.Int64
	port     string
}

func newPushServer(t *testing.T, handler http.HandlerFunc) *pushServer {
	t.Helper()
	server := &pushServer{}
	server.Server = httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		server.requests.Add(1)
		handler(w, r)
	}))
	t.Cleanup(server.Close)
	_, server.port, _ = net.SplitHostPort(server.Listener.Addr().String())
	return server
}

func (s *pushServer) endpoint(host string) string {
	return "https://" + net.JoinHostPort(host, s.port) + "/push/secret-token"
}

type mutableResolver struct {
	mu      sync.Mutex
	answers []string
}

func (r *mutableResolver) set(answers ...string) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.answers = answers
}

func (r *mutableResolver) LookupNetIP(ctx context.Context, network, host string) ([]netip.Addr, error) {
	r.mu.Lock()
	answers := r.answers
	r.mu.Unlock()
	return staticResolver{"example.com": answers}.LookupNetIP(ctx, network, host)
}

func newTestClient(t *testing.T, server *pushServer, dns *mutableResolver, allowAddr func(netip.Addr) bool) *Client {
	t.Helper()
	policy, err := NewEndpointPolicy([]string{"example.com"})
	if err != nil {
		t.Fatal(err)
	}
	policy.allowAnyPort = true
	dialer := newGuardedDialer()
	dialer.allowAnyPort = true
	dialer.resolver = dns
	if allowAddr != nil {
		dialer.allowAddr = allowAddr
	}
	privateKey, publicKey, err := webpush.GenerateVAPIDKeys()
	if err != nil {
		t.Fatal(err)
	}
	client := newClient(Config{Subject: "mailto:admin@example.com", PublicKey: publicKey, PrivateKey: privateKey}, policy, dialer)
	transport := client.http.Transport.(*http.Transport)
	transport.TLSClientConfig = server.Client().Transport.(*http.Transport).TLSClientConfig.Clone()
	return client
}

func testSubscription(t *testing.T, endpoint string) core.WebPushSubscription {
	t.Helper()
	key, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	auth := make([]byte, 16)
	if _, err := rand.Read(auth); err != nil {
		t.Fatal(err)
	}
	return core.WebPushSubscription{
		ContestantName: "contestant",
		Endpoint:       endpoint,
		P256DH:         base64.RawURLEncoding.EncodeToString(key.PublicKey().Bytes()),
		Auth:           base64.RawURLEncoding.EncodeToString(auth),
	}
}

var loopbackStandsInForPublic = func(addr netip.Addr) bool {
	return addr == netip.MustParseAddr("127.0.0.1")
}

func TestSendDeliversToAllowedPushService(t *testing.T) {
	server := newPushServer(t, func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost || r.URL.Path != "/push/secret-token" || !strings.HasPrefix(r.Header.Get("Authorization"), "vapid ") {
			http.Error(w, "unexpected request", http.StatusBadRequest)
			return
		}
		w.WriteHeader(http.StatusCreated)
	})
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)

	expired, err := client.Send(t.Context(), testSubscription(t, server.endpoint("example.com")), []byte(`{}`))
	if err != nil || expired {
		t.Fatalf("Send = (%v, %v), want (false, nil)", expired, err)
	}
	if server.requests.Load() != 1 {
		t.Fatalf("requests = %d, want 1", server.requests.Load())
	}
}

func TestSendRefusesPrivateAddresses(t *testing.T) {
	server := newPushServer(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusCreated) })
	for _, answer := range []string{"127.0.0.1", "::ffff:127.0.0.1", "::1"} {
		dns := &mutableResolver{}
		dns.set(answer)
		client := newTestClient(t, server, dns, nil)
		expired, err := client.Send(t.Context(), testSubscription(t, server.endpoint("example.com")), []byte(`{}`))
		if !errors.Is(err, ErrAddressNotAllowed) || expired {
			t.Fatalf("Send via %s = (%v, %v), want (false, ErrAddressNotAllowed)", answer, expired, err)
		}
		if strings.Contains(err.Error(), "secret-token") {
			t.Fatalf("error %q leaks the endpoint path", err)
		}
	}
	if server.requests.Load() != 0 {
		t.Fatalf("requests = %d, want 0", server.requests.Load())
	}
}

func TestSendRefusesWhenDNSChangesToPrivateAddress(t *testing.T) {
	server := newPushServer(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusCreated) })
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)
	subscription := testSubscription(t, server.endpoint("example.com"))
	if _, err := client.Send(t.Context(), subscription, []byte(`{}`)); err != nil {
		t.Fatal(err)
	}

	dns.set("10.0.0.1", "169.254.169.254")
	client.http.CloseIdleConnections()
	expired, err := client.Send(t.Context(), subscription, []byte(`{}`))
	if !errors.Is(err, ErrAddressNotAllowed) || expired {
		t.Fatalf("Send after DNS change = (%v, %v), want (false, ErrAddressNotAllowed)", expired, err)
	}
	if server.requests.Load() != 1 {
		t.Fatalf("requests = %d, want 1", server.requests.Load())
	}
}

func TestSendDoesNotFollowRedirects(t *testing.T) {
	var redirected atomic.Int64
	server := newPushServer(t, func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/internal" {
			redirected.Add(1)
			w.WriteHeader(http.StatusCreated)
			return
		}
		http.Redirect(w, r, "/internal", http.StatusTemporaryRedirect)
	})
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)

	expired, err := client.Send(t.Context(), testSubscription(t, server.endpoint("example.com")), []byte(`{}`))
	if err == nil || expired || !strings.Contains(err.Error(), "307") {
		t.Fatalf("Send = (%v, %v), want status 307 error", expired, err)
	}
	if redirected.Load() != 0 || server.requests.Load() != 1 {
		t.Fatalf("redirect followed: requests = %d, redirected = %d", server.requests.Load(), redirected.Load())
	}
}

func TestSendDropsEndpointsOutsideTheAllowlist(t *testing.T) {
	server := newPushServer(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusCreated) })
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)

	for _, endpoint := range []string{
		server.endpoint("internal.example.net"),
		server.endpoint("127.0.0.1"),
		server.URL + "/push",
	} {
		expired, err := client.Send(t.Context(), testSubscription(t, endpoint), []byte(`{}`))
		if !errors.Is(err, ErrEndpointNotAllowed) || !expired {
			t.Fatalf("Send(%s) = (%v, %v), want (true, ErrEndpointNotAllowed)", endpoint, expired, err)
		}
	}
	if server.requests.Load() != 0 {
		t.Fatalf("requests = %d, want 0", server.requests.Load())
	}
}

func TestSendReportsGoneSubscriptionsAsExpired(t *testing.T) {
	server := newPushServer(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusGone) })
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)
	expired, err := client.Send(t.Context(), testSubscription(t, server.endpoint("example.com")), []byte(`{}`))
	if err == nil || !expired {
		t.Fatalf("Send = (%v, %v), want expired", expired, err)
	}
}
