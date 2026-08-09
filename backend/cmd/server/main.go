package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/daronetster/todoapp/backend/internal/dto"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"golang.org/x/crypto/bcrypt"
)

const (
	defaultAccessTokenTTL  = 15 * time.Minute
	defaultRefreshTokenTTL = 30 * 24 * time.Hour

	// Login rate limiting: max attempts per client IP within the window.
	loginRateLimitMax    = 10
	loginRateLimitWindow = time.Minute
)

type userRecord struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	DisplayName  string    `json:"displayName"`
	PasswordHash string    `json:"passwordHash"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
	Version      int64     `json:"version"`
}

type refreshRecord struct {
	ID            string     `json:"id"`
	UserID        string     `json:"userId"`
	TokenHash     string     `json:"tokenHash"`
	ExpiresAt     time.Time  `json:"expiresAt"`
	CreatedAt     time.Time  `json:"createdAt"`
	RevokedAt     *time.Time `json:"revokedAt,omitempty"`
	UserAgent     string     `json:"userAgent,omitempty"`
	IPAddress     string     `json:"ipAddress,omitempty"`
	AccessToken   string     `json:"accessToken"`
	AccessExpires time.Time  `json:"accessExpiresAt"`
}

type workflowStepRecord struct {
	ID           string `json:"id"`
	ActionType   string `json:"actionType"`
	Instructions string `json:"instructions"`
}

type workflowRecord struct {
	ID          string               `json:"id"`
	OwnerUserID string               `json:"ownerUserId"`
	Name        string               `json:"name"`
	TriggerType string               `json:"triggerType"`
	Steps       []workflowStepRecord `json:"steps"`
	CreatedAt   time.Time            `json:"createdAt"`
	UpdatedAt   time.Time            `json:"updatedAt"`
	Version     int64                `json:"version"`
}

type workflowRunRecord struct {
	ID          string    `json:"id"`
	WorkflowID  string    `json:"workflowId"`
	Status      string    `json:"status"`
	Output      string    `json:"output"`
	StartedAt   time.Time `json:"startedAt"`
	CompletedAt time.Time `json:"completedAt"`
}

type taskFieldValueRecord struct {
	FieldID   string    `json:"fieldId"`
	Kind      string    `json:"kind"`
	Text      *string   `json:"text,omitempty"`
	Number    *float64  `json:"number,omitempty"`
	Date      *string   `json:"date,omitempty"`
	Bool      *bool     `json:"bool,omitempty"`
	OptionID  *string   `json:"optionId,omitempty"`
	UpdatedAt time.Time `json:"updatedAt"`
	Version   int64     `json:"version"`
}

type taskRecord struct {
	ID               string                 `json:"id"`
	WorkspaceID      string                 `json:"workspaceId"`
	ProjectID        *string                `json:"projectId,omitempty"`
	StatusID         *string                `json:"statusId,omitempty"`
	Stage            string                 `json:"stage"`
	Title            string                 `json:"title"`
	Notes            *string                `json:"notes,omitempty"`
	CreatedBy        string                 `json:"createdBy"`
	AssignedTo       *string                `json:"assignedTo,omitempty"`
	CreatedAt        time.Time              `json:"createdAt"`
	UpdatedAt        time.Time              `json:"updatedAt"`
	Version          int64                  `json:"version"`
	InboxEnteredAt   *time.Time             `json:"inboxEnteredAt,omitempty"`
	SnoozedUntil     *time.Time             `json:"snoozedUntil,omitempty"`
	InboxDisposition string                 `json:"inboxDisposition"`
	RejectedAt       *time.Time             `json:"rejectedAt,omitempty"`
	DoneAt           *time.Time             `json:"doneAt,omitempty"`
	DeadlineDate     *string                `json:"deadlineDate,omitempty"`
	DeletedAt        *time.Time             `json:"deletedAt,omitempty"`
	DeletedBy        *string                `json:"deletedBy,omitempty"`
	SourceType       *string                `json:"sourceType,omitempty"`
	ExternalID       *string                `json:"externalId,omitempty"`
	SourceMeta       any                    `json:"sourceMeta,omitempty"`
	FieldValues      []taskFieldValueRecord `json:"fieldValues,omitempty"`
}

type authState struct {
	Users         []userRecord        `json:"users"`
	RefreshTokens []refreshRecord     `json:"refreshTokens"`
	Workflows     []workflowRecord    `json:"workflows"`
	WorkflowRuns  []workflowRunRecord `json:"workflowRuns"`
	Tasks         []taskRecord        `json:"tasks"`
}

type authStore struct {
	mu    sync.Mutex
	path  string
	state authState
}

type app struct {
	store        *authStore
	loginLimiter *rateLimiter
}

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(logger)

	store, err := newAuthStore(filepath.Join("data", "auth.json"))
	if err != nil {
		slog.Error("Failed to initialize auth store", "error", err)
		os.Exit(1)
	}

	r := newRouter(&app{
		store:        store,
		loginLimiter: newRateLimiter(loginRateLimitMax, loginRateLimitWindow),
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	slog.Info("Server starting", "port", port)
	if err := http.ListenAndServe(":"+port, r); err != nil {
		slog.Error("Server failed to start", "error", err)
		os.Exit(1)
	}
}

func newRouter(app *app) http.Handler {
	r := chi.NewRouter()

	// Global middleware
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(30 * time.Second))
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{"http://localhost:5173"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	// Health check
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]bool{"ok": true})
	})

	// API v1 routes
	r.Route("/api/v1", func(r chi.Router) {
		// Public routes
		r.Group(func(r chi.Router) {
			r.Post("/auth/register", app.handleRegister)
			r.Post("/auth/login", app.handleLogin)
			r.Post("/auth/google", notImplemented)
			r.Post("/auth/refresh", app.handleRefresh)
		})

		// Protected routes
		r.Group(func(r chi.Router) {
			r.Use(app.requireAuth)
			r.Get("/me", app.handleMe)
			r.Get("/workflows", app.handleListWorkflows)
			r.Post("/workflows", app.handleCreateWorkflow)
			r.Route("/workflows/{workflowId}", func(r chi.Router) {
				r.Patch("/", app.handleUpdateWorkflow)
				r.Post("/run", app.handleRunWorkflow)
			})
			r.Patch("/me", notImplemented)
			r.Get("/me/settings", notImplemented)
			r.Patch("/me/settings", notImplemented)

			// Workspaces
			r.Get("/workspaces", notImplemented)
			r.Post("/workspaces", notImplemented)
			r.Route("/workspaces/{workspaceId}", func(r chi.Router) {
				r.Get("/", notImplemented)
				r.Patch("/", notImplemented)
				r.Get("/members", notImplemented)
				r.Get("/projects", notImplemented)
				r.Post("/projects", notImplemented)
				r.Get("/inbox-rules", notImplemented)
				r.Post("/inbox-rules", notImplemented)
			})

			// Projects
			r.Route("/projects/{projectId}", func(r chi.Router) {
				r.Get("/", notImplemented)
				r.Patch("/", notImplemented)
				r.Get("/statuses", notImplemented)
				r.Post("/statuses", notImplemented)
				r.Get("/fields", notImplemented)
				r.Post("/fields", notImplemented)
			})

			// Tasks
			r.Get("/tasks", app.handleListTasks)
			r.Post("/tasks", app.handleCreateTask)
			r.Route("/tasks/{taskId}", func(r chi.Router) {
				r.Get("/", app.handleGetTask)
				r.Patch("/", app.handlePatchTask)
				r.Delete("/", app.handleDeleteTask)
				r.Get("/fields", app.handleGetTaskFields)
				r.Put("/fields", app.handlePutTaskFields)
			})

			// Inbox
			r.Get("/inbox", notImplemented)
			r.Post("/inbox/{taskId}/accept", notImplemented)
			r.Post("/inbox/{taskId}/snooze", notImplemented)
			r.Post("/inbox/{taskId}/reject", notImplemented)

			// Views
			r.Get("/views", notImplemented)
			r.Post("/views", notImplemented)
			r.Route("/views/{viewId}", func(r chi.Router) {
				r.Get("/", notImplemented)
				r.Patch("/", notImplemented)
				r.Delete("/", notImplemented)
				r.Get("/rank", notImplemented)
				r.Put("/rank", notImplemented)
			})

			// Sync
			r.Post("/sync/pull", notImplemented)
			r.Post("/sync/push", notImplemented)
		})
	})

	return r
}

type contextKey string

const userContextKey contextKey = "user"

func (a *app) requireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		token := strings.TrimSpace(strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer "))
		if token == "" {
			writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing bearer token")
			return
		}

		user, err := a.store.userByAccessToken(token)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Invalid or expired access token")
			return
		}

		ctx := context.WithValue(r.Context(), userContextKey, user)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (a *app) handleRegister(w http.ResponseWriter, r *http.Request) {
	var req dto.RegisterRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	if err := validateRegister(req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	user, tokens, err := a.store.register(req, clientMetadata(r))
	if err != nil {
		status := http.StatusInternalServerError
		code := "INTERNAL_ERROR"
		if errors.Is(err, errConflict) {
			status = http.StatusConflict
			code = "CONFLICT"
		}
		writeError(w, status, code, err.Error())
		return
	}

	writeJSON(w, http.StatusCreated, dto.AuthResponse{User: user, Tokens: tokens})
}

func (a *app) handleLogin(w http.ResponseWriter, r *http.Request) {
	if !a.loginLimiter.allow(clientIP(r), time.Now().UTC()) {
		w.Header().Set("Retry-After", strconv.Itoa(int(loginRateLimitWindow.Seconds())))
		writeError(w, http.StatusTooManyRequests, "RATE_LIMITED", "Too many login attempts, please try again later")
		return
	}

	var req dto.LoginRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	if strings.TrimSpace(req.Email) == "" || strings.TrimSpace(req.Password) == "" {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Email and password are required")
		return
	}

	user, tokens, err := a.store.login(req, clientMetadata(r))
	if err != nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Invalid email or password")
		return
	}

	writeJSON(w, http.StatusOK, dto.AuthResponse{User: user, Tokens: tokens})
}

func (a *app) handleRefresh(w http.ResponseWriter, r *http.Request) {
	var req dto.RefreshRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	tokens, err := a.store.refresh(strings.TrimSpace(req.RefreshToken), clientMetadata(r))
	if err != nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Invalid or expired refresh token")
		return
	}

	writeJSON(w, http.StatusOK, dto.RefreshResponse{AccessToken: tokens.AccessToken, RefreshToken: tokens.RefreshToken})
}

func (a *app) handleMe(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	writeJSON(w, http.StatusOK, toUserDTO(*user))
}

func (a *app) handleListWorkflows(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	writeJSON(w, http.StatusOK, dto.ListWorkflowsResponse{Items: a.store.listWorkflows(user.ID)})
}

func (a *app) handleCreateWorkflow(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	var req dto.CreateWorkflowRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}
	if err := validateWorkflowInput(strings.TrimSpace(req.Name), req.TriggerType, req.Steps); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	workflow, err := a.store.createWorkflow(user.ID, req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	writeJSON(w, http.StatusCreated, workflow)
}

func (a *app) handleUpdateWorkflow(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	var req dto.UpdateWorkflowRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	workflowID := chi.URLParam(r, "workflowId")
	workflow, err := a.store.updateWorkflow(user.ID, workflowID, req)
	if err != nil {
		switch {
		case errors.Is(err, os.ErrNotExist):
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Workflow not found")
		case errors.Is(err, errConflict):
			writeError(w, http.StatusConflict, "CONFLICT", "Workflow version mismatch")
		default:
			writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		}
		return
	}

	writeJSON(w, http.StatusOK, workflow)
}

func (a *app) handleRunWorkflow(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	workflowID := chi.URLParam(r, "workflowId")
	run, err := a.store.runWorkflow(user.ID, workflowID)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Workflow not found")
			return
		}
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	writeJSON(w, http.StatusOK, dto.RunWorkflowResponse{Run: run})
}

// ---------- Task handlers ----------

func (a *app) handleCreateTask(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	var req dto.CreateTaskRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}
	if strings.TrimSpace(req.Title) == "" {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Title is required")
		return
	}

	task, err := a.store.createTask(user.ID, req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	writeJSON(w, http.StatusCreated, dto.CreateTaskResponse{Task: task})
}

func (a *app) handleListTasks(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	workspaceID := r.URL.Query().Get("workspaceId")
	stage := r.URL.Query().Get("stage")
	projectID := r.URL.Query().Get("projectId")

	items := a.store.listTasks(user.ID, workspaceID, stage, projectID)
	writeJSON(w, http.StatusOK, dto.ListTasksResponse{Items: items})
}

func (a *app) handleGetTask(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	taskID := chi.URLParam(r, "taskId")
	task, err := a.store.getTask(user.ID, taskID)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Task not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	writeJSON(w, http.StatusOK, task)
}

func (a *app) handlePatchTask(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	var req dto.PatchTaskRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	taskID := chi.URLParam(r, "taskId")
	task, err := a.store.updateTask(user.ID, taskID, req)
	if err != nil {
		switch {
		case errors.Is(err, os.ErrNotExist):
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Task not found")
		case errors.Is(err, errConflict):
			writeError(w, http.StatusConflict, "CONFLICT", "Task version mismatch")
		default:
			writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		}
		return
	}

	writeJSON(w, http.StatusOK, task)
}

func (a *app) handleDeleteTask(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	taskID := chi.URLParam(r, "taskId")
	if err := a.store.deleteTask(user.ID, taskID); err != nil {
		if errors.Is(err, os.ErrNotExist) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Task not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (a *app) handleGetTaskFields(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	taskID := chi.URLParam(r, "taskId")
	_, err := a.store.getTask(user.ID, taskID)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Task not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	items := a.store.getTaskFields(taskID)
	writeJSON(w, http.StatusOK, dto.ListTaskFieldsResponse{Items: items})
}

func (a *app) handlePutTaskFields(w http.ResponseWriter, r *http.Request) {
	user, ok := r.Context().Value(userContextKey).(*userRecord)
	if !ok || user == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Missing user context")
		return
	}

	var req dto.PutTaskFieldsRequest
	if err := decodeJSON(r.Body, &req); err != nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	taskID := chi.URLParam(r, "taskId")
	_, err := a.store.getTask(user.ID, taskID)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Task not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	items := a.store.setTaskFields(taskID, req.Items)
	writeJSON(w, http.StatusOK, dto.ListTaskFieldsResponse{Items: items})
}

var errConflict = errors.New("email already exists")

func newAuthStore(path string) (*authStore, error) {
	store := &authStore{path: path}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, err
	}

	data, err := os.ReadFile(path)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return store, nil
		}
		return nil, err
	}

	if len(data) == 0 {
		return store, nil
	}

	if err := json.Unmarshal(data, &store.state); err != nil {
		return nil, err
	}

	return store, nil
}

func (s *authStore) register(req dto.RegisterRequest, meta clientInfo) (dto.UserDTO, dto.TokensDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	email := normalizeEmail(req.Email)
	for _, user := range s.state.Users {
		if user.Email == email {
			return dto.UserDTO{}, dto.TokensDTO{}, errConflict
		}
	}

	passwordHash, err := hashPassword(req.Password)
	if err != nil {
		return dto.UserDTO{}, dto.TokensDTO{}, err
	}

	now := time.Now().UTC()
	user := userRecord{
		ID:           newID(),
		Email:        email,
		DisplayName:  strings.TrimSpace(req.DisplayName),
		PasswordHash: passwordHash,
		CreatedAt:    now,
		UpdatedAt:    now,
		Version:      0,
	}
	s.state.Users = append(s.state.Users, user)
	tokens, err := s.issueTokensLocked(&user, meta)
	if err != nil {
		return dto.UserDTO{}, dto.TokensDTO{}, err
	}
	if err := s.persistLocked(); err != nil {
		return dto.UserDTO{}, dto.TokensDTO{}, err
	}
	return toUserDTO(user), tokens, nil
}

func (s *authStore) login(req dto.LoginRequest, meta clientInfo) (dto.UserDTO, dto.TokensDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	email := normalizeEmail(req.Email)
	matched := false
	for _, user := range s.state.Users {
		if user.Email != email {
			continue
		}
		matched = true
		if !checkPassword(user.PasswordHash, req.Password) {
			break
		}
		tokens, err := s.issueTokensLocked(&user, meta)
		if err != nil {
			return dto.UserDTO{}, dto.TokensDTO{}, err
		}
		if err := s.persistLocked(); err != nil {
			return dto.UserDTO{}, dto.TokensDTO{}, err
		}
		return toUserDTO(user), tokens, nil
	}

	// When no account matches the email, still run one bcrypt comparison against a
	// fixed dummy hash so the response time does not reveal whether the email is
	// registered (timing-based account enumeration). A matched-but-wrong-password
	// path already spent one bcrypt compare above.
	if !matched {
		checkPassword(dummyPasswordHash, req.Password)
	}
	return dto.UserDTO{}, dto.TokensDTO{}, errors.New("invalid credentials")
}

func (s *authStore) refresh(refreshToken string, meta clientInfo) (dto.TokensDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	for i, token := range s.state.RefreshTokens {
		if token.TokenHash != hashSecret(refreshToken) {
			continue
		}
		if token.RevokedAt != nil || time.Now().UTC().After(token.ExpiresAt) {
			return dto.TokensDTO{}, errors.New("expired token")
		}
		user := s.findUserLocked(token.UserID)
		if user == nil {
			return dto.TokensDTO{}, errors.New("user not found")
		}
		now := time.Now().UTC()
		s.state.RefreshTokens[i].RevokedAt = &now
		newTokens, err := s.issueTokensLocked(user, meta)
		if err != nil {
			return dto.TokensDTO{}, err
		}
		if err := s.persistLocked(); err != nil {
			return dto.TokensDTO{}, err
		}
		return newTokens, nil
	}
	return dto.TokensDTO{}, errors.New("refresh token not found")
}

func (s *authStore) userByAccessToken(accessToken string) (*userRecord, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	now := time.Now().UTC()
	for _, token := range s.state.RefreshTokens {
		if token.AccessToken != accessToken || token.RevokedAt != nil || now.After(token.AccessExpires) {
			continue
		}
		user := s.findUserLocked(token.UserID)
		if user == nil {
			return nil, errors.New("user not found")
		}
		copy := *user
		return &copy, nil
	}
	return nil, errors.New("access token not found")
}

func (s *authStore) findUserLocked(userID string) *userRecord {
	for i := range s.state.Users {
		if s.state.Users[i].ID == userID {
			return &s.state.Users[i]
		}
	}
	return nil
}

func (s *authStore) issueTokensLocked(user *userRecord, meta clientInfo) (dto.TokensDTO, error) {
	now := time.Now().UTC()
	accessToken, err := newToken("at")
	if err != nil {
		return dto.TokensDTO{}, err
	}
	refreshToken, err := newToken("rt")
	if err != nil {
		return dto.TokensDTO{}, err
	}
	s.state.RefreshTokens = append(s.state.RefreshTokens, refreshRecord{
		ID:            newID(),
		UserID:        user.ID,
		TokenHash:     hashSecret(refreshToken),
		ExpiresAt:     now.Add(defaultRefreshTokenTTL),
		CreatedAt:     now,
		UserAgent:     meta.UserAgent,
		IPAddress:     meta.IPAddress,
		AccessToken:   accessToken,
		AccessExpires: now.Add(defaultAccessTokenTTL),
	})
	return dto.TokensDTO{AccessToken: accessToken, RefreshToken: refreshToken}, nil
}

func (s *authStore) listWorkflows(userID string) []dto.WorkflowDTO {
	s.mu.Lock()
	defer s.mu.Unlock()

	items := make([]dto.WorkflowDTO, 0)
	for _, workflow := range s.state.Workflows {
		if workflow.OwnerUserID != userID {
			continue
		}
		items = append(items, s.toWorkflowDTOLocked(workflow))
	}
	return items
}

func (s *authStore) createWorkflow(userID string, req dto.CreateWorkflowRequest) (dto.WorkflowDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	now := time.Now().UTC()
	workflow := workflowRecord{
		ID:          newID(),
		OwnerUserID: userID,
		Name:        strings.TrimSpace(req.Name),
		TriggerType: string(req.TriggerType),
		Steps:       toWorkflowSteps(req.Steps),
		CreatedAt:   now,
		UpdatedAt:   now,
		Version:     1,
	}
	s.state.Workflows = append(s.state.Workflows, workflow)
	if err := s.persistLocked(); err != nil {
		return dto.WorkflowDTO{}, err
	}
	return s.toWorkflowDTOLocked(workflow), nil
}

func (s *authStore) updateWorkflow(userID, workflowID string, req dto.UpdateWorkflowRequest) (dto.WorkflowDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	for i := range s.state.Workflows {
		workflow := &s.state.Workflows[i]
		if workflow.ID != workflowID || workflow.OwnerUserID != userID {
			continue
		}
		if req.ExpectedVersion != nil && workflow.Version != *req.ExpectedVersion {
			return dto.WorkflowDTO{}, errConflict
		}

		name := workflow.Name
		if req.Name != nil {
			name = strings.TrimSpace(*req.Name)
		}
		triggerType := dto.WorkflowTriggerType(workflow.TriggerType)
		if req.TriggerType != nil {
			triggerType = *req.TriggerType
		}
		steps := workflow.Steps
		if req.Steps != nil {
			steps = toWorkflowSteps(req.Steps)
		}
		if err := validateWorkflowInput(name, triggerType, workflowStepsToCreateSteps(steps)); err != nil {
			return dto.WorkflowDTO{}, err
		}

		workflow.Name = name
		workflow.TriggerType = string(triggerType)
		workflow.Steps = steps
		workflow.UpdatedAt = time.Now().UTC()
		workflow.Version++
		if err := s.persistLocked(); err != nil {
			return dto.WorkflowDTO{}, err
		}
		return s.toWorkflowDTOLocked(*workflow), nil
	}

	return dto.WorkflowDTO{}, os.ErrNotExist
}

func (s *authStore) runWorkflow(userID, workflowID string) (dto.WorkflowRunDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	for _, workflow := range s.state.Workflows {
		if workflow.ID != workflowID || workflow.OwnerUserID != userID {
			continue
		}
		if len(workflow.Steps) == 0 {
			return dto.WorkflowRunDTO{}, errors.New("workflow needs one action step")
		}
		now := time.Now().UTC()
		run := workflowRunRecord{
			ID:          newID(),
			WorkflowID:  workflow.ID,
			Status:      "completed",
			Output:      buildWorkflowOutput(workflow),
			StartedAt:   now,
			CompletedAt: now,
		}
		s.state.WorkflowRuns = append(s.state.WorkflowRuns, run)
		if err := s.persistLocked(); err != nil {
			return dto.WorkflowRunDTO{}, err
		}
		return toWorkflowRunDTO(run), nil
	}

	return dto.WorkflowRunDTO{}, os.ErrNotExist
}

// ---------- Task store ----------

func (s *authStore) createTask(userID string, req dto.CreateTaskRequest) (dto.TaskDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	now := time.Now().UTC()
	stage := "INBOX"
	if req.ProjectID != nil {
		stage = "ACTIVE"
	}

	task := taskRecord{
		ID:               newID(),
		WorkspaceID:      string(req.WorkspaceID),
		ProjectID:        ptrFromULID(req.ProjectID),
		StatusID:         ptrFromULID(req.StatusID),
		Stage:            stage,
		Title:            strings.TrimSpace(req.Title),
		Notes:            req.Notes,
		CreatedBy:        userID,
		AssignedTo:       ptrFromULID(req.AssignedTo),
		CreatedAt:        now,
		UpdatedAt:        now,
		Version:          1,
		InboxDisposition: "NONE",
		DeadlineDate:     req.DeadlineDate,
	}
	if stage == "INBOX" {
		task.InboxEnteredAt = &now
	}
	if req.DeadlineDate != nil {
		d := *req.DeadlineDate
		task.DeadlineDate = &d
	}

	s.state.Tasks = append(s.state.Tasks, task)
	if err := s.persistLocked(); err != nil {
		return dto.TaskDTO{}, err
	}

	fieldValues := make([]dto.FieldValueDTO, 0, len(req.FieldValues))
	for _, fv := range req.FieldValues {
		fvDTO := toFieldValueDTO(fv, now)
		fvDTO.FieldID = fv.FieldID
		fieldValues = append(fieldValues, fvDTO)
		task.FieldValues = append(task.FieldValues, toFieldValueRecord(fv, now))
	}

	return toTaskDTO(task), nil
}

func (s *authStore) listTasks(userID, workspaceID, stage, projectID string) []dto.TaskDTO {
	s.mu.Lock()
	defer s.mu.Unlock()

	items := make([]dto.TaskDTO, 0)
	for _, task := range s.state.Tasks {
		if task.DeletedAt != nil {
			continue
		}
		if workspaceID != "" && task.WorkspaceID != workspaceID {
			continue
		}
		if stage != "" && task.Stage != stage {
			continue
		}
		if projectID != "" {
			if task.ProjectID == nil || *task.ProjectID != projectID {
				continue
			}
		}
		items = append(items, toTaskDTO(task))
	}
	return items
}

func (s *authStore) getTask(userID, taskID string) (dto.TaskDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	for _, task := range s.state.Tasks {
		if task.ID == taskID && task.DeletedAt == nil {
			return toTaskDTO(task), nil
		}
	}
	return dto.TaskDTO{}, os.ErrNotExist
}

func (s *authStore) updateTask(userID, taskID string, req dto.PatchTaskRequest) (dto.TaskDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	for i := range s.state.Tasks {
		task := &s.state.Tasks[i]
		if task.ID != taskID || task.DeletedAt != nil {
			continue
		}
		if req.ExpectedVersion != nil && task.Version != *req.ExpectedVersion {
			return dto.TaskDTO{}, errConflict
		}

		if req.Title != nil {
			task.Title = strings.TrimSpace(*req.Title)
		}
		if req.Notes != nil {
			task.Notes = req.Notes
		}
		if req.DeadlineDate != nil {
			task.DeadlineDate = req.DeadlineDate
		}
		if req.StatusID != nil {
			sid := string(*req.StatusID)
			task.StatusID = &sid
		}
		if req.AssignedTo != nil {
			uid := string(*req.AssignedTo)
			task.AssignedTo = &uid
		}
		task.UpdatedAt = time.Now().UTC()
		task.Version++

		if err := s.persistLocked(); err != nil {
			return dto.TaskDTO{}, err
		}
		return toTaskDTO(*task), nil
	}

	return dto.TaskDTO{}, os.ErrNotExist
}

func (s *authStore) deleteTask(userID, taskID string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	now := time.Now().UTC()
	for i := range s.state.Tasks {
		task := &s.state.Tasks[i]
		if task.ID == taskID && task.DeletedAt == nil {
			task.DeletedAt = &now
			task.DeletedBy = &userID
			task.UpdatedAt = now
			task.Version++
			return s.persistLocked()
		}
	}
	return os.ErrNotExist
}

func (s *authStore) getTaskFields(taskID string) []dto.FieldValueDTO {
	s.mu.Lock()
	defer s.mu.Unlock()

	for _, task := range s.state.Tasks {
		if task.ID == taskID && task.DeletedAt == nil {
			return toFieldValueDTOs(task.FieldValues)
		}
	}
	return nil
}

func (s *authStore) setTaskFields(taskID string, fields []dto.FieldValueDTO) []dto.FieldValueDTO {
	s.mu.Lock()
	defer s.mu.Unlock()

	now := time.Now().UTC()
	for i := range s.state.Tasks {
		task := &s.state.Tasks[i]
		if task.ID != taskID || task.DeletedAt != nil {
			continue
		}

		records := make([]taskFieldValueRecord, 0, len(fields))
		result := make([]dto.FieldValueDTO, 0, len(fields))
		for _, fv := range fields {
			rec := toFieldValueRecord(fv, now)
			records = append(records, rec)
			result = append(result, toFieldValueDTOFromRec(rec))
		}
		task.FieldValues = records
		task.UpdatedAt = now
		task.Version++
		s.persistLocked()
		return result
	}
	return nil
}

func (s *authStore) toWorkflowDTOLocked(workflow workflowRecord) dto.WorkflowDTO {
	result := dto.WorkflowDTO{
		ID:          dto.ULID(workflow.ID),
		OwnerUserID: dto.ULID(workflow.OwnerUserID),
		Name:        workflow.Name,
		TriggerType: dto.WorkflowTriggerType(workflow.TriggerType),
		Steps:       make([]dto.WorkflowStepDTO, 0, len(workflow.Steps)),
		CreatedAt:   workflow.CreatedAt,
		UpdatedAt:   workflow.UpdatedAt,
		Version:     workflow.Version,
	}
	for _, step := range workflow.Steps {
		result.Steps = append(result.Steps, dto.WorkflowStepDTO{
			ID:           dto.ULID(step.ID),
			ActionType:   dto.WorkflowActionType(step.ActionType),
			Instructions: step.Instructions,
		})
	}
	for i := len(s.state.WorkflowRuns) - 1; i >= 0; i-- {
		if s.state.WorkflowRuns[i].WorkflowID == workflow.ID {
			lastRun := toWorkflowRunDTO(s.state.WorkflowRuns[i])
			result.LastRun = &lastRun
			break
		}
	}
	return result
}

func (s *authStore) persistLocked() error {
	encoded, err := json.MarshalIndent(s.state, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.path, encoded, 0o644)
}

type clientInfo struct {
	UserAgent string
	IPAddress string
}

func clientMetadata(r *http.Request) clientInfo {
	return clientInfo{UserAgent: r.UserAgent(), IPAddress: r.RemoteAddr}
}

// clientIP returns the request's client IP without the port, used as the rate
// limiter key.
//
// SECURITY: RemoteAddr is set by chi's RealIP middleware, which trusts
// X-Forwarded-For / X-Real-IP / Forwarded headers unconditionally. When the
// backend is reachable directly (the MVP dev setup, and any deployment not behind
// a header-sanitizing reverse proxy), a client can spoof those headers to get a
// fresh limiter bucket per request and bypass the login throttle. This is only
// safe behind a trusted proxy that strips/sets the forwarded headers — see
// docs/arch.md §5.1. A trusted-proxy allowlist is tracked as follow-up.
func clientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// rateLimiter is a simple in-memory sliding-window limiter keyed by an arbitrary
// string (e.g. client IP). It is safe for concurrent use.
type rateLimiter struct {
	mu        sync.Mutex
	attempts  map[string][]time.Time
	max       int
	window    time.Duration
	nextSweep time.Time
}

func newRateLimiter(max int, window time.Duration) *rateLimiter {
	return &rateLimiter{
		attempts: make(map[string][]time.Time),
		max:      max,
		window:   window,
	}
}

// allow records an attempt for key at time now and reports whether it is within
// the configured limit. Attempts older than the window are discarded.
func (l *rateLimiter) allow(key string, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()

	l.sweepLocked(now)

	cutoff := now.Add(-l.window)
	kept := l.attempts[key][:0]
	for _, t := range l.attempts[key] {
		if t.After(cutoff) {
			kept = append(kept, t)
		}
	}

	if len(kept) >= l.max {
		l.attempts[key] = kept
		return false
	}
	l.attempts[key] = append(kept, now)
	return true
}

// sweepLocked drops keys whose attempts have all aged out of the window, so idle
// keys (including spoofed ones) cannot accumulate unbounded. It runs at most once
// per window to keep the amortized cost negligible. Caller must hold l.mu.
func (l *rateLimiter) sweepLocked(now time.Time) {
	if now.Before(l.nextSweep) {
		return
	}
	l.nextSweep = now.Add(l.window)
	cutoff := now.Add(-l.window)
	for key, times := range l.attempts {
		fresh := false
		for _, t := range times {
			if t.After(cutoff) {
				fresh = true
				break
			}
		}
		if !fresh {
			delete(l.attempts, key)
		}
	}
}

func validateRegister(req dto.RegisterRequest) error {
	if strings.TrimSpace(req.Email) == "" || strings.TrimSpace(req.DisplayName) == "" || strings.TrimSpace(req.Password) == "" {
		return errors.New("email, display name, and password are required")
	}
	if len(req.Password) < 8 {
		return errors.New("password must be at least 8 characters")
	}
	// bcrypt only considers the first 72 bytes and errors past that; reject long
	// passwords here as a 400 instead of surfacing a 500 from the hasher.
	if len(req.Password) > 72 {
		return errors.New("password must be at most 72 bytes")
	}
	return nil
}

func validateWorkflowInput(name string, triggerType dto.WorkflowTriggerType, steps []dto.CreateWorkflowStep) error {
	if name == "" {
		return errors.New("workflow name is required")
	}
	if triggerType == "" {
		return errors.New("trigger is required")
	}
	if len(steps) != 1 {
		return errors.New("workflow must contain exactly one action step in this MVP")
	}
	step := steps[0]
	if step.ActionType == "" {
		return errors.New("action step is required")
	}
	if strings.TrimSpace(step.Instructions) == "" {
		return errors.New("action instructions are required")
	}
	return nil
}

func decodeJSON(body io.ReadCloser, out any) error {
	defer body.Close()
	decoder := json.NewDecoder(body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(out); err != nil {
		return err
	}
	return nil
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]any{"error": map[string]string{"code": code, "message": message}})
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

// hashSecret is used to hash high-entropy, single-use secrets (refresh/access
// tokens) for storage. SHA-256 is appropriate here because the input is a random
// 24-byte token, not a low-entropy user password. User passwords use bcrypt
// (hashPassword / checkPassword) instead.
func hashSecret(value string) string {
	sum := sha256.Sum256([]byte(value))
	return fmt.Sprintf("%x", sum[:])
}

// hashPassword hashes a user password with bcrypt (salted, adaptive cost).
func hashPassword(password string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(hash), nil
}

// checkPassword reports whether password matches the stored bcrypt hash. A
// malformed or non-bcrypt hash (e.g. a legacy SHA-256 hex) simply yields false.
func checkPassword(hash, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

// dummyPasswordHash is a valid bcrypt hash of an unguessable value, used to
// equalize login timing when the email does not exist (see authStore.login).
var dummyPasswordHash = func() string {
	h, err := bcrypt.GenerateFromPassword([]byte("timing-equalization-dummy-value"), bcrypt.DefaultCost)
	if err != nil {
		panic(err)
	}
	return string(h)
}()

func newToken(prefix string) (string, error) {
	bytes := make([]byte, 24)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return fmt.Sprintf("%s_%x", prefix, bytes), nil
}

func newID() string {
	bytes := make([]byte, 10)
	if _, err := rand.Read(bytes); err != nil {
		return fmt.Sprintf("id_%d", time.Now().UnixNano())
	}
	return fmt.Sprintf("id_%x", bytes)
}

func toUserDTO(user userRecord) dto.UserDTO {
	return dto.UserDTO{
		ID:          dto.ULID(user.ID),
		Email:       user.Email,
		DisplayName: user.DisplayName,
		CreatedAt:   user.CreatedAt,
		UpdatedAt:   user.UpdatedAt,
		Version:     user.Version,
	}
}

func toWorkflowSteps(steps []dto.CreateWorkflowStep) []workflowStepRecord {
	items := make([]workflowStepRecord, 0, len(steps))
	for _, step := range steps {
		items = append(items, workflowStepRecord{
			ID:           newID(),
			ActionType:   string(step.ActionType),
			Instructions: strings.TrimSpace(step.Instructions),
		})
	}
	return items
}

func workflowStepsToCreateSteps(steps []workflowStepRecord) []dto.CreateWorkflowStep {
	items := make([]dto.CreateWorkflowStep, 0, len(steps))
	for _, step := range steps {
		items = append(items, dto.CreateWorkflowStep{
			ActionType:   dto.WorkflowActionType(step.ActionType),
			Instructions: step.Instructions,
		})
	}
	return items
}

func buildWorkflowOutput(workflow workflowRecord) string {
	step := workflow.Steps[0]
	actionLabel := strings.ReplaceAll(step.ActionType, "_", " ")
	triggerLabel := strings.ReplaceAll(workflow.TriggerType, "_", " ")
	return fmt.Sprintf("Workflow '%s' ran on %s and completed the %s action. Output: %s", workflow.Name, triggerLabel, actionLabel, step.Instructions)
}

func toWorkflowRunDTO(run workflowRunRecord) dto.WorkflowRunDTO {
	return dto.WorkflowRunDTO{
		ID:          dto.ULID(run.ID),
		WorkflowID:  dto.ULID(run.WorkflowID),
		Status:      run.Status,
		Output:      run.Output,
		StartedAt:   run.StartedAt,
		CompletedAt: run.CompletedAt,
	}
}

// ---------- Task helpers ----------

func toTaskDTO(task taskRecord) dto.TaskDTO {
	return dto.TaskDTO{
		ID:               dto.ULID(task.ID),
		WorkspaceID:      dto.ULID(task.WorkspaceID),
		ProjectID:        ulidPtr(task.ProjectID),
		StatusID:         ulidPtr(task.StatusID),
		Stage:            dto.Stage(task.Stage),
		Title:            task.Title,
		Notes:            task.Notes,
		CreatedBy:        dto.ULID(task.CreatedBy),
		AssignedTo:       ulidPtr(task.AssignedTo),
		CreatedAt:        task.CreatedAt,
		UpdatedAt:        task.UpdatedAt,
		Version:          task.Version,
		InboxEnteredAt:   task.InboxEnteredAt,
		SnoozedUntil:     task.SnoozedUntil,
		InboxDisposition: dto.InboxDisposition(task.InboxDisposition),
		RejectedAt:       task.RejectedAt,
		DoneAt:           task.DoneAt,
		DeadlineDate:     task.DeadlineDate,
		DeletedAt:        task.DeletedAt,
		DeletedBy:        ulidPtr(task.DeletedBy),
		SourceType:       task.SourceType,
		ExternalID:       task.ExternalID,
		SourceMeta:       task.SourceMeta,
	}
}

func toFieldValueDTO(fv dto.FieldValueDTO, now time.Time) dto.FieldValueDTO {
	fv.UpdatedAt = now
	fv.Version = 1
	return fv
}

func toFieldValueRecord(fv dto.FieldValueDTO, now time.Time) taskFieldValueRecord {
	var optID *string
	if fv.OptionID != nil {
		s := string(*fv.OptionID)
		optID = &s
	}
	rec := taskFieldValueRecord{
		FieldID:   string(fv.FieldID),
		Kind:      string(fv.Kind),
		Text:      fv.Text,
		Number:    fv.Number,
		Date:      fv.Date,
		Bool:      fv.Bool,
		OptionID:  optID,
		UpdatedAt: now,
		Version:   1,
	}
	return rec
}

func toFieldValueDTOs(records []taskFieldValueRecord) []dto.FieldValueDTO {
	items := make([]dto.FieldValueDTO, 0, len(records))
	for _, rec := range records {
		items = append(items, toFieldValueDTOFromRec(rec))
	}
	return items
}

func toFieldValueDTOFromRec(rec taskFieldValueRecord) dto.FieldValueDTO {
	return dto.FieldValueDTO{
		FieldID:   dto.ULID(rec.FieldID),
		Kind:      dto.FieldValueKind(rec.Kind),
		Text:      rec.Text,
		Number:    rec.Number,
		Date:      rec.Date,
		Bool:      rec.Bool,
		OptionID:  ulidPtr(rec.OptionID),
		UpdatedAt: rec.UpdatedAt,
		Version:   rec.Version,
	}
}

func ptrFromULID(ulid *dto.ULID) *string {
	if ulid == nil {
		return nil
	}
	s := string(*ulid)
	return &s
}

func ulidPtr(s *string) *dto.ULID {
	if s == nil || *s == "" {
		return nil
	}
	u := dto.ULID(*s)
	return &u
}

func notImplemented(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusNotImplemented)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"error": map[string]string{
			"code":    "NOT_IMPLEMENTED",
			"message": "This endpoint is not yet implemented",
		},
	})
}
