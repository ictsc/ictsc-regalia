package config

import (
	"strings"
	"testing"
	"time"
)

var runtimeEnvKeys = []string{
	"ICTSC_DEV_FAKE_MODE", "ICTSC_SECONDARY_QUALIFIER_MODE", "ICTSC_SECURE_COOKIES", "ICTSC_ALLOW_INSECURE_UPSTREAMS",
	"ICTSC_ALLOWED_ORIGINS", "ICTSC_DATABASE_URL", "ICTSC_REDIS_URL",
	"ICTSC_DISCORD_CLIENT_ID", "ICTSC_DISCORD_CLIENT_SECRET", "ICTSC_DISCORD_CONTESTANT_REDIRECT_URI",
	"ICTSC_DISCORD_ADMIN_REDIRECT_URI", "ICTSC_DISCORD_ADMIN_GUILD_ID", "ICTSC_DISCORD_CONTESTANT_GUILD_ID", "ICTSC_DISCORD_ADMIN_ROLE_IDS",
	"ICTSC_GITHUB_API_TOKEN", "ICTSC_GITHUB_OIDC_AUDIENCE", "ICTSC_GITHUB_REPOSITORY_ID",
	"ICTSC_GITHUB_REPOSITORY", "ICTSC_GITHUB_REF", "ICTSC_GITHUB_WORKFLOW_REF",
	"ICTSC_SSTATE_BASE_URL", "ICTSC_SSTATE_REQUEST_TOKEN", "ICTSC_SSTATE_CALLBACK_TOKEN",
	"ICTSC_CALLBACK_BASE_URL", "ICTSC_API_READ_HEADER_TIMEOUT", "ICTSC_API_SHUTDOWN_TIMEOUT",
	"ICTSC_DISCORD_ROLE_TEAMS", "ICTSC_RSTATE_BASE_URL", "ICTSC_RSTATE_ADMIN_USER", "ICTSC_RSTATE_ADMIN_PASSWORD", "ICTSC_RSTATE_POLL_INTERVAL", "ICTSC_RSTATE_ALLOW_HTTP",
	"ICTSC_SSE_MAX_STREAMS_PER_CONTESTANT", "ICTSC_SSE_MAX_STREAMS_PER_ADMIN", "ICTSC_SSE_MAX_STREAMS_PER_INSTANCE",
	"ICTSC_SECONDARY_QUALIFIER_ANSWER_INTERVAL_SECONDS",
}

func clearRuntimeEnv(t *testing.T) {
	t.Helper()
	for _, key := range runtimeEnvKeys {
		t.Setenv(key, "")
	}
}

func setValidProductionRuntimeEnv(t *testing.T) {
	t.Helper()
	clearRuntimeEnv(t)
	values := map[string]string{
		"ICTSC_ALLOWED_ORIGINS":                 "https://score.example,https://admin.example",
		"ICTSC_DATABASE_URL":                    "postgres://ictsc:secret@postgres:5432/ictscore",
		"ICTSC_REDIS_URL":                       "redis://redis:6379/0",
		"ICTSC_DISCORD_CLIENT_ID":               "123456789012345678",
		"ICTSC_DISCORD_CLIENT_SECRET":           "discord-secret",
		"ICTSC_DISCORD_CONTESTANT_REDIRECT_URI": "https://score.example/api/v1/auth/discord/callback",
		"ICTSC_DISCORD_ADMIN_REDIRECT_URI":      "https://score.example/api/v1/admin/auth/discord/callback",
		"ICTSC_DISCORD_ADMIN_GUILD_ID":          "223456789012345678",
		"ICTSC_DISCORD_ADMIN_ROLE_IDS":          "323456789012345678,423456789012345678",
		"ICTSC_GITHUB_API_TOKEN":                "github-token",
		"ICTSC_GITHUB_OIDC_AUDIENCE":            "ictsc-score",
		"ICTSC_GITHUB_REPOSITORY_ID":            "123456789",
		"ICTSC_GITHUB_REPOSITORY":               "ictsc/content",
		"ICTSC_GITHUB_REF":                      "refs/heads/main",
		"ICTSC_GITHUB_WORKFLOW_REF":             "ictsc/content/.github/workflows/publish.yml@refs/heads/main",
		"ICTSC_SSTATE_BASE_URL":                 "https://sstate.example",
		"ICTSC_SSTATE_REQUEST_TOKEN":            "request-token",
		"ICTSC_SSTATE_CALLBACK_TOKEN":           "callback-token",
		"ICTSC_CALLBACK_BASE_URL":               "https://score.example",
	}
	for key, value := range values {
		t.Setenv(key, value)
	}
}

