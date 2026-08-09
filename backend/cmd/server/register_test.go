package main

import (
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// register must not silently ignore createDefaultWorkspace: since the workspace
// layer is not implemented, the flag is rejected with 501 rather than accepted and
// dropped. Omitting it registers normally.
func TestRegisterRejectsCreateDefaultWorkspace(t *testing.T) {
	store, err := newAuthStore(filepath.Join(t.TempDir(), "auth.json"))
	if err != nil {
		t.Fatalf("newAuthStore: %v", err)
	}
	handler := newRouter(&app{store: store, loginLimiter: newRateLimiter(10, time.Minute)})

	post := func(body string) int {
		req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		return rec.Code
	}

	if code := post(`{"email":"a@b.com","displayName":"A","password":"password12","createDefaultWorkspace":true}`); code != http.StatusNotImplemented {
		t.Fatalf("createDefaultWorkspace=true: want 501, got %d", code)
	}
	if code := post(`{"email":"c@d.com","displayName":"C","password":"password12"}`); code != http.StatusCreated {
		t.Fatalf("without the flag: want 201, got %d", code)
	}
}
