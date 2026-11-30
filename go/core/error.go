package core

import "encoding/json"

type ObsidianError struct {
	IsObsidianError bool
	Sdk                string
	Code               string
	Msg                string
	// Reachable for a debugger, invisible to a serialiser: the context holds
	// the live spec and options, and an error is what gets logged.
	Ctx    *Context `json:"-"`
	Result any
	Spec   any
	// The HTTP status, -1 when there was no response.
	Status int
	// The error the caller's own fetcher returned, raw; never serialised.
	Cause error `json:"-"`
}

func NewObsidianError(code string, msg string, ctx *Context) *ObsidianError {
	return &ObsidianError{
		IsObsidianError: true,
		Sdk:                "Obsidian",
		Code:               code,
		Msg:                msg,
		Ctx:                ctx,
		Status:             -1,
	}
}

func (e *ObsidianError) NotFound() bool {
	return 404 == e.Status
}

func (e *ObsidianError) Error() string {
	return e.Msg
}

func (e *ObsidianError) Unwrap() error {
	return e.Cause
}

// What makeError attached is already cleaned; the context is not part of
// the record.
func (e *ObsidianError) Record() map[string]any {
	return map[string]any{
		"sdk":     e.Sdk,
		"code":    e.Code,
		"message": e.Msg,
		"status":  e.Status,
		"result":  e.Result,
		"spec":    e.Spec,
	}
}

func (e *ObsidianError) MarshalJSON() ([]byte, error) {
	return json.Marshal(e.Record())
}
