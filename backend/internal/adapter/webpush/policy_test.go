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
		"https://fcm.googleapis.com:443/fcm/send/abc",
		"https://fcm.googleapis.com/fcm/send/abc?token=x",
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
		"https://fcm.googleapis.com./fcm/send/abc",
		"https://fcm.googleapis.com:/fcm/send/abc",
		"https://fcm.googleapis.com:0443/fcm/send/abc",
		"https://fcm.googleapis.com/fcm/send/abc#fragment",
		"https://fcm.googleapis.com/fcm/send/abc#",
		"https://a..push.apple.com/abc",
		"https://.push.apple.com/abc",
		"https://-a.push.apple.com/abc",
		"https://xn--fcm-.push.apple.com/abc",
		"https://wéb.push.apple.com/abc",
		"https://fcm.googleapis.\u212aom/abc",
		"https:fcm.googleapis.com/fcm/send/abc",
	} {
		err := policy.CheckEndpoint(endpoint)
		if !errors.Is(err, ErrEndpointNotAllowed) {
			t.Errorf("CheckEndpoint(%q) = %v, want ErrEndpointNotAllowed", endpoint, err)
		}
	}
}

func TestEndpointPolicyExtraHostsMatchExactly(t *testing.T) {
	policy, err := NewEndpointPolicy([]string{"push.example.org", " Push.Example.NET ", "xn--psh-zoa.example.org"})
	if err != nil {
		t.Fatal(err)
	}
	for endpoint, want := range map[string]bool{
		"https://push.example.org/a":              true,
		"https://PUSH.example.org/a":              true,
		"https://push.example.net/a":              true,
		"https://xn--psh-zoa.example.org/a":       true,
		"https://püsh.example.org/a":              false,
		"https://a.push.example.org/a":            false,
		"https://push.example.org.attacker.net/a": false,
		"https://fcm.googleapis.com/send/a":       true,
	} {
		if got := policy.CheckEndpoint(endpoint) == nil; got != want {
			t.Errorf("CheckEndpoint(%q) allowed = %v, want %v", endpoint, got, want)
		}
	}
}

func TestEndpointPolicyRejectsMalformedExtraHosts(t *testing.T) {
	for _, host := range []string{
		"", "*", "*.com", "*.push.example.net", "com", "localhost", "10.0.0.1", "1.2.3.4.5", "::1", "[::1]",
		"push.example.org:443", "push.example.org/path", "push..example.org", ".push.example.org",
		"push.example.org.", "user@push.example.org", "püsh.example.org", "-push.example.org",
		"push_service.example.org", "https://push.example.org", "push.example.\u212aom", "pu\u017fh.example.org",
	} {
		if _, err := NewEndpointPolicy([]string{host}); err == nil {
			t.Errorf("NewEndpointPolicy(%q) succeeded, want error", host)
		}
	}
}

func TestCanonicalEndpointNormalizesOriginAndKeepsPathAndQuery(t *testing.T) {
	policy, err := NewEndpointPolicy([]string{"push.example.org"})
	if err != nil {
		t.Fatal(err)
	}
	for endpoint, want := range map[string]string{
		"https://FCM.GoogleAPIs.com:443/fcm/send/AbC:x-Y_z":    "https://fcm.googleapis.com/fcm/send/AbC:x-Y_z",
		"https://fcm.googleapis.com/wp/a%2Fb%41?Token=X%2BY&z": "https://fcm.googleapis.com/wp/a%2Fb%41?Token=X%2BY&z",
		"https://Push.Example.ORG:443/w/?token=BQYAAAB%3D":     "https://push.example.org/w/?token=BQYAAAB%3D",
		"https://web.push.apple.com/QGz8xYv":                   "https://web.push.apple.com/QGz8xYv",
	} {
		got, _, err := policy.canonicalEndpoint(endpoint)
		if err != nil || got != want {
			t.Errorf("canonicalEndpoint(%q) = (%q, %v), want %q", endpoint, got, err, want)
		}
	}
}
