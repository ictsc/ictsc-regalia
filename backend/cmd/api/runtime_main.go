package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/adapter/discord"
	githubadapter "github.com/ictsc/ictsc-regalia/backend/internal/adapter/github"
	"github.com/ictsc/ictsc-regalia/backend/internal/adapter/rstate"
	"github.com/ictsc/ictsc-regalia/backend/internal/adapter/sstate"
	webpushadapter "github.com/ictsc/ictsc-regalia/backend/internal/adapter/webpush"
	"github.com/ictsc/ictsc-regalia/backend/internal/config"
	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/ictsc/ictsc-regalia/backend/internal/infra/fanout"
	"github.com/ictsc/ictsc-regalia/backend/internal/infra/memory"
	"github.com/ictsc/ictsc-regalia/backend/internal/infra/postgres"
	redisinfra "github.com/ictsc/ictsc-regalia/backend/internal/infra/redis"
	"github.com/ictsc/ictsc-regalia/backend/internal/service"
	"github.com/ictsc/ictsc-regalia/backend/internal/session"
	"github.com/ictsc/ictsc-regalia/backend/internal/telemetry"
	"github.com/ictsc/ictsc-regalia/backend/internal/transport/httpserver"
)

func run() error {
	cfg, err := config.LoadRuntime()
	if err != nil {
		return fmt.Errorf("load configuration: %w", err)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	shutdownTelemetry, err := telemetry.Setup(ctx)
	if err != nil {
		return fmt.Errorf("set up telemetry: %w", err)
	}
	defer func() {
		// Flush buffered spans and metrics after the HTTP server has drained.
		flushCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := shutdownTelemetry(flushCtx); err != nil {
			log.Printf("shut down telemetry: %v", err)
		}
	}()

	store, sessions, events, cleanup, err := runtimeStores(ctx, cfg)
	if err != nil {
		return err
	}
	defer cleanup()
	discordClient, contentClient, deploymentClient, err := runtimeAdapters(cfg)
	if err != nil {
		return err
	}
	roles := make(map[string]struct{}, len(cfg.DiscordAdminRoleIDs))
	for _, role := range cfg.DiscordAdminRoleIDs {
		roles[role] = struct{}{}
	}
	svc := service.New(store, sessions, service.Config{
		ContestantRedirectURI:            cfg.ContestantRedirectURI,
		AdminRedirectURI:                 cfg.AdminRedirectURI,
		ContentRepository:                cfg.GitHubRepository,
		ContentRef:                       cfg.GitHubRef,
		CallbackBaseURL:                  cfg.CallbackBaseURL,
		AdminGuildID:                     cfg.DiscordAdminGuildID,
		ContestantGuildID:                cfg.DiscordContestantGuildID,
		DiscordRoleTeams:                 cfg.DiscordRoleTeams,
		AdminRoleIDs:                     roles,
		SecondaryQualifierMode:           cfg.SecondaryQualifierMode,
		SecondaryQualifierAnswerInterval: cfg.SecondaryQualifierAnswerInterval,
		DevTools:                         cfg.DevFakeMode,
	})
	svc.Discord, svc.Content, svc.Deployments = discordClient, contentClient, deploymentClient
	svc.Events, svc.AnswerEvents = events.deployments, events.answers
	if cfg.WebPushVAPIDPublicKey != "" {
		pushPolicy, err := webpushadapter.NewEndpointPolicy(cfg.WebPushExtraAllowedHosts)
		if err != nil {
			return err
		}
		svc.WebPush = webpushadapter.New(webpushadapter.Config{
			Subject: cfg.WebPushVAPIDSubject, PublicKey: cfg.WebPushVAPIDPublicKey, PrivateKey: cfg.WebPushVAPIDPrivateKey,
		}, pushPolicy)
		svc.WebPushEndpoints = pushPolicy
		svc.VAPIDPublicKey = cfg.WebPushVAPIDPublicKey
		go runAnnouncementPushDispatcher(ctx, svc)
	}
	if _, ok := deploymentClient.(service.DeploymentProber); ok {
		go runDeploymentPoller(ctx, svc, cfg.RStatePollInterval)
	}
	streamsDone := make(chan struct{})
	handler, err := httpserver.New(svc, httpserver.Options{
		SecureCookies: cfg.SecureCookies, AllowedOrigins: cfg.AllowedOrigins,
		SStateCallbackToken: cfg.SStateCallbackToken, ReadTimeout: cfg.ReadHeaderTimeout,
		StreamsDone: streamsDone,
		StreamLimits: httpserver.StreamLimits{
			PerContestant: cfg.SSEMaxStreamsPerContestant, PerAdmin: cfg.SSEMaxStreamsPerAdmin,
			PerInstance: cfg.SSEMaxStreamsPerInstance,
		},
	})
	if err != nil {
		return fmt.Errorf("build HTTP router: %w", err)
	}
	server := &http.Server{
		Addr: cfg.Address, Handler: handler, ReadHeaderTimeout: cfg.ReadHeaderTimeout,
		ReadTimeout: cfg.ReadHeaderTimeout, WriteTimeout: 0, IdleTimeout: cfg.ReadHeaderTimeout * 12,
	}
	// Shutdown waits for active requests; end SSE streams so it waits only
	// for ordinary requests, and browsers reconnect to another instance.
	server.RegisterOnShutdown(func() { close(streamsDone) })
	serverErrors := make(chan error, 1)
	go func() { serverErrors <- server.ListenAndServe() }()
	select {
	case err := <-serverErrors:
		if !errors.Is(err, http.ErrServerClosed) {
			return fmt.Errorf("serve HTTP: %w", err)
		}
		return nil
	case <-ctx.Done():
	}
	shutdownCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		return fmt.Errorf("shutdown HTTP server: %w", err)
	}
	return nil
}

