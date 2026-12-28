package postgres

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

func (s *Store) ReplaceActiveSections(ctx context.Context, sections, scheduleSections []core.Section) (core.ContentSnapshot, error) {
	encoded, err := json.Marshal(sections)
	if err != nil {
		return core.ContentSnapshot{}, core.WrapError(http.StatusInternalServerError, "internal_error", "Sections cannot be encoded", err)
	}
	// A NULL schedule removes the kept schedule.yaml sections.
	var schedule any
	if len(scheduleSections) > 0 {
		encodedSchedule, err := json.Marshal(scheduleSections)
		if err != nil {
			return core.ContentSnapshot{}, core.WrapError(http.StatusInternalServerError, "internal_error", "Sections cannot be encoded", err)
		}
		schedule = string(encodedSchedule)
	}
	tag, err := s.pool.Exec(ctx, `
		UPDATE content_snapshots SET manifest=CASE
			WHEN $2::jsonb IS NULL THEN jsonb_set(manifest,'{sections}',$1::jsonb) - 'schedule_sections'
			ELSE jsonb_set(jsonb_set(manifest,'{sections}',$1::jsonb),'{schedule_sections}',$2::jsonb)
		END
		WHERE active=true`, encoded, schedule)
	if err != nil {
		return core.ContentSnapshot{}, dbError(err)
	}
	if tag.RowsAffected() == 0 {
		return core.ContentSnapshot{}, core.NewError(http.StatusBadGateway, "content_not_available", "No valid content snapshot is available")
	}
	return s.ActiveContent(ctx)
}
