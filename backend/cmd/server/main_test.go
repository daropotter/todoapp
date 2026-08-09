package main

import (
	"path/filepath"
	"testing"

	"github.com/daronetster/todoapp/backend/internal/dto"
)

func TestWorkflowLifecycle(t *testing.T) {
	store, err := newAuthStore(filepath.Join(t.TempDir(), "auth.json"))
	if err != nil {
		t.Fatalf("newAuthStore: %v", err)
	}

	workflow, err := store.createWorkflow("user-1", dto.CreateWorkflowRequest{
		Name:        "Qualify leads",
		TriggerType: dto.WorkflowTriggerNewLead,
		Steps: []dto.CreateWorkflowStep{{
			ActionType:   dto.WorkflowActionDraftReply,
			Instructions: "Draft a short follow-up email",
		}},
	})
	if err != nil {
		t.Fatalf("createWorkflow: %v", err)
	}

	if workflow.Name != "Qualify leads" {
		t.Fatalf("unexpected workflow name: %s", workflow.Name)
	}
	if workflow.LastRun != nil {
		t.Fatalf("expected no last run before execution")
	}

	run, err := store.runWorkflow("user-1", string(workflow.ID))
	if err != nil {
		t.Fatalf("runWorkflow: %v", err)
	}
	if run.Status != "completed" {
		t.Fatalf("unexpected run status: %s", run.Status)
	}
	if run.Output == "" {
		t.Fatal("expected run output")
	}

	items := store.listWorkflows("user-1")
	if len(items) != 1 {
		t.Fatalf("expected one workflow, got %d", len(items))
	}
	if items[0].LastRun == nil {
		t.Fatal("expected persisted last run")
	}
}

func TestValidateWorkflowInput(t *testing.T) {
	err := validateWorkflowInput("", dto.WorkflowTriggerManual, []dto.CreateWorkflowStep{{
		ActionType:   dto.WorkflowActionDraftReply,
		Instructions: "Draft something",
	}})
	if err == nil {
		t.Fatal("expected validation error for empty name")
	}
}

func TestTaskLifecycle(t *testing.T) {
	store, err := newAuthStore(filepath.Join(t.TempDir(), "auth.json"))
	if err != nil {
		t.Fatalf("newAuthStore: %v", err)
	}

	userID := "user-1"
	workspaceID := "ws-1"

	// Create an inbox task
	inboxTask, err := store.createTask(userID, dto.CreateTaskRequest{
		WorkspaceID: dto.ULID(workspaceID),
		Title:       "Setup CI/CD pipeline",
		Notes:       ptr("Use GitHub Actions"),
	})
	if err != nil {
		t.Fatalf("createTask (inbox): %v", err)
	}
	if inboxTask.Stage != dto.StageInbox {
		t.Fatalf("expected inbox stage, got %s", inboxTask.Stage)
	}
	if inboxTask.Title != "Setup CI/CD pipeline" {
		t.Fatalf("unexpected title: %s", inboxTask.Title)
	}

	// Create an active task (with project)
	projectID := dto.ULID("proj-1")
	activeTask, err := store.createTask(userID, dto.CreateTaskRequest{
		WorkspaceID: dto.ULID(workspaceID),
		ProjectID:   &projectID,
		Title:       "Build API endpoints",
	})
	if err != nil {
		t.Fatalf("createTask (active): %v", err)
	}
	if activeTask.Stage != dto.StageActive {
		t.Fatalf("expected active stage, got %s", activeTask.Stage)
	}

	// List tasks
	all := store.listTasks(userID, "", "", "")
	if len(all) != 2 {
		t.Fatalf("expected 2 tasks, got %d", len(all))
	}

	// Filter by stage
	inboxTasks := store.listTasks(userID, "", "INBOX", "")
	if len(inboxTasks) != 1 {
		t.Fatalf("expected 1 inbox task, got %d", len(inboxTasks))
	}

	// Get single task
	got, err := store.getTask(userID, string(activeTask.ID))
	if err != nil {
		t.Fatalf("getTask: %v", err)
	}
	if got.Title != "Build API endpoints" {
		t.Fatalf("unexpected title: %s", got.Title)
	}

	// Update task
	updated, err := store.updateTask(userID, string(activeTask.ID), dto.PatchTaskRequest{
		Title: ptr("Build REST API endpoints"),
	})
	if err != nil {
		t.Fatalf("updateTask: %v", err)
	}
	if updated.Title != "Build REST API endpoints" {
		t.Fatalf("unexpected title after update: %s", updated.Title)
	}
	if updated.Version != 2 {
		t.Fatalf("expected version 2, got %d", updated.Version)
	}

	// Soft delete
	if err := store.deleteTask(userID, string(inboxTask.ID)); err != nil {
		t.Fatalf("deleteTask: %v", err)
	}
	remaining := store.listTasks(userID, "", "", "")
	if len(remaining) != 1 {
		t.Fatalf("expected 1 remaining task after delete, got %d", len(remaining))
	}

	// Get deleted task returns not found
	_, err = store.getTask(userID, string(inboxTask.ID))
	if err == nil {
		t.Fatal("expected error for deleted task")
	}
}

func TestTaskVersionConflict(t *testing.T) {
	store, err := newAuthStore(filepath.Join(t.TempDir(), "auth.json"))
	if err != nil {
		t.Fatalf("newAuthStore: %v", err)
	}

	task, err := store.createTask("user-1", dto.CreateTaskRequest{
		WorkspaceID: "ws-1",
		Title:       "My task",
	})
	if err != nil {
		t.Fatalf("createTask: %v", err)
	}

	// Try update with wrong version
	wrongVersion := task.Version + 99
	_, err = store.updateTask("user-1", string(task.ID), dto.PatchTaskRequest{
		Title:           ptr("Updated"),
		ExpectedVersion: &wrongVersion,
	})
	if err == nil {
		t.Fatal("expected version conflict error")
	}
}

func ptr(s string) *string { return &s }
