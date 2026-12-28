package service_test

import (
	"context"
	"errors"
	"net"
	"net/http"
	"testing"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/adapter/webpush"
	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/ictsc/ictsc-regalia/backend/internal/infra/memory"
	"github.com/ictsc/ictsc-regalia/backend/internal/service"
)

type recordingPushSender struct {
	payloads [][]byte
}

func (s *recordingPushSender) Send(_ context.Context, _ core.WebPushSubscription, payload []byte) (bool, error) {
	s.payloads = append(s.payloads, append([]byte(nil), payload...))
	return false, nil
}

func TestDispatchAnnouncementPushesOnlyOnceForAnnouncementsPublishedAfterSubscription(t *testing.T) {
	ctx := t.Context()
	now := time.Date(2026, 9, 24, 12, 0, 0, 0, time.UTC)
	store := memory.NewCompetitionStore()
	_, err := store.ActivateContent(ctx, core.ContentSnapshot{
		CommitSHA: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
		Manifest: core.Manifest{Announcements: []core.Announcement{
			{Slug: "old", Title: "購読前", EffectiveFrom: now.Add(-time.Hour)},
			{Slug: "current", Title: "新しい通知", EffectiveFrom: now},
			{Slug: "future", Title: "公開前", EffectiveFrom: now.Add(time.Hour)},
		}},
	}, core.NoActiveContentCommit)
	if err != nil {
		t.Fatal(err)
	}
	if err := store.UpsertWebPushSubscription(ctx, core.WebPushSubscription{
		ContestantName: "contestant",
		Endpoint:       "https://push.example.test/subscription",
		P256DH:         "key",
		Auth:           "auth",
		CreatedAt:      now,
		UpdatedAt:      now,
	}); err != nil {
		t.Fatal(err)
	}
	sender := &recordingPushSender{}
	svc := service.New(store, memory.NewSessionStore(), service.Config{})
	svc.Now = func() time.Time { return now }
	svc.WebPush = sender
	svc.VAPIDPublicKey = "public"

	if err := svc.DispatchAnnouncementPushes(ctx); err != nil {
		t.Fatal(err)
	}
	if err := svc.DispatchAnnouncementPushes(ctx); err != nil {
		t.Fatal(err)
	}
	if len(sender.payloads) != 1 {
		t.Fatalf("sent payloads = %d, want 1", len(sender.payloads))
	}
}

const testP256DH = "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM"

func newWebPushTestService(t *testing.T, store *memory.CompetitionStore, now *time.Time) *service.Service {
	t.Helper()
	policy, err := webpush.NewEndpointPolicy(nil)
	if err != nil {
		t.Fatal(err)
	}
	svc := service.New(store, memory.NewSessionStore(), service.Config{})
	svc.Now = func() time.Time { return *now }
	svc.WebPush = &recordingPushSender{}
	svc.WebPushEndpoints = policy
	svc.VAPIDPublicKey = "public"
	return svc
}