func TestLoadRuntimeProductionValidatesAndDefaultsSecureCookies(t *testing.T) {
	setValidProductionRuntimeEnv(t)
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.SecureCookies || cfg.DevFakeMode || cfg.SecondaryQualifierMode {
		t.Fatalf("unexpected security mode: %#v", cfg)
	}
	if len(cfg.AllowedOrigins) != 2 || len(cfg.DiscordAdminRoleIDs) != 2 {
		t.Fatalf("CSV settings were not parsed: %#v", cfg)
	}
}

func TestLoadRuntimeRejectsMissingProductionSecret(t *testing.T) {
	setValidProductionRuntimeEnv(t)
	t.Setenv("ICTSC_SSTATE_CALLBACK_TOKEN", "")
	_, err := LoadRuntime()
	if err == nil || !strings.Contains(err.Error(), "ICTSC_SSTATE_CALLBACK_TOKEN") {
		t.Fatalf("error = %v", err)
	}
}

func setValidSecondaryQualifierRuntimeEnv(t *testing.T) {
	t.Helper()
	setValidProductionRuntimeEnv(t)
	for _, key := range []string{"ICTSC_SSTATE_BASE_URL", "ICTSC_SSTATE_REQUEST_TOKEN", "ICTSC_SSTATE_CALLBACK_TOKEN", "ICTSC_CALLBACK_BASE_URL"} {
		t.Setenv(key, "")
	}
	t.Setenv("ICTSC_SECONDARY_QUALIFIER_MODE", "true")
	t.Setenv("ICTSC_RSTATE_BASE_URL", "https://rstate.example")
	t.Setenv("ICTSC_RSTATE_ADMIN_PASSWORD", "rstate-password")
}

func TestLoadRuntimeSecondaryQualifierUsesRstateInsteadOfSState(t *testing.T) {
	setValidSecondaryQualifierRuntimeEnv(t)
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.SecondaryQualifierMode || cfg.RStateBaseURL != "https://rstate.example" || cfg.RStateAdminUser != "ictsc" || cfg.RStatePollInterval != 10*time.Second {
		t.Fatalf("unexpected rstate settings: %#v", cfg)
	}

	t.Setenv("ICTSC_RSTATE_ADMIN_PASSWORD", "")
	if _, err := LoadRuntime(); err == nil || !strings.Contains(err.Error(), "ICTSC_RSTATE_ADMIN_PASSWORD") {
		t.Fatalf("error = %v", err)
	}
}

func TestLoadRuntimeMapsDiscordRolesToTeamsOneToNinetyNine(t *testing.T) {
	setValidProductionRuntimeEnv(t)
	t.Setenv("ICTSC_DISCORD_CONTESTANT_GUILD_ID", "523456789012345678")
	t.Setenv("ICTSC_DISCORD_ROLE_TEAMS", `{"623456789012345678":1,"723456789012345678":99}`)
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.DiscordRoleTeams["623456789012345678"] != 1 {
		t.Fatalf("role teams = %#v", cfg.DiscordRoleTeams)
	}
	for _, team := range []string{"0", "100"} {
		t.Setenv("ICTSC_DISCORD_ROLE_TEAMS", `{"623456789012345678":`+team+`}`)
		if _, err := LoadRuntime(); err == nil || !strings.Contains(err.Error(), "team role mapping") {
			t.Fatalf("team %s: error = %v", team, err)
		}
	}
}

func TestLoadRuntimeRstateHTTPNeedsExplicitOptIn(t *testing.T) {
	setValidSecondaryQualifierRuntimeEnv(t)
	t.Setenv("ICTSC_RSTATE_BASE_URL", "http://rstate:8089")
	if _, err := LoadRuntime(); err == nil || !strings.Contains(err.Error(), "rstate base URL must use HTTPS") {
		t.Fatalf("error = %v", err)
	}
	t.Setenv("ICTSC_RSTATE_ALLOW_HTTP", "true")
	t.Setenv("ICTSC_RSTATE_POLL_INTERVAL", "3s")
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.RStateAllowHTTP || cfg.RStatePollInterval != 3*time.Second {
		t.Fatalf("unexpected rstate settings: %#v", cfg)
	}
}

func TestLoadRuntimeDevelopmentFakeAllowsLocalHTTP(t *testing.T) {
	clearRuntimeEnv(t)
	t.Setenv("ICTSC_DEV_FAKE_MODE", "true")
	t.Setenv("ICTSC_ALLOWED_ORIGINS", "http://localhost:3000")
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.SecureCookies || !cfg.DevFakeMode {
		t.Fatalf("unexpected fake mode: %#v", cfg)
	}
}

