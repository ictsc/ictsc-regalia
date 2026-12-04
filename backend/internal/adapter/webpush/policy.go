package webpush

import (
	"errors"
	"fmt"
	"net/url"
	"strings"
)

// DefaultAllowedHosts lists the push services of the major browsers. A
// pattern that starts with "*." matches any subdomain of the rest, and any
// other pattern matches that host exactly.
//
//   - fcm.googleapis.com: Chrome and Chromium-based browsers
//   - *.push.services.mozilla.com: Firefox (Mozilla autopush)
//   - *.push.apple.com: Safari on macOS and iOS
//   - *.notify.windows.com: Edge on Windows (WNS)
var DefaultAllowedHosts = []string{
	"fcm.googleapis.com",
	"*.push.services.mozilla.com",
	"*.push.apple.com",
	"*.notify.windows.com",
}

// ErrEndpointNotAllowed reports an endpoint whose host is not one of the
// allowed push services.
var ErrEndpointNotAllowed = errors.New("Web Push endpoint host is not an allowed push service")

// EndpointPolicy decides which push service hosts the server sends to.
type EndpointPolicy struct {
	exact    map[string]struct{}
	suffixes []string
	// allowAnyPort lets in-package tests send to httptest servers.
	allowAnyPort bool
}

// NewEndpointPolicy allows DefaultAllowedHosts and the extra hosts. Extra
// hosts are matched exactly: they name hosts the operators trust, and a
// wildcard would also trust everything else delegated under that domain.
func NewEndpointPolicy(extra []string) (*EndpointPolicy, error) {
	policy := &EndpointPolicy{exact: make(map[string]struct{})}
	for _, pattern := range DefaultAllowedHosts {
		host, wildcard := strings.CutPrefix(pattern, "*.")
		if wildcard {
			policy.suffixes = append(policy.suffixes, "."+host)
		} else {
			policy.exact[host] = struct{}{}
		}
	}
	for _, host := range extra {
		normalized, err := normalizeHost(strings.TrimSpace(host))
		if err != nil {
			return nil, fmt.Errorf("Web Push allowed host %q: %w", host, err)
		}
		if strings.Count(normalized, ".") < 1 {
			return nil, fmt.Errorf("Web Push allowed host %q: must be a fully qualified host name", host)
		}
		policy.exact[normalized] = struct{}{}
	}
	return policy, nil
}

// normalizeHost lowercases an ASCII DNS host name and rejects anything else,
// including IP addresses, Unicode names, empty labels and a trailing dot.
// Configuration and endpoints go through the same check so that they
// compare equal exactly when they name the same host.
func normalizeHost(host string) (string, error) {
	if host == "" || len(host) > 253 {
		return "", errors.New("must be a DNS host name")
	}
	host = strings.ToLower(host)
	labels := strings.Split(host, ".")
	for _, label := range labels {
		if label == "" || len(label) > 63 {
			return "", errors.New("must be a DNS host name without empty labels")
		}
		if label[0] == '-' || label[len(label)-1] == '-' {
			return "", errors.New("labels must not start or end with a hyphen")
		}
		for _, character := range []byte(label) {
			if !(character >= 'a' && character <= 'z' || character >= '0' && character <= '9' || character == '-') {
				return "", errors.New("must be an ASCII host name (use the punycode form)")
			}
		}
	}
	// A name whose last label is numeric is an IPv4 address in some form.
	last := labels[len(labels)-1]
	if strings.Trim(last, "0123456789") == "" {
		return "", errors.New("IP addresses are not allowed")
	}
	return host, nil
}

// CheckEndpoint accepts an HTTPS endpoint on port 443 of an allowed host.
func (p *EndpointPolicy) CheckEndpoint(endpoint string) error {
	_, err := p.endpointHost(endpoint)
	return err
}

// endpointHost returns the normalized host of an allowed endpoint.
func (p *EndpointPolicy) endpointHost(endpoint string) (string, error) {
	parsed, err := url.Parse(endpoint)
	if err != nil || parsed.Scheme != "https" || parsed.Opaque != "" || parsed.User != nil || parsed.Fragment != "" || strings.Contains(endpoint, "#") {
		return "", fmt.Errorf("%w: endpoint must be an HTTPS URL without user info or fragment", ErrEndpointNotAllowed)
	}
	hostname := parsed.Hostname()
	if port := parsed.Port(); port != "443" && (port != "" || strings.HasSuffix(parsed.Host, ":")) && !p.allowAnyPort {
		return "", fmt.Errorf("%w: port must be 443", ErrEndpointNotAllowed)
	}
	if parsed.Host != hostname && parsed.Host != hostname+":"+parsed.Port() {
		return "", fmt.Errorf("%w: malformed host", ErrEndpointNotAllowed)
	}
	host, err := normalizeHost(hostname)
	if err != nil || !p.allowsNormalizedHost(host) {
		return "", fmt.Errorf("%w: %s", ErrEndpointNotAllowed, safeHost(hostname))
	}
	return host, nil
}

// AllowsHost reports whether host is an allowed push service host name.
func (p *EndpointPolicy) AllowsHost(host string) bool {
	normalized, err := normalizeHost(host)
	return err == nil && p.allowsNormalizedHost(normalized)
}

func (p *EndpointPolicy) allowsNormalizedHost(host string) bool {
	if _, ok := p.exact[host]; ok {
		return true
	}
	for _, suffix := range p.suffixes {
		if strings.HasSuffix(host, suffix) && len(host) > len(suffix) {
			return true
		}
	}
	return false
}

// safeHost quotes a host from an untrusted endpoint for errors and logs.
func safeHost(host string) string {
	if len(host) > 255 {
		host = host[:255]
	}
	return fmt.Sprintf("%q", host)
}