func TestRegisterWebPushRejectsEndpointsOutsideThePushServices(t *testing.T) {
	now := time.Date(2026, 9, 24, 12, 0, 0, 0, time.UTC)
	store := memory.NewCompetitionStore()
	svc := newWebPushTestService(t, store, &now)
	for _, endpoint := range []string{
		"https://internal.example.test/hook",
		"https://10.0.0.1/hook",
		"https://[::ffff:127.0.0.1]/hook",
		"https://fcm.googleapis.com:8443/fcm/send/abc",
		"https://fcm.googleapis.com.attacker.example/fcm/send/abc",
	} {
		err := svc.RegisterWebPush(t.Context(), "contestant", endpoint, testP256DH, "AAAAAAAAAAAAAAAAAAAAAA")
		var coreErr *core.Error
		if !errors.As(err, &coreErr) || coreErr.Status != http.StatusUnprocessableEntity {
			t.Fatalf("RegisterWebPush(%s) = %v, want 422", endpoint, err)
		}
	}
	if err := svc.RegisterWebPush(t.Context(), "contestant", "https://fcm.googleapis.com/fcm/send/abc", testP256DH, "AAAAAAAAAAAAAAAAAAAAAA"); err != nil {
		t.Fatal(err)
	}
	subscriptions, err := store.ListWebPushSubscriptions(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(subscriptions) != 1 || subscriptions[0].Endpoint != "https://fcm.googleapis.com/fcm/send/abc" {
		t.Fatalf("subscriptions = %+v, want only the FCM endpoint", subscriptions)
	}
}

func TestDeleteWebPushRemovesSubscriptionsOutsideThePushServices(t *testing.T) {
	now := time.Date(2026, 9, 24, 12, 0, 0, 0, time.UTC)
	store := memory.NewCompetitionStore()
	svc := newWebPushTestService(t, store, &now)
	endpoint := "https://internal.example.test/stored-before-the-allowlist"
	if err := store.UpsertWebPushSubscription(t.Context(), core.WebPushSubscription{
		ContestantName: "contestant", Endpoint: endpoint, P256DH: "key", Auth: "auth", CreatedAt: now, UpdatedAt: now,
	}); err != nil {
		t.Fatal(err)
	}
	if err := svc.DeleteWebPush(t.Context(), "contestant", endpoint); err != nil {
		t.Fatal(err)
	}
	subscriptions, err := store.ListWebPushSubscriptions(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(subscriptions) != 0 {
		t.Fatalf("subscriptions = %d, want 0", len(subscriptions))
	}
}

// scriptedPushSender fails each endpoint's first sends as told and records
// the deliveries that succeed.
type scriptedPushSender struct {
	failures  map[string][]error
	delivered []string
}

func (s *scriptedPushSender) Send(_ context.Context, subscription core.WebPushSubscription, _ []byte) (bool, error) {
	if pending := s.failures[subscription.Endpoint]; len(pending) > 0 {
		s.failures[subscription.Endpoint] = pending[1:]
		return false, pending[0]
	}
	s.delivered = append(s.delivered, subscription.Endpoint)
	return false, nil
}

func setUpAnnouncement(t *testing.T, store *memory.CompetitionStore, now time.Time) {
	t.Helper()
	if _, err := store.ActivateContent(t.Context(), core.ContentSnapshot{
		CommitSHA: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
		Manifest: core.Manifest{Announcements: []core.Announcement{
			{Slug: "notice", Title: "通知", EffectiveFrom: now},
		}},
	}, core.NoActiveContentCommit); err != nil {
		t.Fatal(err)
	}
}

func storeSubscription(t *testing.T, store *memory.CompetitionStore, endpoint string, at time.Time) {
	t.Helper()
	if err := store.UpsertWebPushSubscription(t.Context(), core.WebPushSubscription{
		ContestantName: "contestant", Endpoint: endpoint, P256DH: "key", Auth: "auth", CreatedAt: at, UpdatedAt: at,
	}); err != nil {
		t.Fatal(err)
	}
}

func TestDispatchHoldsSubscriptionsOutsideTheAllowlistUntilAllowed(t *testing.T) {
	now := time.Date(2026, 9, 24, 12, 0, 0, 0, time.UTC)
	store := memory.NewCompetitionStore()
	setUpAnnouncement(t, store, now)
	held := "https://push.example.org/stored-before-the-host-was-allowed"
	allowed := "https://fcm.googleapis.com/fcm/send/allowed"
	storeSubscription(t, store, held, now.Add(-time.Minute))
	storeSubscription(t, store, allowed, now.Add(-time.Minute))

	sender := &scriptedPushSender{}
	svc := newWebPushTestService(t, store, &now)
	svc.WebPush = sender
	for range 2 {
		if err := svc.DispatchAnnouncementPushes(t.Context()); err != nil {
			t.Fatal(err)
		}
	}
	if len(sender.delivered) != 1 || sender.delivered[0] != allowed {
		t.Fatalf("delivered = %v, want only %s", sender.delivered, allowed)
	}
	subscriptions, err := store.ListWebPushSubscriptions(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(subscriptions) != 2 {
		t.Fatalf("subscriptions = %d, want 2: the held one must be kept", len(subscriptions))
	}

	// The operators add the host; the kept subscription now gets the
	// announcement it was held from, and the other one is not sent again.
	policy, err := webpush.NewEndpointPolicy([]string{"push.example.org"})
	if err != nil {
		t.Fatal(err)
	}
	svc.WebPushEndpoints = policy
	if err := svc.DispatchAnnouncementPushes(t.Context()); err != nil {
		t.Fatal(err)
	}
	if len(sender.delivered) != 2 || sender.delivered[1] != held {
		t.Fatalf("delivered = %v, want %s delivered after it was allowed", sender.delivered, held)
	}
}

func TestDispatchKeepsSubscriptionAfterTransientFailureAndRetries(t *testing.T) {
	now := time.Date(2026, 9, 24, 12, 0, 0, 0, time.UTC)
	store := memory.NewCompetitionStore()
	setUpAnnouncement(t, store, now)
	endpoint := "https://fcm.googleapis.com/fcm/send/flaky"
	storeSubscription(t, store, endpoint, now.Add(-time.Minute))
	dnsFailure := &net.DNSError{Err: "server misbehaving", Name: "fcm.googleapis.com.", IsTemporary: true}
	sender := &scriptedPushSender{failures: map[string][]error{endpoint: {dnsFailure}}}
	svc := newWebPushTestService(t, store, &now)
	svc.WebPush = sender

	if err := svc.DispatchAnnouncementPushes(t.Context()); !errors.Is(err, dnsFailure) {
		t.Fatalf("first dispatch = %v, want the DNS failure", err)
	}
	subscriptions, err := store.ListWebPushSubscriptions(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(subscriptions) != 1 {
		t.Fatalf("subscriptions = %d, want 1 kept after a transient failure", len(subscriptions))
	}
	if err := svc.DispatchAnnouncementPushes(t.Context()); err != nil {
		t.Fatal(err)
	}
	if err := svc.DispatchAnnouncementPushes(t.Context()); err != nil {
		t.Fatal(err)
	}
	if len(sender.delivered) != 1 || sender.delivered[0] != endpoint {
		t.Fatalf("delivered = %v, want one retry delivery", sender.delivered)
	}
}

func TestDispatchDeletesSubscriptionsThePushServiceExpired(t *testing.T) {
	now := time.Date(2026, 9, 24, 12, 0, 0, 0, time.UTC)
	store := memory.NewCompetitionStore()
	setUpAnnouncement(t, store, now)
	storeSubscription(t, store, "https://fcm.googleapis.com/fcm/send/gone", now.Add(-time.Minute))
	svc := newWebPushTestService(t, store, &now)
	svc.WebPush = expiringPushSender{}
	if err := svc.DispatchAnnouncementPushes(t.Context()); err != nil {
		t.Fatal(err)
	}
	subscriptions, err := store.ListWebPushSubscriptions(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(subscriptions) != 0 {
		t.Fatalf("subscriptions = %d, want 0 after 410", len(subscriptions))
	}
}

type expiringPushSender struct{}

func (expiringPushSender) Send(context.Context, core.WebPushSubscription, []byte) (bool, error) {
	return true, errors.New("Web Push subscription expired with status 410")
}
