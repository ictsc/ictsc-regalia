package webpush

import (
	"errors"
	"testing"
)

func TestEndpointPolicyAllowsMajorPushServices(t *testing.T) {
	policy, err := NewEndpointPolicy(nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, endpoint := range []string{
		"https://fcm.googleapis.com/fcm/send/dGVzdA:APA91b",
		"https://fcm.googleapis.com/wp/dGVzdA",
		"https://updates.push.services.mozilla.com/wpush/v2/gAAAAAB",
		"https://web.push.apple.com/QGz8xYv",
		"https://wns2-par02p.notify.windows.com/w/?token=BQYAAAB",
		"https://FCM.GoogleAPIs.com/fcm/send/abc",
		"https://fcm.googleapis.com.:443/fcm/send/abc",
	} {
		if err := policy.CheckEndpoint(endpoint); err != nil {
			t.Errorf("CheckEndpoint(%q) = %v, want nil", endpoint, err)
		}
	}
}

func TestEndpointPolicyRejectsOtherEndpoints(t *testing.T) {
	policy, err := NewEndpointPolicy(nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, endpoint := range []string{
		"http://fcm.googleapis.com/fcm/send/abc",
		"https://fcm.googleapis.com:8443/fcm/send/abc",
		"https://user@fcm.googleapis.com/fcm/send/abc",
		"https://fcm.googleapis.com.attacker.example/fcm/send/abc",
		"https://evilfcm.googleapis.com/fcm/send/abc",
		"https://push.apple.com/abc",
		"https://xpush.apple.com/abc",
		"https://internal.example.test/hook",
		"https://localhost/hook",
		"https://127.0.0.1/hook",
		"https://[::1]/hook",
		"https://[::ffff:127.0.0.1]/hook",
		"https://169.254.169.254/latest/meta-data",
		"https:///no-host",
		"not a url",
	} {
		err := policy.CheckEndpoint(endpoint)
		if !errors.Is(err, ErrEndpointNotAllowed) {
			t.Errorf("CheckEndpoint(%q) = %v, want ErrEndpointNotAllowed", endpoint, err)
		}
	}
}

func TestEndpointPolicyExtraHosts(t *testing.T) {
	policy, err := NewEndpointPolicy([]string{"push.example.org", "*.push.example.net"})
	if err != nil {
		t.Fatal(err)
	}
	for endpoint, want := range map[string]bool{
		"https://push.example.org/a":        true,
		"https://a.push.example.org/a":      false,
		"https://eu.push.example.net/a":     true,
		"https://push.example.net/a":        false,
		"https://fcm.googleapis.com/send/a": true,
	} {
		if got := policy.CheckEndpoint(endpoint) == nil; got != want {
			t.Errorf("CheckEndpoint(%q) allowed = %v, want %v", endpoint, got, want)
		}
	}
}

func TestEndpointPolicyRejectsBroadOrMalformedPatterns(t *testing.T) {
	for _, pattern := range []string{
		"", "*", "*.com", "com", "10.0.0.1", "::1", "push.example.org:443",
		"push.example.org/path", "*.*.example.org", "push..example.org", "user@push.example.org",
	} {
		if _, err := NewEndpointPolicy([]string{pattern}); err == nil {
			t.Errorf("NewEndpointPolicy(%q) succeeded, want error", pattern)
		}
	}
}
