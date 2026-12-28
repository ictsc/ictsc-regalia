package httpserver

import (
	"github.com/ictsc/ictsc-regalia/backend/internal/service"
	api "github.com/ictsc/ictsc-regalia/backend/internal/transport/api"
)

type Handler struct {
	service *service.Service
	options Options
	// streams counts the SSE streams this instance serves now.
	streams streamCounter
}

var _ api.StrictServerInterface = (*Handler)(nil)
