package service

import (
	"context"
	"net/http"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

// DevContestPhase is the active schedule's phase at the current time.
type DevContestPhase struct {
	Phase    core.ContestPhase
	Sections []core.Section
	// Shifted reports that the development switch has moved the sections
	// away from schedule.yaml.
	Shifted bool
}

// DevContestPhaseEnabled reports whether admins may move the schedule to try
// the contest phases: development fake mode with secondary qualifier mode.
func (s *Service) DevContestPhaseEnabled() bool {
	return s.Config.DevTools && s.Config.SecondaryQualifierMode
}

// ContestPhase returns the phase of the active schedule at the current time.
func (s *Service) ContestPhase(ctx context.Context) (DevContestPhase, error) {
	snapshot, err := s.Store.ActiveContent(ctx)
	if err != nil {
		return DevContestPhase{}, err
	}
	return DevContestPhase{
		Phase:    core.ContestPhaseAt(snapshot.Manifest.Sections, s.Now()),
		Sections: snapshot.Manifest.Sections,
		Shifted:  len(snapshot.Manifest.ScheduleSections) > 0,
	}, nil
}

// SetDevContestPhase shifts the active schedule relative to now so the
// contest is in phase. It rewrites the stored manifest, keeping schedule.yaml's
// sections beside it so content refreshes keep the shift and
// ResetDevContestPhase can undo it. It is refused outside development
// secondary qualifier mode.
func (s *Service) SetDevContestPhase(ctx context.Context, phase core.ContestPhase) (DevContestPhase, error) {
	if !s.DevContestPhaseEnabled() {
		return DevContestPhase{}, devContestPhaseDisabled()
	}
	snapshot, err := s.Store.ActiveContent(ctx)
	if err != nil {
		return DevContestPhase{}, err
	}
	schedule := snapshot.Manifest.ScheduleSections
	if len(schedule) == 0 {
		schedule = snapshot.Manifest.Sections
	}
	shifted := core.ShiftSectionsToPhase(snapshot.Manifest.Sections, phase, s.Now())
	if _, err := s.Store.ReplaceActiveSections(ctx, shifted, schedule); err != nil {
		return DevContestPhase{}, err
	}
	return s.ContestPhase(ctx)
}

// ResetDevContestPhase puts the active schedule back to schedule.yaml's dates.
func (s *Service) ResetDevContestPhase(ctx context.Context) (DevContestPhase, error) {
	if !s.DevContestPhaseEnabled() {
		return DevContestPhase{}, devContestPhaseDisabled()
	}
	snapshot, err := s.Store.ActiveContent(ctx)
	if err != nil {
		return DevContestPhase{}, err
	}
	if len(snapshot.Manifest.ScheduleSections) > 0 {
		if _, err := s.Store.ReplaceActiveSections(ctx, snapshot.Manifest.ScheduleSections, nil); err != nil {
			return DevContestPhase{}, err
		}
	}
	return s.ContestPhase(ctx)
}

func devContestPhaseDisabled() error {
	return core.NewError(http.StatusNotFound, "resource_not_found", "Contest phase switching is only available in development secondary qualifier mode")
}
