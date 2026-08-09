package main

import (
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/daronetster/todoapp/backend/internal/dto"
)

func TestPasswordHashingUsesBcrypt(t *testing.T) {
	const password = "correct horse battery staple"

	hash, err := hashPassword(password)
	if err != nil {
		t.Fatalf("hashPassword: %v", err)
	}

	// bcrypt hashes are salted and prefixed with the algorithm identifier, and
	// must never equal the plaintext or the legacy unsalted SHA-256 hex.
	if !strings.HasPrefix(hash, "$2") {
		t.Fatalf("expected a bcrypt hash, got %q", hash)
	}
	if hash == password {
		t.Fatal("password stored in plaintext")
	}
	if hash == hashSecret(password) {
		t.Fatal("password stored as unsalted SHA-256")
	}

	if !checkPassword(hash, password) {
		t.Fatal("checkPassword rejected the correct password")
	}
	if checkPassword(hash, "wrong password") {
		t.Fatal("checkPassword accepted a wrong password")
	}
	if checkPassword("not-a-bcrypt-hash", password) {
		t.Fatal("checkPassword accepted against a malformed hash")
	}
}

func TestRegisterStoresBcryptAndLoginVerifies(t *testing.T) {
	store, err := newAuthStore(filepath.Join(t.TempDir(), "auth.json"))
	if err != nil {
		t.Fatalf("newAuthStore: %v", err)
	}

	const password = "s3cret-passphrase"
	if _, _, err := store.register(dto.RegisterRequest{
		Email:       "user@example.com",
		DisplayName: "Test User",
		Password:    password,
	}, clientInfo{}); err != nil {
		t.Fatalf("register: %v", err)
	}

	if got := store.state.Users[0].PasswordHash; !strings.HasPrefix(got, "$2") {
		t.Fatalf("stored password hash is not bcrypt: %q", got)
	}

	if _, _, err := store.login(dto.LoginRequest{Email: "user@example.com", Password: password}, clientInfo{}); err != nil {
		t.Fatalf("login with correct password failed: %v", err)
	}

	if _, _, err := store.login(dto.LoginRequest{Email: "user@example.com", Password: "wrong"}, clientInfo{}); err == nil {
		t.Fatal("login accepted a wrong password")
	}
}

func TestRateLimiter(t *testing.T) {
	base := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	limiter := newRateLimiter(2, time.Minute)

	if !limiter.allow("1.2.3.4", base) {
		t.Fatal("attempt 1 should be allowed")
	}
	if !limiter.allow("1.2.3.4", base.Add(time.Second)) {
		t.Fatal("attempt 2 should be allowed")
	}
	if limiter.allow("1.2.3.4", base.Add(2*time.Second)) {
		t.Fatal("attempt 3 should be blocked within the window")
	}

	// A different key is tracked independently.
	if !limiter.allow("5.6.7.8", base.Add(2*time.Second)) {
		t.Fatal("a different IP should not be blocked")
	}

	// Once the window elapses, attempts are allowed again.
	if !limiter.allow("1.2.3.4", base.Add(time.Minute+time.Second)) {
		t.Fatal("attempt should be allowed after the window elapsed")
	}
}
