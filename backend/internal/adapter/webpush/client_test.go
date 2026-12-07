package webpush

import (
	"context"
	"crypto/ecdh"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	webpush "github.com/SherClockHolmes/webpush-go"
	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

// pushServer is a TLS push service on loopback whose certificate is valid
// for example.com, which the tests resolve to it.
type pushServer struct {
	*httptest.Server
	requests    atomic.Int64
	connections atomic.Int64
	closed      atomic.Int64
	// closeAfter makes the next response end its connection, so that the
	// client has to connect, and pass the address checks, again.
	closeAfter atomic.Bool
	port       string
}

// dropConnection ends the client's connection after the next response and
// waits until the server has closed it.
func (s *pushServer) dropConnectionAfter(t *testing.T, send func()) {
	t.Helper()
	closed := s.closed.Load()
	s.closeAfter.Store(true)
	send()
	deadline := time.Now().Add(5 * time.Second)
	for s.closed.Load() == closed {
		if time.Now().After(deadline) {
			t.Fatal("server did not close the connection")
		}
		time.Sleep(10 * time.Millisecond)
	}
}

func newPushServer(t *testing.T, handler http.HandlerFunc) *pushServer {
	t.Helper()
	server := &pushServer{}
	server.Server = httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		server.requests.Add(1)
		if server.closeAfter.Swap(false) {
			// HTTP/2 servers answer this with GOAWAY.
			w.Header().Set("Connection", "close")
		}
		handler(w, r)
	}))
	server.Config.ConnState = func(_ net.Conn, state http.ConnState) {
		switch state {
		case http.StateNew:
			server.connections.Add(1)
		case http.StateClosed, http.StateHijacked:
			server.closed.Add(1)
		}
	}
	server.EnableHTTP2 = true
	server.StartTLS()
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
	server.dropConnectionAfter(t, func() {
		if _, err := client.Send(t.Context(), subscription, []byte(`{}`)); err != nil {
			t.Fatal(err)
		}
	})

	dns.set("10.0.0.1", "169.254.169.254")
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

func TestSendKeepsEndpointsOutsideTheAllowlist(t *testing.T) {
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
		if !errors.Is(err, ErrEndpointNotAllowed) || expired {
			t.Fatalf("Send(%s) = (%v, %v), want (false, ErrEndpointNotAllowed)", endpoint, expired, err)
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

func TestSendNegotiatesHTTP2AndIgnoresProxyEnvironment(t *testing.T) {
	// A proxy here would receive the request if the environment were used.
	proxy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		t.Error("request went through the environment proxy")
		w.WriteHeader(http.StatusBadGateway)
	}))
	t.Cleanup(proxy.Close)
	t.Setenv("HTTPS_PROXY", proxy.URL)
	t.Setenv("HTTP_PROXY", proxy.URL)
	t.Setenv("NO_PROXY", "")

	var protocols sync.Map
	server := newPushServer(t, func(w http.ResponseWriter, r *http.Request) {
		protocols.Store(r.Proto, true)
		w.WriteHeader(http.StatusCreated)
	})
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)
	subscription := testSubscription(t, server.endpoint("example.com"))
	for range 2 {
		if expired, err := client.Send(t.Context(), subscription, []byte(`{}`)); err != nil || expired {
			t.Fatalf("Send = (%v, %v), want (false, nil)", expired, err)
		}
	}
	if _, ok := protocols.Load("HTTP/2.0"); !ok {
		t.Fatalf("protocols = %v, want HTTP/2.0", mapKeys(&protocols))
	}
	if _, ok := protocols.Load("HTTP/1.1"); ok {
		t.Fatal("a request fell back to HTTP/1.1")
	}
}

// An open connection stays on the address checked when it was made; a new
// connection after a DNS change is checked again.
func TestSendReusesCheckedConnectionAndChecksNewOnes(t *testing.T) {
	server := newPushServer(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusCreated) })
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)
	subscription := testSubscription(t, server.endpoint("example.com"))
	if _, err := client.Send(t.Context(), subscription, []byte(`{}`)); err != nil {
		t.Fatal(err)
	}
	dns.set("10.0.0.1")
	server.dropConnectionAfter(t, func() {
		if _, err := client.Send(t.Context(), subscription, []byte(`{}`)); err != nil {
			t.Fatalf("Send on the open connection = %v", err)
		}
	})
	if server.connections.Load() != 1 || server.requests.Load() != 2 {
		t.Fatalf("connections = %d, requests = %d, want 1 and 2", server.connections.Load(), server.requests.Load())
	}
	if _, err := client.Send(t.Context(), subscription, []byte(`{}`)); !errors.Is(err, ErrAddressNotAllowed) {
		t.Fatalf("Send on a new connection = %v, want ErrAddressNotAllowed", err)
	}
	if server.connections.Load() != 1 {
		t.Fatalf("connections = %d, want 1", server.connections.Load())
	}
}

