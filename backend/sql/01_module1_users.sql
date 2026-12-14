-- =====================================================================
-- Module 1: User Management, Session Tracking & Notifications
-- Run this SQL once in Supabase Dashboard -> SQL Editor -> New Query
-- =====================================================================

-- 1. Valid Project Officer Staff IDs (used by Authority Admin during verification)
CREATE TABLE IF NOT EXISTS staff_ids (
    officer_id TEXT PRIMARY KEY,
    department TEXT NOT NULL DEFAULT 'Penang LRT Mutiara Line Project Team',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users table (all 4 RBAC roles: community, business, officer, admin)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL CHECK (role IN ('community', 'business', 'officer', 'admin')),
    account_status TEXT NOT NULL CHECK (account_status IN ('pending', 'approved', 'rejected', 'deactivated')),
    officer_id TEXT,
    premises_name TEXT,
    premises_area TEXT DEFAULT 'georgetown',
    status_reason TEXT,
    my_areas TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users (role, account_status);

-- 3. Server-side User Sessions (HttpOnly cookie tracking, idle timeout, logout revocation)
CREATE TABLE IF NOT EXISTS user_sessions (
    session_id TEXT PRIMARY KEY, -- SHA-256 hash of the raw session cookie token
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    csrf_token TEXT NOT NULL,
    user_agent TEXT NOT NULL DEFAULT '',
    ip_address TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions (user_id);

-- 4. Password Reset Tokens (30-minute single-use tokens)
CREATE TABLE IF NOT EXISTS password_resets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. In-App Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    link TEXT NOT NULL DEFAULT '#/',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id, created_at DESC);
