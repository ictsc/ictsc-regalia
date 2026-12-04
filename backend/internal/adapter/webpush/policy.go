package webpush

import (
	"errors"
	"fmt"
	"net"
	"net/netip"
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

// NewEndpointPolicy allows DefaultAllowedHosts and the extra patterns.
func NewEndpointPolicy(extra []string) (*EndpointPolicy, error) {
	policy := &EndpointPolicy{exact: make(map[string]struct{})}
	for _, pattern := range append(append([]string(nil), DefaultAllowedHosts...), extra...) {
		if err := policy.add(pattern); err != nil {
			return nil, err
		}
	}
	return policy, nil
}

func (p *EndpointPolicy) add(pattern string) error {
	normalized := strings.TrimSuffix(strings.ToLower(strings.TrimSpace(pattern)), ".")
	host, wildcard := strings.CutPrefix(normalized, "*.")
	if err := validatePatternHost(host, wildcard); err != nil {
		return fmt.Errorf("Web Push allowed host %q: %w", pattern, err)
	}
	if wildcard {
		p.suffixes = append(p.suffixes, "."+host)
	} else {
		p.exact[host] = struct{}{}
	}
	return nil
}

func validatePatternHost(host string, wildcard bool) error {
	if host == "" || strings.ContainsAny(host, "*:/@[] ") {
		return errors.New("must be a host name or *.domain without port or path")
	}
	if _, err := netip.ParseAddr(host); err == nil {
		return errors.New("IP addresses are not allowed")
	}
	labels := strings.Split(host, ".")
	if len(labels) < 2 || wildcard && len(labels) < 3 {
		return errors.New("is too broad")
	}
	for _, label := range labels {
		if label == "" {
			return errors.New("has an empty label")
		}
	}
	return nil
}

// CheckEndpoint accepts an HTTPS endpoint on port 443 of an allowed host.
func (p *EndpointPolicy) CheckEndpoint(endpoint string) error {
	parsed, err := url.Parse(endpoint)
	if err != nil || parsed.Scheme != "https" || parsed.Host == "" || parsed.User != nil {
		return fmt.Errorf("%w: endpoint must be an HTTPS URL", ErrEndpointNotAllowed)
	}
	if port := parsed.Port(); port != "" && port != "443" && !p.allowAnyPort {
		return fmt.Errorf("%w: port %s", ErrEndpointNotAllowed, port)
	}
	if !p.AllowsHost(parsed.Hostname()) {
		return fmt.Errorf("%w: %s", ErrEndpointNotAllowed, parsed.Hostname())
	}
	return nil
}

// AllowsHost reports whether host is an allowed push service host name.
func (p *EndpointPolicy) AllowsHost(host string) bool {
	host = strings.TrimSuffix(strings.ToLower(host), ".")
	if host == "" || net.ParseIP(host) != nil {
		return false
	}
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
