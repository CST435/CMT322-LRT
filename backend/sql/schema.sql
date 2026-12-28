-- =====================================================================
-- FuturePenang Database Schema (Supabase PostgreSQL)
-- Strictly follows Figure 6: Combined Class Diagram (CMT322 Group 3)
-- Paste into Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ENUMERATIONS (9 enums matching the Class Diagram verbatim)
-- ---------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM (
        'COMMUNITY_USER',
        'BUSINESS_OWNER',
        'PROJECT_OFFICER',
        'AUTHORITY_ADMIN'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE account_status AS ENUM (
        'PENDING',
        'APPROVED',
        'REJECTED',
        'DEACTIVATED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE announcement_type AS ENUM (
        'ROAD_CLOSURE',
        'DETOUR',
        'WALKWAY_CHANGE',
        'WORK_SCHEDULE'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE announcement_status AS ENUM (
        'DRAFT',
        'PUBLISHED',
        'OUTDATED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE operating_status AS ENUM (
        'OPEN',
        'LIMITED_ACCESS',
        'TEMPORARILY_CLOSED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE request_type AS ENUM (
        'DELIVERY_WINDOW',
        'TEMPORARY_SIGNAGE',
        'SAFE_WALKWAY',
        'OTHER'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE request_status AS ENUM (
        'PENDING',
        'APPROVED',
        'REJECTED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE feedback_category AS ENUM (
        'NOISE',
        'DUST',
        'BLOCKED_ACCESS',
        'TRAFFIC_CONGESTION',
        'DAMAGED_ROAD',
        'UNSAFE_WALKWAY',
        'OTHER'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE feedback_status AS ENUM (
        'RECEIVED',
        'UNDER_REVIEW',
        'CLOSED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ---------------------------------------------------------------------
-- 2. MODULE 1: User {abstract} & ProjectOfficer (subclass)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name           TEXT NOT NULL,
    email          TEXT UNIQUE NOT NULL,
    password       TEXT NOT NULL, -- stored as bcrypt hash
    phone_number   TEXT NOT NULL DEFAULT '',
    role           user_role NOT NULL,
    account_status account_status NOT NULL DEFAULT 'PENDING'
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users (role, account_status);

-- Subclass ProjectOfficer (adds officerID attribute to User)
CREATE TABLE IF NOT EXISTS project_officers (
    user_id    UUID PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    officer_id TEXT UNIQUE NOT NULL
);


-- ---------------------------------------------------------------------
-- 3. MODULE 2: Announcement, Attachment & Notification
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
    announcement_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notice_no         TEXT UNIQUE NOT NULL,
    created_by        UUID NOT NULL REFERENCES project_officers(user_id) ON DELETE RESTRICT,
    title             TEXT NOT NULL,
    type              announcement_type NOT NULL,
    area              TEXT NOT NULL,
    nearest_station   TEXT NOT NULL,
    location          TEXT NOT NULL,
    latitude          DOUBLE PRECISION NOT NULL,
    longitude         DOUBLE PRECISION NOT NULL,
    start_date        DATE NOT NULL,
    end_date          DATE NOT NULL,
    working_hours     TEXT NOT NULL DEFAULT '',
    summary           TEXT NOT NULL DEFAULT '',
    description       TEXT NOT NULL DEFAULT '',
    alternative_route TEXT NOT NULL DEFAULT '',
    status            announcement_status NOT NULL DEFAULT 'DRAFT',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcements_area_type ON announcements (area, type, status);

-- Composition: Announcement 1 *-- 0..* Attachment
CREATE TABLE IF NOT EXISTS attachments (
    file_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    announcement_id UUID NOT NULL REFERENCES announcements(announcement_id) ON DELETE CASCADE,
    file_name       TEXT NOT NULL,
    file_type       TEXT NOT NULL DEFAULT '',
    file_size       TEXT NOT NULL DEFAULT '',
    file_url        TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_attachments_announcement ON attachments (announcement_id);

-- Association: Announcement 0..1 -- 0..* Notification, User 1 -- 0..* Notification
CREATE TABLE IF NOT EXISTS notifications (
    noti_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    announcement_id  UUID REFERENCES announcements(announcement_id) ON DELETE SET NULL,
    noti_description TEXT NOT NULL,
    link             TEXT NOT NULL DEFAULT '#/',
    is_read          BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, created_at DESC);


-- ---------------------------------------------------------------------
-- 4. MODULE 3: Feedback, FeedbackResponse & InternalRemark
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS feedback (
    feedback_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no         TEXT UNIQUE NOT NULL,
    user_id              UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    category             feedback_category NOT NULL,
    area                 TEXT NOT NULL,
    nearest_station      TEXT NOT NULL,
    location_description TEXT NOT NULL,
    latitude             DOUBLE PRECISION,
    longitude            DOUBLE PRECISION,
    description          TEXT NOT NULL,
    incident_time        TIMESTAMPTZ NOT NULL,
    media_urls           TEXT[] NOT NULL DEFAULT '{}',
    status               feedback_status NOT NULL DEFAULT 'RECEIVED',
    submitted_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_area_category_status ON feedback (area, category, status);
CREATE INDEX IF NOT EXISTS idx_feedback_user ON feedback (user_id, submitted_at DESC);

-- Composition: Feedback 1 *-- 0..* FeedbackResponse
CREATE TABLE IF NOT EXISTS feedback_responses (
    response_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES project_officers(user_id) ON DELETE CASCADE,
    feedback_id UUID NOT NULL REFERENCES feedback(feedback_id) ON DELETE CASCADE,
    message     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_responses_feedback ON feedback_responses (feedback_id, created_at);

-- Composition: Feedback 1 *-- 0..* InternalRemark
CREATE TABLE IF NOT EXISTS internal_remarks (
    remark_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES project_officers(user_id) ON DELETE CASCADE,
    feedback_id UUID NOT NULL REFERENCES feedback(feedback_id) ON DELETE CASCADE,
    content     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_internal_remarks_feedback ON internal_remarks (feedback_id, created_at);


-- ---------------------------------------------------------------------
-- 5. MODULE 4: Business & AccessRequest
-- ---------------------------------------------------------------------
-- Association: BusinessOwner (User) 1 -- 1..* Business
CREATE TABLE IF NOT EXISTS businesses (
    business_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id          UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name              TEXT NOT NULL,
    category          TEXT NOT NULL DEFAULT '',
    address           TEXT NOT NULL DEFAULT '',
    area              TEXT NOT NULL DEFAULT 'georgetown',
    nearest_station   TEXT NOT NULL DEFAULT 'komtar',
    latitude          DOUBLE PRECISION NOT NULL DEFAULT 5.4146,
    longitude         DOUBLE PRECISION NOT NULL DEFAULT 100.3297,
    operating_status  operating_status NOT NULL DEFAULT 'OPEN',
    access_route_info TEXT NOT NULL DEFAULT '',
    parking_info      TEXT NOT NULL DEFAULT '',
    contact_number    TEXT NOT NULL DEFAULT '',
    opening_hours     TEXT NOT NULL DEFAULT '',
    status_message    TEXT NOT NULL DEFAULT '',
    photo_url         TEXT NOT NULL DEFAULT '',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_businesses_owner ON businesses (owner_id);
CREATE INDEX IF NOT EXISTS idx_businesses_area_status ON businesses (area, operating_status);

-- Association: Business 1 -- 0..* AccessRequest, ProjectOfficer 0..1 -- 0..* AccessRequest
CREATE TABLE IF NOT EXISTS access_requests (
    request_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id         UUID NOT NULL REFERENCES businesses(business_id) ON DELETE CASCADE,
    reviewed_by         UUID REFERENCES project_officers(user_id) ON DELETE SET NULL,
    request_type        request_type NOT NULL,
    description         TEXT NOT NULL,
    preferred_date      DATE NOT NULL,
    preferred_time_slot TEXT NOT NULL,
    status              request_status NOT NULL DEFAULT 'PENDING',
    officer_remarks     TEXT NOT NULL DEFAULT '',
    reference_no        TEXT UNIQUE NOT NULL,
    submitted_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at         TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_access_requests_business ON access_requests (business_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON access_requests (status, submitted_at DESC);