func TestSendErrorsShowOnlyHostAndKind(t *testing.T) {
	const secret = "secret-token"
	server := newPushServer(t, func(w http.ResponseWriter, _ *http.Request) {
		// An unparsable Location makes the HTTP client fail with its value.
		w.Header().Set("Location", "https://example.com/"+secret+"/%zz")
		// 302 makes the client parse Location even though it never follows.
		w.WriteHeader(http.StatusFound)
	})
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)
	subscription := testSubscription(t, server.endpoint("example.com")+"?token="+secret)

	var err error
	server.dropConnectionAfter(t, func() { _, err = client.Send(t.Context(), subscription, []byte(`{}`)) })
	if err == nil {
		t.Fatal("Send succeeded, want an error")
	}
	if strings.Contains(err.Error(), secret) || strings.Contains(err.Error(), "%zz") {
		t.Fatalf("error %q leaks the endpoint or Location", err)
	}
	var sendErr *SendError
	if !errors.As(err, &sendErr) {
		t.Fatalf("error = %v, want a SendError from the unparsable Location", err)
	}
	// The wrapped error does quote the token, which is why it is not shown.
	if !strings.Contains(sendErr.Unwrap().Error(), secret) {
		t.Fatalf("wrapped error %q does not quote the token; the test no longer covers redaction", sendErr.Unwrap())
	}

	dns.set()
	_, err = client.Send(t.Context(), subscription, []byte(`{}`))
	if !errors.As(err, &sendErr) || sendErr.Kind != "DNS lookup failed" || strings.Contains(err.Error(), secret) {
		t.Fatalf("Send with no DNS answer = %v, want a DNS SendError without the token", err)
	}
	want := "send Web Push to example.com: DNS lookup failed"
	if err.Error() != want {
		t.Fatalf("error = %q, want %q", err, want)
	}
}

func mapKeys(m *sync.Map) []any {
	var keys []any
	m.Range(func(key, _ any) bool {
		keys = append(keys, key)
		return true
	})
	return keys
}

func TestSendUsesCanonicalOriginForVAPIDAudience(t *testing.T) {
	type received struct{ audience, uri string }
	results := make(chan received, 1)
	server := newPushServer(t, func(w http.ResponseWriter, r *http.Request) {
		audience := ""
		// Authorization: vapid t=<JWT>, k=<public key>
		for _, part := range strings.Split(strings.TrimPrefix(r.Header.Get("Authorization"), "vapid "), ",") {
			token, ok := strings.CutPrefix(strings.TrimSpace(part), "t=")
			if !ok {
				continue
			}
			segments := strings.Split(token, ".")
			if len(segments) == 3 {
				claims, err := base64.RawURLEncoding.DecodeString(segments[1])
				var decoded struct {
					Audience string `json:"aud"`
				}
				if err == nil && json.Unmarshal(claims, &decoded) == nil {
					audience = decoded.Audience
				}
			}
		}
		results <- received{audience: audience, uri: r.URL.RequestURI()}
		w.WriteHeader(http.StatusCreated)
	})
	dns := &mutableResolver{}
	dns.set("127.0.0.1")
	client := newTestClient(t, server, dns, loopbackStandsInForPublic)
	// Endpoints on the default port reach the test server through this hook.
	client.http.Transport.(*http.Transport).DialContext = func(ctx context.Context, network, address string) (net.Conn, error) {
		dialer := newGuardedDialer()
		dialer.allowAnyPort = true
		dialer.allowAddr = loopbackStandsInForPublic
		dialer.resolver = dns
		dialer.testPort = server.port
		return dialer.DialContext(ctx, network, address)
	}

	const pathAndQuery = "/push/Secret-Token%2Fx?token=AbC%2B1&v=2"
	expired, err := client.Send(t.Context(), testSubscription(t, "https://EXAMPLE.COM:443"+pathAndQuery), []byte(`{}`))
	if err != nil || expired {
		t.Fatalf("Send = (%v, %v), want (false, nil)", expired, err)
	}
	got := <-results
	if got.audience != "https://example.com" {
		t.Errorf("VAPID aud = %q, want https://example.com", got.audience)
	}
	if got.uri != pathAndQuery {
		t.Errorf("request URI = %q, want %q", got.uri, pathAndQuery)
	}
}
