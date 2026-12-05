package webpush

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"net/http"
	"syscall"
	"time"

	webpush "github.com/SherClockHolmes/webpush-go"
	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

// sendTimeout bounds one push request, including connecting, so that one
// slow push service cannot hold up the deliveries after it.
const sendTimeout = 15 * time.Second

type Config struct {
	Subject    string
	PublicKey  string
	PrivateKey string
}

type Client struct {
	config Config
	policy *EndpointPolicy
	http   *http.Client
}

// New returns a client that sends only to hosts the policy allows, over a
// transport that refuses non-public addresses, proxies and redirects.
func New(config Config, policy *EndpointPolicy) *Client {
	return newClient(config, policy, newGuardedDialer())
}

func newClient(config Config, policy *EndpointPolicy, dialer *guardedDialer) *Client {
	transport := &http.Transport{
		// A proxy would make the dialer check the proxy's address instead of
		// the push service's, so the environment's proxy is never used.
		Proxy:                  nil,
		DialContext:            dialer.DialContext,
		ForceAttemptHTTP2:      true,
		TLSHandshakeTimeout:    5 * time.Second,
		ResponseHeaderTimeout:  10 * time.Second,
		ExpectContinueTimeout:  time.Second,
		IdleConnTimeout:        90 * time.Second,
		MaxIdleConnsPerHost:    4,
		MaxResponseHeaderBytes: 64 << 10,
	}
	return &Client{
		config: config,
		policy: policy,
		http: &http.Client{
			Transport: transport,
			Timeout:   sendTimeout,
			// Push services answer directly; a redirect is reported as the
			// status it returned rather than followed.
			CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
		},
	}
}

func (c *Client) Send(ctx context.Context, subscription core.WebPushSubscription, payload []byte) (bool, error) {
	endpoint, host, err := c.policy.canonicalEndpoint(subscription.Endpoint)
	if err != nil {
		// The dispatcher leaves such subscriptions out before sending; this
		// is the last line of defense. The subscription is kept, not
		// expired, so that allowing its host later delivers to it again.
		return false, fmt.Errorf("send Web Push: %w", err)
	}
	ctx, cancel := context.WithTimeout(ctx, sendTimeout)
	defer cancel()
	response, err := webpush.SendNotificationWithContext(ctx, payload, &webpush.Subscription{
		Endpoint: endpoint,
		Keys: webpush.Keys{
			P256dh: subscription.P256DH,
			Auth:   subscription.Auth,
		},
	}, &webpush.Options{
		HTTPClient:      c.http,
		Subscriber:      c.config.Subject,
		VAPIDPublicKey:  c.config.PublicKey,
		VAPIDPrivateKey: c.config.PrivateKey,
		TTL:             300,
	})
	if err != nil {
		return false, &SendError{Host: host, Kind: classifySendError(err), err: err}
	}
	defer response.Body.Close()
	if response.StatusCode >= 200 && response.StatusCode < 300 {
		return false, nil
	}
	if response.StatusCode == http.StatusNotFound || response.StatusCode == http.StatusGone {
		return true, fmt.Errorf("Web Push subscription at %s expired with status %d", host, response.StatusCode)
	}
	return false, fmt.Errorf("Web Push service %s returned status %d", host, response.StatusCode)
}

// SendError reports a failed push request by host and kind only. The
// underlying error can quote the endpoint URL or response headers such as
// Location, which may carry the subscription's secret token, so its text
// is never shown; errors.Is and errors.As still see it.
type SendError struct {
	Host string
	Kind string
	err  error
}

func (e *SendError) Error() string {
	return fmt.Sprintf("send Web Push to %s: %s", e.Host, e.Kind)
}

func (e *SendError) Unwrap() error { return e.err }

func classifySendError(err error) string {
	var dnsErr *net.DNSError
	var tlsErr *tls.CertificateVerificationError
	var recordErr tls.RecordHeaderError
	var netErr net.Error
	switch {
	case errors.Is(err, ErrAddressNotAllowed):
		return "address not allowed"
	case errors.Is(err, context.DeadlineExceeded), errors.As(err, &netErr) && netErr.Timeout():
		return "timeout"
	case errors.Is(err, context.Canceled):
		return "canceled"
	case errors.As(err, &dnsErr):
		return "DNS lookup failed"
	case errors.As(err, &tlsErr), errors.As(err, &recordErr):
		return "TLS failed"
	case errors.Is(err, syscall.ECONNREFUSED), errors.Is(err, syscall.ECONNRESET):
		return "connection failed"
	default:
		return "request failed"
	}
}
