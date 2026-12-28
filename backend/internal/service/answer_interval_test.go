package service

import (
	"testing"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

func TestAnswerIntervalShortensOnlyInSecondaryQualifierMode(t *testing.T) {
	tests := []struct {
		name   string
		config Config
		want   time.Duration
	}{
		{name: "final", config: Config{SecondaryQualifierAnswerInterval: time.Minute}, want: core.AnswerInterval},
		{name: "secondary qualifier", config: Config{SecondaryQualifierMode: true, SecondaryQualifierAnswerInterval: time.Minute}, want: time.Minute},
		{name: "secondary qualifier without interval", config: Config{SecondaryQualifierMode: true}, want: 0},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := (&Service{Config: test.config}).AnswerInterval(); got != test.want {
				t.Fatalf("AnswerInterval() = %v, want %v", got, test.want)
			}
		})
	}
}
