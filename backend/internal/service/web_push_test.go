package service_test

import (
	"context"
	"errors"
	"fmt"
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

func TestRegisterWebPushKeepsTheMostRecentSubscriptionsPerContestant(t *testing.T) {
	now := time.Date(2026, 9, 24, 12, 0, 0, 0, time.UTC)
	store := memory.NewCompetitionStore()
	svc := newWebPushTestService(t, store, &now)
	register := func(contestant string, index int) {
		t.Helper()
		endpoint := fmt.Sprintf("https://fcm.googleapis.com/fcm/send/%s-%d", contestant, index)
		if err := svc.RegisterWebPush(t.Context(), contestant, endpoint, testP256DH, "AAAAAAAAAAAAAAAAAAAAAA"); err != nil {
			t.Fatal(err)
		}
		now = now.Add(time.Second)
	}
	register("other", 0)
	for index := range service.MaxWebPushSubscriptionsPerContestant + 3 {
		register("contestant", index)
	}
	// Updating an existing subscription keeps it and does not count twice.
	register("contestant", 3)
	register("contestant", service.MaxWebPushSubscriptionsPerContestant+3)

	subscriptions, err := store.ListWebPushSubscriptions(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	owned := map[string]bool{}
	others := 0
	for _, subscription := range subscriptions {
		if subscription.ContestantName == "contestant" {
			owned[subscription.Endpoint] = true
		} else {
			others++
		}
	}
	if len(owned) != service.MaxWebPushSubscriptionsPerContestant || others != 1 {
		t.Fatalf("owned = %d, others = %d, want %d and 1", len(owned), others, service.MaxWebPushSubscriptionsPerContestant)
	}
	for _, kept := range []int{3, 5, 12, 13} {
		if !owned[fmt.Sprintf("https://fcm.googleapis.com/fcm/send/contestant-%d", kept)] {
			t.Errorf("subscription %d was dropped", kept)
		}
	}
	for _, dropped := range []int{0, 1, 2, 4} {
		if owned[fmt.Sprintf("https://fcm.googleapis.com/fcm/send/contestant-%d", dropped)] {
			t.Errorf("subscription %d was kept", dropped)
		}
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