func TestLoadRuntimeRejectsInsecureUpstreamsOutsideDev(t *testing.T) {
	setValidProductionRuntimeEnv(t)
	t.Setenv("ICTSC_ALLOW_INSECURE_UPSTREAMS", "true")
	if _, err := LoadRuntime(); err == nil {
		t.Fatal("expected insecure upstream validation error")
	}
}

func TestLoadRuntimeRejectsOriginPathAndBadDuration(t *testing.T) {
	tests := []struct {
		name  string
		key   string
		value string
	}{
		{name: "origin path", key: "ICTSC_ALLOWED_ORIGINS", value: "https://score.example/path"},
		{name: "duration", key: "ICTSC_API_READ_HEADER_TIMEOUT", value: "0s"},
		{name: "database scheme", key: "ICTSC_DATABASE_URL", value: "mysql://db/ictscore"},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			setValidProductionRuntimeEnv(t)
			t.Setenv(test.key, test.value)
			if _, err := LoadRuntime(); err == nil {
				t.Fatal("expected validation error")
			}
		})
	}
}

func TestLoadRuntimeSecondaryQualifierMode(t *testing.T) {
	setValidSecondaryQualifierRuntimeEnv(t)
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if !cfg.SecondaryQualifierMode {
		t.Fatalf("secondary qualifier mode was not enabled: %#v", cfg)
	}
}

func TestLoadRuntimeSSEStreamLimits(t *testing.T) {
	setValidProductionRuntimeEnv(t)
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.SSEMaxStreamsPerContestant != 6 || cfg.SSEMaxStreamsPerAdmin != 10 || cfg.SSEMaxStreamsPerInstance != 600 {
		t.Fatalf("default SSE limits = %d/%d/%d, want 6/10/600", cfg.SSEMaxStreamsPerContestant, cfg.SSEMaxStreamsPerAdmin, cfg.SSEMaxStreamsPerInstance)
	}

	t.Setenv("ICTSC_SSE_MAX_STREAMS_PER_CONTESTANT", "3")
	t.Setenv("ICTSC_SSE_MAX_STREAMS_PER_ADMIN", "0")
	t.Setenv("ICTSC_SSE_MAX_STREAMS_PER_INSTANCE", "1200")
	cfg, err = LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.SSEMaxStreamsPerContestant != 3 || cfg.SSEMaxStreamsPerAdmin != 0 || cfg.SSEMaxStreamsPerInstance != 1200 {
		t.Fatalf("configured SSE limits = %d/%d/%d", cfg.SSEMaxStreamsPerContestant, cfg.SSEMaxStreamsPerAdmin, cfg.SSEMaxStreamsPerInstance)
	}

	for _, value := range []string{"-1", "five"} {
		t.Setenv("ICTSC_SSE_MAX_STREAMS_PER_CONTESTANT", value)
		if _, err := LoadRuntime(); err == nil || !strings.Contains(err.Error(), "ICTSC_SSE_MAX_STREAMS_PER_CONTESTANT") {
			t.Errorf("%q: error = %v", value, err)
		}
	}
}

func TestLoadRuntimeSecondaryQualifierAnswerInterval(t *testing.T) {
	setValidSecondaryQualifierRuntimeEnv(t)
	cfg, err := LoadRuntime()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.SecondaryQualifierAnswerInterval != time.Minute {
		t.Fatalf("default interval = %v, want 1m", cfg.SecondaryQualifierAnswerInterval)
	}

	for raw, want := range map[string]time.Duration{"0": 0, "5": 5 * time.Second, " 90 ": 90 * time.Second, "86400": 24 * time.Hour} {
		t.Setenv("ICTSC_SECONDARY_QUALIFIER_ANSWER_INTERVAL_SECONDS", raw)
		cfg, err := LoadRuntime()
		if err != nil {
			t.Fatalf("%q: %v", raw, err)
		}
		if cfg.SecondaryQualifierAnswerInterval != want {
			t.Fatalf("%q: interval = %v, want %v", raw, cfg.SecondaryQualifierAnswerInterval, want)
		}
	}

	for _, raw := range []string{"-1", "1m", "1.5", "abc", "86401"} {
		t.Setenv("ICTSC_SECONDARY_QUALIFIER_ANSWER_INTERVAL_SECONDS", raw)
		if _, err := LoadRuntime(); err == nil || !strings.Contains(err.Error(), "ICTSC_SECONDARY_QUALIFIER_ANSWER_INTERVAL_SECONDS") {
			t.Fatalf("%q: error = %v", raw, err)
		}
	}
}
