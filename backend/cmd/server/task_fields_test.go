package main

import (
	"path/filepath"
	"testing"

	"github.com/daronetster/todoapp/backend/internal/dto"
)

// createTask used to append field values to a local copy after the task was
// already persisted, so they were silently dropped and GET /tasks/{id}/fields
// returned nothing. They must now be stored.
func TestCreateTaskPersistsFieldValues(t *testing.T) {
	store, err := newAuthStore(filepath.Join(t.TempDir(), "auth.json"))
	if err != nil {
		t.Fatalf("newAuthStore: %v", err)
	}

	text := "hello"
	task, err := store.createTask("user-1", dto.CreateTaskRequest{
		WorkspaceID: "ws-1",
		Title:       "task with fields",
		FieldValues: []dto.FieldValueDTO{
			{FieldID: "field-1", Kind: dto.ValueText, Text: &text},
		},
	})
	if err != nil {
		t.Fatalf("createTask: %v", err)
	}

	fields := store.getTaskFields(string(task.ID))
	if len(fields) != 1 {
		t.Fatalf("expected 1 stored field value, got %d", len(fields))
	}
	if fields[0].FieldID != "field-1" || fields[0].Text == nil || *fields[0].Text != "hello" {
		t.Fatalf("stored field value not round-tripped: %+v", fields[0])
	}
}

// setTaskFields used to discard the persistLocked error and return success, so a
// failed write was reported to the client as 200. The error must now propagate.
func TestSetTaskFieldsPropagatesPersistError(t *testing.T) {
	store, err := newAuthStore(filepath.Join(t.TempDir(), "auth.json"))
	if err != nil {
		t.Fatalf("newAuthStore: %v", err)
	}

	task, err := store.createTask("user-1", dto.CreateTaskRequest{
		WorkspaceID: "ws-1",
		Title:       "task",
	})
	if err != nil {
		t.Fatalf("createTask: %v", err)
	}

	// Point the store at a directory so the next os.WriteFile fails.
	store.path = t.TempDir()

	text := "x"
	if _, err := store.setTaskFields(string(task.ID), []dto.FieldValueDTO{
		{FieldID: "field-1", Kind: dto.ValueText, Text: &text},
	}); err == nil {
		t.Fatal("expected setTaskFields to propagate the persistence error")
	}
}
