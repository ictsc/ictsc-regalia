package webpush

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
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
	if err := c.policy.CheckEndpoint(subscription.Endpoint); err != nil {
		// The subscription was stored before the policy applied, or the
		// allowed hosts changed. It can never be delivered, so report it as
		// expired to have it removed. Log only the host: the path is secret.
		log.Printf("drop Web Push subscription of %q to disallowed host %q", subscription.ContestantName, endpointHost(subscription.Endpoint))
		return true, fmt.Errorf("send Web Push: %w", err)
	}
	ctx, cancel := context.WithTimeout(ctx, sendTimeout)
	defer cancel()
	response, err := webpush.SendNotificationWithContext(ctx, payload, &webpush.Subscription{
		Endpoint: subscription.Endpoint,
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
		return false, fmt.Errorf("send Web Push to %s: %w", endpointHost(subscription.Endpoint), redactURLError(err))
	}
	defer response.Body.Close()
	if response.StatusCode >= 200 && response.StatusCode < 300 {
		return false, nil
	}
	if response.StatusCode == http.StatusNotFound || response.StatusCode == http.StatusGone {
		return true, fmt.Errorf("Web Push subscription expired with status %d", response.StatusCode)
	}
	return false, fmt.Errorf("Web Push service %s returned status %d", endpointHost(subscription.Endpoint), response.StatusCode)
}

func endpointHost(endpoint string) string {
	parsed, err := url.Parse(endpoint)
	if err != nil {
		return ""
	}
	return parsed.Host
}

// redactURLError drops the request URL, which carries the subscription's
// secret path, from errors returned by the HTTP client.
func redactURLError(err error) error {
	var urlErr *url.Error
	if errors.As(err, &urlErr) {
		return fmt.Errorf("%s: %w", urlErr.Op, urlErr.Err)
	}
	return err
}