func runAnnouncementPushDispatcher(ctx context.Context, svc *service.Service) {
	dispatch := func() {
		if err := svc.DispatchAnnouncementPushes(ctx); err != nil && ctx.Err() == nil {
			log.Printf("dispatch announcement Web Push: %v", err)
		}
	}
	dispatch()
	ticker := time.NewTicker(15 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			dispatch()
		}
	}
}

// runDeploymentPoller stands in for callbacks from gateways that have none.
func runDeploymentPoller(ctx context.Context, svc *service.Service, interval time.Duration) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if err := svc.PollDeployments(ctx); err != nil && ctx.Err() == nil {
				log.Printf("poll deployments: %v", err)
			}
		}
	}
}

// eventBuses holds one bus per realtime stream so that subscribers decode only
// the events they expect.
type eventBuses struct {
	deployments service.EventBus
	answers     service.EventBus
}

func runtimeStores(ctx context.Context, cfg config.Runtime) (core.Store, session.Store, eventBuses, func(), error) {
	if cfg.DevFakeMode && cfg.DatabaseURL == "" && cfg.RedisURL == "" {
		return memory.NewCompetitionStore(), memory.NewSessionStore(), eventBuses{deployments: memory.NewEventBus(), answers: memory.NewEventBus()}, func() {}, nil
	}
	if cfg.DatabaseURL == "" || cfg.RedisURL == "" {
		return nil, nil, eventBuses{}, nil, fmt.Errorf("ICTSC_DATABASE_URL and ICTSC_REDIS_URL must either both be set or both be empty in development fake mode")
	}
	store, err := postgres.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return nil, nil, eventBuses{}, nil, fmt.Errorf("open PostgreSQL: %w", err)
	}
	redisStore, err := redisinfra.Open(ctx, cfg.RedisURL)
	if err != nil {
		store.Close()
		return nil, nil, eventBuses{}, nil, fmt.Errorf("open Redis: %w", err)
	}
	cleanup := func() {
		_ = redisStore.Close()
		store.Close()
	}
	return store, redisStore, eventBuses{
		// One Redis subscription per channel per instance, shared by every
		// open SSE stream.
		deployments: fanout.New(redisinfra.NewDeploymentBus(redisStore)),
		answers:     fanout.New(redisinfra.NewAnswerBus(redisStore)),
	}, cleanup, nil
}

func runtimeAdapters(cfg config.Runtime) (service.Discord, service.ContentSource, service.DeploymentGateway, error) {
	var discordClient service.Discord = disabledDiscord{}
	if cfg.DevFakeMode && cfg.DiscordClientID == "" && cfg.DiscordClientSecret == "" && cfg.DiscordAdminGuildID != "" && len(cfg.DiscordAdminRoleIDs) > 0 {
		discordClient = previewDiscord{guildID: cfg.DiscordAdminGuildID, roleIDs: cfg.DiscordAdminRoleIDs}
	}
	var contentClient service.ContentSource = disabledContent{}
	var deploymentClient service.DeploymentGateway = disabledDeployments{}
	if !cfg.DevFakeMode || cfg.DiscordClientID != "" || cfg.DiscordClientSecret != "" {
		client, err := discord.New(discord.Config{
			ClientID: cfg.DiscordClientID, ClientSecret: cfg.DiscordClientSecret,
			AdminGuildID: cfg.DiscordAdminGuildID, ContestantGuildID: cfg.DiscordContestantGuildID, AllowedAdminRoleIDs: cfg.DiscordAdminRoleIDs,
		})
		if err != nil {
			return nil, nil, nil, fmt.Errorf("configure Discord: %w", err)
		}
		discordClient = client
	}
	if !cfg.DevFakeMode || cfg.GitHubRepository != "" {
		client, err := githubadapter.New(githubadapter.Config{
			APIBaseURL: cfg.GitHubAPIBaseURL, APIToken: cfg.GitHubAPIToken,
			SchedulePath: cfg.GitHubSchedulePath, SecondaryQualifierMode: cfg.SecondaryQualifierMode, Issuer: cfg.GitHubOIDCIssuer,
			Audience: cfg.GitHubOIDCAudience, RepositoryID: cfg.GitHubRepositoryID,
			Repository: cfg.GitHubRepository, Ref: cfg.GitHubRef, WorkflowRef: cfg.GitHubWorkflowRef,
			DiscoveryURL: cfg.GitHubDiscoveryURL, AllowInsecureHTTP: cfg.AllowInsecureHTTP,
		})
		if err != nil {
			return nil, nil, nil, fmt.Errorf("configure GitHub content: %w", err)
		}
		contentClient = client
	}
	if cfg.SecondaryQualifierMode {
		if !cfg.DevFakeMode || cfg.RStateBaseURL != "" {
			client, err := rstate.New(rstate.Config{
				BaseURL: cfg.RStateBaseURL, AdminUser: cfg.RStateAdminUser, AdminPassword: cfg.RStateAdminPassword,
				AllowInsecureHTTP: cfg.RStateAllowHTTP || cfg.AllowInsecureHTTP,
			})
			if err != nil {
				return nil, nil, nil, fmt.Errorf("configure rstate: %w", err)
			}
			deploymentClient = client
		}
	} else if !cfg.DevFakeMode || cfg.SStateBaseURL != "" {
		client, err := sstate.New(sstate.Config{
			BaseURL: cfg.SStateBaseURL, BearerToken: cfg.SStateRequestToken, AllowInsecureHTTP: cfg.AllowInsecureHTTP,
		})
		if err != nil {
			return nil, nil, nil, fmt.Errorf("configure SState: %w", err)
		}
		deploymentClient = client
	}
	return discordClient, contentClient, deploymentClient, nil
}
