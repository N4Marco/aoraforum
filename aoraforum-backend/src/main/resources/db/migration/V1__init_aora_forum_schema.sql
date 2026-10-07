CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- =============================================================================
-- Identity, authentication and profile
-- =============================================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL,
    username VARCHAR(50) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    email_verified_at TIMESTAMPTZ,
    registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    pending_deletion_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT ck_users_email_not_blank CHECK (btrim(email) <> ''),
    CONSTRAINT ck_users_username_length CHECK (char_length(username) BETWEEN 3 AND 50),
    CONSTRAINT ck_users_status CHECK (status IN ('ACTIVE', 'PENDING_DELETION', 'BANNED', 'DELETED')),
    CONSTRAINT ck_users_pending_deletion CHECK (status <> 'PENDING_DELETION' OR pending_deletion_at IS NOT NULL),
    CONSTRAINT ck_users_deleted CHECK (status <> 'DELETED' OR deleted_at IS NOT NULL)
);

CREATE UNIQUE INDEX uq_users_email_ci ON users (lower(email));
CREATE UNIQUE INDEX uq_users_username_ci ON users (lower(username));
CREATE INDEX idx_users_status_registered ON users (status, registered_at DESC);

CREATE TABLE auth_identities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(20) NOT NULL,
    provider_subject VARCHAR(320) NOT NULL,
    password_hash VARCHAR(255),
    verified_at TIMESTAMPTZ,
    linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_used_at TIMESTAMPTZ,
    CONSTRAINT ck_auth_identities_provider CHECK (provider IN ('LOCAL', 'GOOGLE', 'APPLE')),
    CONSTRAINT ck_auth_identities_local_password CHECK (provider <> 'LOCAL' OR password_hash IS NOT NULL),
    CONSTRAINT uq_auth_identities_provider_subject UNIQUE (provider, provider_subject),
    CONSTRAINT uq_auth_identities_user_provider UNIQUE (user_id, provider)
);

CREATE INDEX idx_auth_identities_user ON auth_identities (user_id);

CREATE TABLE auth_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    destination_hash VARCHAR(255),
    purpose VARCHAR(40) NOT NULL,
    secret_hash VARCHAR(255) NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_auth_challenges_purpose CHECK (purpose IN (
        'VERIFY_EMAIL', 'RESET_PASSWORD', 'CHANGE_EMAIL', 'REAUTHENTICATE',
        'PASSKEY_REGISTRATION', 'PASSKEY_AUTHENTICATION'
    )),
    CONSTRAINT ck_auth_challenges_attempts CHECK (attempts >= 0),
    CONSTRAINT ck_auth_challenges_expiry CHECK (expires_at > created_at),
    CONSTRAINT ck_auth_challenges_consumed CHECK (consumed_at IS NULL OR consumed_at >= created_at)
);

CREATE INDEX idx_auth_challenges_lookup ON auth_challenges (purpose, expires_at) WHERE consumed_at IS NULL;
CREATE INDEX idx_auth_challenges_user ON auth_challenges (user_id, created_at DESC);

CREATE TABLE passkey_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    credential_id BYTEA NOT NULL UNIQUE,
    public_key BYTEA NOT NULL,
    sign_count BIGINT NOT NULL DEFAULT 0,
    transports TEXT[] NOT NULL DEFAULT '{}',
    display_name VARCHAR(100),
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at TIMESTAMPTZ,
    CONSTRAINT ck_passkey_sign_count CHECK (sign_count >= 0)
);

CREATE INDEX idx_passkey_credentials_user ON passkey_credentials (user_id) WHERE revoked_at IS NULL;

CREATE TABLE user_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    installation_id VARCHAR(255) NOT NULL,
    platform VARCHAR(20) NOT NULL DEFAULT 'ANDROID',
    label VARCHAR(100),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_user_devices_platform CHECK (platform = 'ANDROID'),
    CONSTRAINT uq_user_devices_installation UNIQUE (user_id, installation_id)
);

CREATE INDEX idx_user_devices_user ON user_devices (user_id, last_seen_at DESC);

CREATE TABLE auth_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id UUID NOT NULL REFERENCES user_devices(id) ON DELETE CASCADE,
    token_family_id UUID NOT NULL,
    refresh_token_hash VARCHAR(255) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    idle_expires_at TIMESTAMPTZ NOT NULL,
    absolute_expires_at TIMESTAMPTZ NOT NULL,
    last_used_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at TIMESTAMPTZ,
    revoke_reason VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_auth_sessions_status CHECK (status IN ('ACTIVE', 'REVOKED', 'COMPROMISED', 'EXPIRED')),
    CONSTRAINT ck_auth_sessions_expiry CHECK (idle_expires_at <= absolute_expires_at),
    CONSTRAINT ck_auth_sessions_revoked CHECK ((status = 'ACTIVE' AND revoked_at IS NULL) OR status <> 'ACTIVE')
);

CREATE INDEX idx_auth_sessions_user_status ON auth_sessions (user_id, status);
CREATE INDEX idx_auth_sessions_family ON auth_sessions (token_family_id);
CREATE INDEX idx_auth_sessions_expiry ON auth_sessions (idle_expires_at) WHERE status = 'ACTIVE';

-- =============================================================================
-- Media and profile
-- =============================================================================

CREATE TABLE media_upload_intents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    object_key VARCHAR(1024) NOT NULL UNIQUE,
    expected_type VARCHAR(20) NOT NULL,
    expected_mime_type VARCHAR(150) NOT NULL,
    maximum_bytes BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ISSUED',
    expires_at TIMESTAMPTZ NOT NULL,
    finalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_upload_intents_type CHECK (expected_type IN ('IMAGE', 'VIDEO')),
    CONSTRAINT ck_upload_intents_status CHECK (status IN ('ISSUED', 'FINALIZED', 'EXPIRED', 'REJECTED')),
    CONSTRAINT ck_upload_intents_size CHECK (maximum_bytes > 0),
    CONSTRAINT ck_upload_intents_expiry CHECK (expires_at > created_at)
);

CREATE INDEX idx_upload_intents_cleanup ON media_upload_intents (status, expires_at);
CREATE INDEX idx_upload_intents_owner ON media_upload_intents (owner_id, created_at DESC);

CREATE TABLE media_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    upload_intent_id UUID UNIQUE REFERENCES media_upload_intents(id) ON DELETE SET NULL,
    type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    object_key VARCHAR(1024) NOT NULL UNIQUE,
    mime_type VARCHAR(150) NOT NULL,
    size_bytes BIGINT NOT NULL,
    checksum VARCHAR(128) NOT NULL,
    reference_count INTEGER NOT NULL DEFAULT 0,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    delete_after TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT ck_media_assets_type CHECK (type IN ('IMAGE', 'VIDEO')),
    CONSTRAINT ck_media_assets_status CHECK (status IN ('ACTIVE', 'PENDING_DELETE', 'DELETED')),
    CONSTRAINT ck_media_assets_size CHECK (size_bytes > 0),
    CONSTRAINT ck_media_assets_reference_count CHECK (reference_count >= 0),
    CONSTRAINT ck_media_assets_pending_delete CHECK (status <> 'PENDING_DELETE' OR delete_after IS NOT NULL),
    CONSTRAINT ck_media_assets_deleted CHECK (status <> 'DELETED' OR deleted_at IS NOT NULL)
);

CREATE INDEX idx_media_assets_owner ON media_assets (owner_id, uploaded_at DESC);
CREATE INDEX idx_media_assets_cleanup ON media_assets (status, delete_after) WHERE status = 'PENDING_DELETE';
CREATE INDEX idx_media_assets_checksum ON media_assets (checksum);

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100) NOT NULL,
    bio VARCHAR(500),
    date_of_birth DATE,
    gender VARCHAR(20),
    avatar_media_id UUID UNIQUE REFERENCES media_assets(id) ON DELETE SET NULL,
    username_changed_at TIMESTAMPTZ,
    CONSTRAINT ck_user_profiles_display_name CHECK (btrim(display_name) <> ''),
    CONSTRAINT ck_user_profiles_gender CHECK (gender IS NULL OR gender IN ('MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED')),
    CONSTRAINT ck_user_profiles_birth_date CHECK (date_of_birth IS NULL OR date_of_birth <= CURRENT_DATE)
);

-- =============================================================================
-- RBAC and taxonomy
-- =============================================================================

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    system_role BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT ck_roles_code CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource VARCHAR(80) NOT NULL,
    action VARCHAR(80) NOT NULL,
    description VARCHAR(500),
    CONSTRAINT uq_permissions_resource_action UNIQUE (resource, action),
    CONSTRAINT ck_permissions_resource CHECK (resource ~ '^[a-z][a-z0-9_-]*$'),
    CONSTRAINT ck_permissions_action CHECK (action ~ '^[a-z][a-z0-9_-]*$')
);

CREATE TABLE role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_permission ON role_permissions (permission_id);

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    description VARCHAR(1000),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    sort_order INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT ck_categories_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT ck_categories_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id),
    CONSTRAINT ck_categories_sort_order CHECK (sort_order >= 0)
);

CREATE UNIQUE INDEX uq_categories_name_ci ON categories (lower(name));
CREATE UNIQUE INDEX uq_categories_slug_ci ON categories (lower(slug));
CREATE INDEX idx_categories_tree ON categories (parent_id, status, sort_order);

CREATE OR REPLACE FUNCTION prevent_category_cycle()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    has_cycle BOOLEAN;
BEGIN
    IF NEW.parent_id IS NULL THEN
        RETURN NEW;
    END IF;

    WITH RECURSIVE ancestors AS (
        SELECT c.id, c.parent_id
        FROM categories c
        WHERE c.id = NEW.parent_id
        UNION ALL
        SELECT c.id, c.parent_id
        FROM categories c
        JOIN ancestors a ON c.id = a.parent_id
    )
    SELECT EXISTS (SELECT 1 FROM ancestors WHERE id = NEW.id)
    INTO has_cycle;

    IF has_cycle THEN
        RAISE EXCEPTION 'Category hierarchy cannot contain a cycle';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_categories_prevent_cycle
BEFORE INSERT OR UPDATE OF parent_id ON categories
FOR EACH ROW EXECUTE FUNCTION prevent_category_cycle();

CREATE TABLE role_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    assigned_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    scope_type VARCHAR(20) NOT NULL,
    scope_category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
    valid_until TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    CONSTRAINT ck_role_assignments_scope CHECK (
        (scope_type = 'CATEGORY' AND scope_category_id IS NOT NULL)
        OR (scope_type IN ('OWN', 'GLOBAL') AND scope_category_id IS NULL)
    ),
    CONSTRAINT ck_role_assignments_validity CHECK (valid_until IS NULL OR valid_until > valid_from),
    CONSTRAINT ck_role_assignments_revocation CHECK (revoked_at IS NULL OR revoked_at >= valid_from)
);

CREATE UNIQUE INDEX uq_role_assignments_active
    ON role_assignments (user_id, role_id, scope_type, COALESCE(scope_category_id, '00000000-0000-0000-0000-000000000000'::UUID))
    WHERE revoked_at IS NULL;
CREATE INDEX idx_role_assignments_authorization ON role_assignments (user_id, scope_type, scope_category_id, valid_until) WHERE revoked_at IS NULL;

-- =============================================================================
-- Reputation, badges and levels
-- =============================================================================

CREATE TABLE badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    icon_token VARCHAR(100) NOT NULL,
    color_token VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT ck_badges_key CHECK (key ~ '^[A-Z][A-Z0-9_]*$')
);

CREATE TABLE level_policies (
    level VARCHAR(10) PRIMARY KEY,
    badge_id UUID UNIQUE REFERENCES badges(id) ON DELETE SET NULL,
    minimum_points BIGINT NOT NULL,
    post_limit_24_hours INTEGER,
    comment_limit_24_hours INTEGER,
    report_weight INTEGER NOT NULL,
    queue_priority INTEGER NOT NULL DEFAULT 0,
    direct_publish BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT ck_level_policies_level CHECK (level IN ('LV1', 'LV2', 'LV3', 'LV4', 'LV5')),
    CONSTRAINT ck_level_policies_points CHECK (minimum_points >= 0),
    CONSTRAINT ck_level_policies_post_limit CHECK (post_limit_24_hours IS NULL OR post_limit_24_hours > 0),
    CONSTRAINT ck_level_policies_comment_limit CHECK (comment_limit_24_hours IS NULL OR comment_limit_24_hours > 0),
    CONSTRAINT ck_level_policies_report_weight CHECK (report_weight > 0),
    CONSTRAINT ck_level_policies_queue_priority CHECK (queue_priority >= 0)
);

CREATE UNIQUE INDEX uq_level_policies_minimum_points ON level_policies (minimum_points);

CREATE TABLE user_reputations (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    level_code VARCHAR(10) NOT NULL REFERENCES level_policies(level) ON DELETE RESTRICT,
    total_points BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_user_reputations_level_points ON user_reputations (level_code, total_points DESC);

CREATE TABLE user_badges (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE RESTRICT,
    source VARCHAR(100) NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, badge_id, granted_at),
    CONSTRAINT ck_user_badges_revocation CHECK (revoked_at IS NULL OR revoked_at >= granted_at)
);

CREATE UNIQUE INDEX uq_user_badges_active ON user_badges (user_id, badge_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_user_badges_badge ON user_badges (badge_id) WHERE revoked_at IS NULL;

-- =============================================================================
-- Content, revisions, comments and discovery
-- =============================================================================

CREATE TABLE content_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type VARCHAR(20) NOT NULL,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    moderation_status VARCHAR(30) NOT NULL DEFAULT 'CLEAN',
    upvote_count BIGINT NOT NULL DEFAULT 0,
    downvote_count BIGINT NOT NULL DEFAULT 0,
    score BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_content_items_id_type UNIQUE (id, content_type),
    CONSTRAINT ck_content_items_type CHECK (content_type IN ('POST', 'COMMENT')),
    CONSTRAINT ck_content_items_moderation_status CHECK (moderation_status IN ('CLEAN', 'REPORTED', 'UNDER_REVIEW', 'RESOLVED')),
    CONSTRAINT ck_content_items_vote_counts CHECK (upvote_count >= 0 AND downvote_count >= 0)
);

CREATE INDEX idx_content_items_author ON content_items (author_id, created_at DESC);
CREATE INDEX idx_content_items_moderation_queue ON content_items (moderation_status, created_at) WHERE moderation_status IN ('REPORTED', 'UNDER_REVIEW');

CREATE TABLE posts (
    id UUID PRIMARY KEY,
    content_type VARCHAR(20) NOT NULL DEFAULT 'POST',
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    published_revision_id UUID,
    pending_revision_id UUID,
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    spoiler BOOLEAN NOT NULL DEFAULT false,
    lock_source VARCHAR(20),
    locked_by UUID REFERENCES users(id) ON DELETE SET NULL,
    locked_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    CONSTRAINT fk_posts_content_item FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE,
    CONSTRAINT ck_posts_content_type CHECK (content_type = 'POST'),
    CONSTRAINT ck_posts_publication_status CHECK (publication_status IN ('DRAFT', 'REVIEWING', 'PUBLISHED', 'REJECTED', 'LOCKED', 'DELETED')),
    CONSTRAINT ck_posts_lock_source CHECK (lock_source IS NULL OR lock_source IN ('AUTHOR', 'MODERATOR', 'ADMIN')),
    CONSTRAINT ck_posts_lock_data CHECK ((locked_at IS NULL AND lock_source IS NULL) OR (locked_at IS NOT NULL AND lock_source IS NOT NULL)),
    CONSTRAINT ck_posts_published_at CHECK (publication_status NOT IN ('PUBLISHED', 'LOCKED') OR published_at IS NOT NULL),
    CONSTRAINT ck_posts_distinct_revisions CHECK (published_revision_id IS NULL OR pending_revision_id IS NULL OR published_revision_id <> pending_revision_id)
);

CREATE TABLE post_revisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    editor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    base_revision_id UUID,
    revision_number INTEGER NOT NULL,
    revision_type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    title VARCHAR(300) NOT NULL,
    body JSONB NOT NULL,
    submitted_level VARCHAR(10) REFERENCES level_policies(level) ON DELETE RESTRICT,
    queue_priority INTEGER NOT NULL DEFAULT 0,
    change_summary VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    submitted_at TIMESTAMPTZ,
    reviewed_at TIMESTAMPTZ,
    entity_version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT uq_post_revisions_post_number UNIQUE (post_id, revision_number),
    CONSTRAINT uq_post_revisions_id_post UNIQUE (id, post_id),
    CONSTRAINT fk_post_revisions_base FOREIGN KEY (base_revision_id, post_id) REFERENCES post_revisions(id, post_id) ON DELETE RESTRICT,
    CONSTRAINT ck_post_revisions_number CHECK (revision_number > 0),
    CONSTRAINT ck_post_revisions_type CHECK (revision_type IN ('INITIAL', 'EDIT')),
    CONSTRAINT ck_post_revisions_status CHECK (status IN ('DRAFT', 'REVIEWING', 'PUBLISHED', 'REJECTED')),
    CONSTRAINT ck_post_revisions_title CHECK (btrim(title) <> ''),
    CONSTRAINT ck_post_revisions_body CHECK (jsonb_typeof(body) IN ('object', 'array', 'string')),
    CONSTRAINT ck_post_revisions_queue_priority CHECK (queue_priority >= 0),
    CONSTRAINT ck_post_revisions_submission CHECK (status = 'DRAFT' OR submitted_at IS NOT NULL),
    CONSTRAINT ck_post_revisions_review CHECK (status NOT IN ('PUBLISHED', 'REJECTED') OR reviewed_at IS NOT NULL)
);

ALTER TABLE posts
    ADD CONSTRAINT fk_posts_published_revision
        FOREIGN KEY (published_revision_id, id) REFERENCES post_revisions(id, post_id) DEFERRABLE INITIALLY DEFERRED,
    ADD CONSTRAINT fk_posts_pending_revision
        FOREIGN KEY (pending_revision_id, id) REFERENCES post_revisions(id, post_id) DEFERRABLE INITIALLY DEFERRED;

CREATE UNIQUE INDEX uq_post_revisions_reviewing ON post_revisions (post_id) WHERE status = 'REVIEWING';
CREATE INDEX idx_post_revisions_queue ON post_revisions (queue_priority DESC, submitted_at, id) WHERE status = 'REVIEWING';
CREATE INDEX idx_post_revisions_post_created ON post_revisions (post_id, created_at DESC);
CREATE INDEX idx_post_revisions_title_search ON post_revisions USING GIN (title gin_trgm_ops);
CREATE INDEX idx_post_revisions_body_json ON post_revisions USING GIN (body jsonb_path_ops);

CREATE INDEX idx_posts_feed ON posts (published_at DESC, id DESC) WHERE publication_status = 'PUBLISHED';
CREATE INDEX idx_posts_category_feed ON posts (category_id, published_at DESC, id DESC) WHERE publication_status = 'PUBLISHED';
CREATE INDEX idx_posts_pending_revision ON posts (pending_revision_id) WHERE pending_revision_id IS NOT NULL;

CREATE TABLE content_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    revision_id UUID NOT NULL REFERENCES post_revisions(id) ON DELETE CASCADE,
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    decision VARCHAR(20),
    reason VARCHAR(2000),
    claimed_at TIMESTAMPTZ,
    decided_at TIMESTAMPTZ,
    entity_version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_content_reviews_status CHECK (status IN ('PENDING', 'CLAIMED', 'DECIDED')),
    CONSTRAINT ck_content_reviews_decision CHECK (decision IS NULL OR decision IN ('APPROVED', 'REJECTED')),
    CONSTRAINT ck_content_reviews_state CHECK (
        (status IN ('PENDING', 'CLAIMED') AND decision IS NULL AND decided_at IS NULL)
        OR (status = 'DECIDED' AND decision IS NOT NULL AND decided_at IS NOT NULL AND reviewer_id IS NOT NULL)
    ),
    CONSTRAINT ck_content_reviews_claim CHECK (status <> 'CLAIMED' OR (reviewer_id IS NOT NULL AND claimed_at IS NOT NULL)),
    CONSTRAINT ck_content_reviews_rejection_reason CHECK (
        decision <> 'REJECTED' OR (reason IS NOT NULL AND btrim(reason) <> '')
    )
);

CREATE UNIQUE INDEX uq_content_reviews_open ON content_reviews (revision_id) WHERE status IN ('PENDING', 'CLAIMED');
CREATE INDEX idx_content_reviews_reviewer ON content_reviews (reviewer_id, claimed_at DESC);

CREATE TABLE comments (
    id UUID PRIMARY KEY,
    content_type VARCHAR(20) NOT NULL DEFAULT 'COMMENT',
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    parent_id UUID,
    quoted_comment_id UUID,
    depth INTEGER NOT NULL DEFAULT 0,
    body JSONB NOT NULL,
    spoiler BOOLEAN NOT NULL DEFAULT false,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    edited_at TIMESTAMPTZ,
    CONSTRAINT fk_comments_content_item FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE,
    CONSTRAINT uq_comments_id_post UNIQUE (id, post_id),
    CONSTRAINT uq_comments_id_post_depth UNIQUE (id, post_id, depth),
    CONSTRAINT fk_comments_parent FOREIGN KEY (parent_id, post_id) REFERENCES comments(id, post_id) ON DELETE RESTRICT,
    CONSTRAINT fk_comments_quote FOREIGN KEY (quoted_comment_id, post_id, depth) REFERENCES comments(id, post_id, depth) ON DELETE RESTRICT,
    CONSTRAINT ck_comments_content_type CHECK (content_type = 'COMMENT'),
    CONSTRAINT ck_comments_depth CHECK (depth BETWEEN 0 AND 4),
    CONSTRAINT ck_comments_body CHECK (jsonb_typeof(body) IN ('object', 'array', 'string')),
    CONSTRAINT ck_comments_status CHECK (status IN ('ACTIVE', 'EDITED', 'DELETED', 'HIDDEN')),
    CONSTRAINT ck_comments_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id),
    CONSTRAINT ck_comments_not_self_quote CHECK (quoted_comment_id IS NULL OR quoted_comment_id <> id)
);

CREATE OR REPLACE FUNCTION validate_comment_hierarchy()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    parent_depth INTEGER;
BEGIN
    IF NEW.parent_id IS NULL THEN
        IF NEW.depth <> 0 THEN
            RAISE EXCEPTION 'Root comment depth must be 0';
        END IF;
    ELSE
        SELECT depth INTO parent_depth FROM comments WHERE id = NEW.parent_id;
        IF parent_depth IS NOT NULL AND NEW.depth <> parent_depth + 1 THEN
            RAISE EXCEPTION 'Reply depth must equal parent depth plus 1';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_comments_validate_hierarchy
BEFORE INSERT OR UPDATE OF parent_id, depth ON comments
FOR EACH ROW EXECUTE FUNCTION validate_comment_hierarchy();

CREATE INDEX idx_comments_roots ON comments (post_id, id) WHERE parent_id IS NULL;
CREATE INDEX idx_comments_replies ON comments (parent_id, id) WHERE parent_id IS NOT NULL;
CREATE INDEX idx_comments_quote ON comments (quoted_comment_id) WHERE quoted_comment_id IS NOT NULL;

CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    color_token VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT ck_tags_status CHECK (status IN ('ACTIVE', 'ARCHIVED'))
);

CREATE UNIQUE INDEX uq_tags_name_ci ON tags (lower(name));
CREATE UNIQUE INDEX uq_tags_slug_ci ON tags (lower(slug));
CREATE INDEX idx_tags_active_name ON tags (name) WHERE status = 'ACTIVE';

CREATE TABLE post_tags (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

CREATE INDEX idx_post_tags_tag ON post_tags (tag_id, post_id);

CREATE TABLE revision_media (
    revision_id UUID NOT NULL REFERENCES post_revisions(id) ON DELETE CASCADE,
    media_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    caption VARCHAR(500),
    PRIMARY KEY (revision_id, media_id),
    CONSTRAINT uq_revision_media_order UNIQUE (revision_id, sort_order),
    CONSTRAINT ck_revision_media_order CHECK (sort_order >= 0)
);

CREATE INDEX idx_revision_media_asset ON revision_media (media_id);

CREATE TABLE comment_media (
    comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    media_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (comment_id, media_id),
    CONSTRAINT uq_comment_media_order UNIQUE (comment_id, sort_order),
    CONSTRAINT ck_comment_media_order CHECK (sort_order >= 0)
);

CREATE INDEX idx_comment_media_asset ON comment_media (media_id);

CREATE TABLE featured_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    featured_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    route_key VARCHAR(120) NOT NULL,
    position INTEGER NOT NULL,
    featured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at TIMESTAMPTZ,
    CONSTRAINT ck_featured_posts_position CHECK (position >= 0),
    CONSTRAINT ck_featured_posts_revocation CHECK (revoked_at IS NULL OR revoked_at >= featured_at)
);

CREATE UNIQUE INDEX uq_featured_posts_active_post_route ON featured_posts (post_id, route_key) WHERE revoked_at IS NULL;
CREATE UNIQUE INDEX uq_featured_posts_active_position ON featured_posts (route_key, position) WHERE revoked_at IS NULL;
CREATE INDEX idx_featured_posts_route ON featured_posts (route_key, position) WHERE revoked_at IS NULL;

CREATE TABLE votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id UUID NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
    value VARCHAR(10) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_votes_voter_target UNIQUE (voter_id, target_id),
    CONSTRAINT ck_votes_value CHECK (value IN ('UP', 'DOWN')),
    CONSTRAINT ck_votes_time CHECK (updated_at >= created_at)
);

CREATE OR REPLACE FUNCTION prevent_self_vote()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM content_items c
        WHERE c.id = NEW.target_id AND c.author_id = NEW.voter_id
    ) THEN
        RAISE EXCEPTION 'A user cannot vote for their own content';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_votes_prevent_self_vote
BEFORE INSERT OR UPDATE OF voter_id, target_id ON votes
FOR EACH ROW EXECUTE FUNCTION prevent_self_vote();

CREATE INDEX idx_votes_target_value ON votes (target_id, value);

-- =============================================================================
-- Moderation, reports and appeals
-- =============================================================================

CREATE TABLE violation_policies (
    reason VARCHAR(40) PRIMARY KEY,
    severity VARCHAR(20) NOT NULL,
    violation_points INTEGER NOT NULL DEFAULT 0,
    default_action VARCHAR(40) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT ck_violation_policies_reason CHECK (reason IN (
        'UNMARKED_SPOILER', 'OFF_TOPIC', 'SPAM', 'SELF_PROMOTION', 'MISINFORMATION',
        'HARASSMENT', 'HATE', 'NSFW', 'GRAPHIC_VIOLENCE', 'SCAM', 'PHISHING',
        'IMPERSONATION', 'CREDIBLE_THREAT', 'COPYRIGHT', 'OTHER'
    )),
    CONSTRAINT ck_violation_policies_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'MANUAL_REVIEW')),
    CONSTRAINT ck_violation_policies_points CHECK (violation_points >= 0),
    CONSTRAINT ck_violation_policies_action CHECK (default_action IN (
        'RESTORE_PUBLISHED', 'FORCE_SPOILER', 'SOFT_DELETE_CONTENT', 'WARN',
        'MUTE_3_DAYS', 'MUTE_7_DAYS', 'MUTE_30_DAYS', 'TEMPORARY_BAN',
        'PERMANENT_BAN', 'UNLOCK_ACCOUNT', 'MARK_FALSE_REPORT', 'MANUAL_REVIEW'
    ))
);

CREATE TABLE moderation_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_id UUID NOT NULL REFERENCES content_items(id) ON DELETE RESTRICT,
    claimed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    severity VARCHAR(20) NOT NULL DEFAULT 'LOW',
    total_weight INTEGER NOT NULL DEFAULT 0,
    report_count INTEGER NOT NULL DEFAULT 0,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    claimed_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    entity_version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_moderation_cases_status CHECK (status IN ('OPEN', 'CLAIMED', 'UNDER_REVIEW', 'RESOLVED')),
    CONSTRAINT ck_moderation_cases_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'MANUAL_REVIEW')),
    CONSTRAINT ck_moderation_cases_counts CHECK (total_weight >= 0 AND report_count >= 0),
    CONSTRAINT ck_moderation_cases_claim CHECK (status NOT IN ('CLAIMED', 'UNDER_REVIEW') OR (claimed_by IS NOT NULL AND claimed_at IS NOT NULL)),
    CONSTRAINT ck_moderation_cases_resolution CHECK (status <> 'RESOLVED' OR resolved_at IS NOT NULL)
);

CREATE UNIQUE INDEX uq_moderation_cases_open_target ON moderation_cases (target_id) WHERE status <> 'RESOLVED';
CREATE INDEX idx_moderation_cases_queue ON moderation_cases (severity, total_weight DESC, opened_at) WHERE status <> 'RESOLVED';
CREATE INDEX idx_moderation_cases_claimed_by ON moderation_cases (claimed_by, status);

CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    target_id UUID NOT NULL REFERENCES content_items(id) ON DELETE RESTRICT,
    moderation_case_id UUID REFERENCES moderation_cases(id) ON DELETE SET NULL,
    details VARCHAR(4000),
    weight_snapshot INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    CONSTRAINT uq_reports_reporter_target UNIQUE (reporter_id, target_id),
    CONSTRAINT ck_reports_weight CHECK (weight_snapshot > 0),
    CONSTRAINT ck_reports_status CHECK (status IN ('SUBMITTED', 'GROUPED', 'UPHELD', 'REJECTED', 'INTENTIONAL_ABUSE', 'RESOLVED')),
    CONSTRAINT ck_reports_resolution CHECK (status IN ('SUBMITTED', 'GROUPED') OR resolved_at IS NOT NULL)
);

CREATE OR REPLACE FUNCTION validate_report_case_target()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.moderation_case_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM moderation_cases c
        WHERE c.id = NEW.moderation_case_id AND c.target_id = NEW.target_id
    ) THEN
        RAISE EXCEPTION 'Report and moderation case must target the same content';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reports_validate_case_target
BEFORE INSERT OR UPDATE OF moderation_case_id, target_id ON reports
FOR EACH ROW EXECUTE FUNCTION validate_report_case_target();

CREATE INDEX idx_reports_case ON reports (moderation_case_id, submitted_at);
CREATE INDEX idx_reports_target ON reports (target_id, submitted_at DESC);
CREATE INDEX idx_reports_status ON reports (status, submitted_at);

CREATE TABLE report_reasons (
    report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    reason VARCHAR(40) NOT NULL REFERENCES violation_policies(reason) ON DELETE RESTRICT,
    PRIMARY KEY (report_id, reason)
);

CREATE INDEX idx_report_reasons_reason ON report_reasons (reason, report_id);

CREATE TABLE moderation_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moderation_case_id UUID NOT NULL REFERENCES moderation_cases(id) ON DELETE RESTRICT,
    actor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    affected_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_type VARCHAR(40) NOT NULL,
    reason VARCHAR(4000) NOT NULL,
    before_state JSONB NOT NULL,
    after_state JSONB NOT NULL,
    violation_points INTEGER NOT NULL DEFAULT 0,
    reputation_delta BIGINT NOT NULL DEFAULT 0,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    reversed_at TIMESTAMPTZ,
    CONSTRAINT ck_moderation_actions_type CHECK (action_type IN (
        'RESTORE_PUBLISHED', 'FORCE_SPOILER', 'SOFT_DELETE_CONTENT', 'WARN',
        'MUTE_3_DAYS', 'MUTE_7_DAYS', 'MUTE_30_DAYS', 'TEMPORARY_BAN',
        'PERMANENT_BAN', 'UNLOCK_ACCOUNT', 'MARK_FALSE_REPORT', 'COMPENSATE_APPEAL'
    )),
    CONSTRAINT ck_moderation_actions_reason CHECK (btrim(reason) <> ''),
    CONSTRAINT ck_moderation_actions_points CHECK (violation_points >= 0),
    CONSTRAINT ck_moderation_actions_reversal CHECK (reversed_at IS NULL OR reversed_at >= decided_at)
);

CREATE INDEX idx_moderation_actions_case ON moderation_actions (moderation_case_id, decided_at DESC);
CREATE INDEX idx_moderation_actions_user ON moderation_actions (affected_user_id, decided_at DESC);
CREATE INDEX idx_moderation_actions_actor ON moderation_actions (actor_id, decided_at DESC);

CREATE TABLE account_restrictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    source_action_id UUID NOT NULL UNIQUE REFERENCES moderation_actions(id) ON DELETE RESTRICT,
    scope_category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
    restriction_type VARCHAR(30) NOT NULL,
    scope_type VARCHAR(20) NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ends_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    revoked_at TIMESTAMPTZ,
    CONSTRAINT ck_account_restrictions_type CHECK (restriction_type IN ('POSTING_MUTE', 'COMMENTING_MUTE', 'INTERACTION_MUTE', 'ACCOUNT_BAN')),
    CONSTRAINT ck_account_restrictions_scope CHECK (
        (scope_type = 'CATEGORY' AND scope_category_id IS NOT NULL)
        OR (scope_type IN ('OWN', 'GLOBAL') AND scope_category_id IS NULL)
    ),
    CONSTRAINT ck_account_restrictions_status CHECK (status IN ('ACTIVE', 'EXPIRED', 'REVOKED')),
    CONSTRAINT ck_account_restrictions_period CHECK (ends_at IS NULL OR ends_at > starts_at),
    CONSTRAINT ck_account_restrictions_revocation CHECK (revoked_at IS NULL OR revoked_at >= starts_at)
);

CREATE INDEX idx_account_restrictions_active ON account_restrictions (user_id, restriction_type, ends_at) WHERE status = 'ACTIVE';

CREATE TABLE appeals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action_id UUID NOT NULL REFERENCES moderation_actions(id) ON DELETE RESTRICT,
    appellant_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    resolver_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    reason VARCHAR(4000) NOT NULL,
    resolution VARCHAR(4000),
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    entity_version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_appeals_status CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
    CONSTRAINT ck_appeals_reason CHECK (btrim(reason) <> ''),
    CONSTRAINT ck_appeals_resolution CHECK (
        (status = 'PENDING' AND resolver_id IS NULL AND resolution IS NULL AND resolved_at IS NULL)
        OR (status IN ('ACCEPTED', 'REJECTED') AND resolver_id IS NOT NULL AND resolution IS NOT NULL AND btrim(resolution) <> '' AND resolved_at IS NOT NULL)
    )
);

CREATE UNIQUE INDEX uq_appeals_pending_action ON appeals (action_id) WHERE status = 'PENDING';
CREATE INDEX idx_appeals_queue ON appeals (submitted_at, id) WHERE status = 'PENDING';
CREATE INDEX idx_appeals_appellant ON appeals (appellant_id, submitted_at DESC);

CREATE TABLE appeal_media (
    appeal_id UUID NOT NULL REFERENCES appeals(id) ON DELETE CASCADE,
    media_id UUID NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (appeal_id, media_id),
    CONSTRAINT uq_appeal_media_order UNIQUE (appeal_id, sort_order),
    CONSTRAINT ck_appeal_media_order CHECK (sort_order >= 0)
);

CREATE INDEX idx_appeal_media_asset ON appeal_media (media_id);

CREATE TABLE reputation_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    source_type VARCHAR(40) NOT NULL,
    source_id UUID NOT NULL,
    delta BIGINT NOT NULL,
    idempotency_key VARCHAR(255) NOT NULL UNIQUE,
    reverses_entry_id UUID UNIQUE REFERENCES reputation_entries(id) ON DELETE RESTRICT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_reputation_entries_source CHECK (source_type IN (
        'POST_SCORE', 'COMMENT_SCORE', 'FEATURED_BONUS', 'VIOLATION_PENALTY',
        'FALSE_REPORT_PENALTY', 'APPEAL_COMPENSATION'
    )),
    CONSTRAINT ck_reputation_entries_nonzero CHECK (delta <> 0),
    CONSTRAINT ck_reputation_entries_not_self_reverse CHECK (reverses_entry_id IS NULL OR reverses_entry_id <> id)
);

CREATE INDEX idx_reputation_entries_user_time ON reputation_entries (user_id, occurred_at DESC);
CREATE INDEX idx_reputation_entries_source ON reputation_entries (source_type, source_id);

-- =============================================================================
-- Notifications, configuration, audit and consistency
-- =============================================================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(40) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::JSONB,
    dedupe_key VARCHAR(255) NOT NULL UNIQUE,
    read_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '90 days'),
    CONSTRAINT ck_notifications_type CHECK (notification_type IN (
        'REPLY', 'MENTION', 'POST_REVIEW_RESULT', 'MODERATION_ACTION', 'APPEAL_RESULT',
        'SECURITY_EVENT', 'PERMISSION_CHANGED', 'ADMIN_ANNOUNCEMENT',
        'UPVOTE_MILESTONE', 'COMMENT_MILESTONE'
    )),
    CONSTRAINT ck_notifications_read CHECK (read_at IS NULL OR read_at >= sent_at),
    CONSTRAINT ck_notifications_expiry CHECK (expires_at > sent_at)
);

CREATE INDEX idx_notifications_inbox ON notifications (recipient_id, sent_at DESC, id);
CREATE INDEX idx_notifications_unread ON notifications (recipient_id, sent_at DESC) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_expiry ON notifications (expires_at);

CREATE TABLE notification_preferences (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    interaction_push BOOLEAN NOT NULL DEFAULT true,
    milestone_push BOOLEAN NOT NULL DEFAULT true,
    community_push BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE device_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES user_devices(id) ON DELETE CASCADE,
    encrypted_token TEXT NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    disabled_at TIMESTAMPTZ,
    CONSTRAINT ck_device_tokens_status CHECK (status IN ('ACTIVE', 'INVALID', 'DISABLED'))
);

CREATE INDEX idx_device_tokens_device ON device_tokens (device_id, status);

CREATE TABLE system_configs (
    key VARCHAR(120) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_system_configs_key CHECK (key ~ '^[a-z][a-z0-9._-]*$')
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(120) NOT NULL,
    target_type VARCHAR(80) NOT NULL,
    target_id UUID,
    before_value JSONB,
    after_value JSONB NOT NULL,
    reason VARCHAR(4000),
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_audit_logs_action CHECK (btrim(action) <> ''),
    CONSTRAINT ck_audit_logs_target CHECK (btrim(target_type) <> '')
);

CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_id, occurred_at DESC);
CREATE INDEX idx_audit_logs_target ON audit_logs (target_type, target_id, occurred_at DESC);
CREATE INDEX idx_audit_logs_time ON audit_logs (occurred_at DESC);

CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Audit logs are append-only';
END;
$$;

CREATE TRIGGER trg_audit_logs_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

CREATE TABLE outbox_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type VARCHAR(80) NOT NULL,
    aggregate_id UUID NOT NULL,
    event_type VARCHAR(120) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    attempts INTEGER NOT NULL DEFAULT 0,
    available_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_outbox_events_status CHECK (status IN ('PENDING', 'PROCESSING', 'PROCESSED', 'RETRY', 'DEAD_LETTER')),
    CONSTRAINT ck_outbox_events_attempts CHECK (attempts >= 0)
);

CREATE INDEX idx_outbox_events_pending ON outbox_events (available_at, created_at) WHERE status IN ('PENDING', 'RETRY');
CREATE INDEX idx_outbox_events_aggregate ON outbox_events (aggregate_type, aggregate_id, created_at);

CREATE TABLE idempotency_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    operation VARCHAR(120) NOT NULL,
    idempotency_key VARCHAR(255) NOT NULL,
    request_hash VARCHAR(128) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING',
    response_reference VARCHAR(500),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_idempotency_records_operation UNIQUE (user_id, operation, idempotency_key),
    CONSTRAINT ck_idempotency_records_status CHECK (status IN ('PROCESSING', 'COMPLETED', 'FAILED')),
    CONSTRAINT ck_idempotency_records_expiry CHECK (expires_at > created_at)
);

CREATE INDEX idx_idempotency_records_expiry ON idempotency_records (expires_at);

-- =============================================================================
-- Baseline reference data
-- =============================================================================

INSERT INTO roles (code, name, description, system_role) VALUES
    ('USER', 'Người dùng', 'Vai trò mặc định của thành viên', true),
    ('MODERATOR', 'Quản trị viên nội dung', 'Duyệt và kiểm duyệt nội dung trong phạm vi được giao', true),
    ('ADMIN', 'Quản trị viên hệ thống', 'Quản trị toàn hệ thống', true);

INSERT INTO permissions (resource, action, description) VALUES
    ('post', 'create', 'Tạo bài viết'),
    ('post', 'read', 'Đọc bài viết'),
    ('post', 'update', 'Cập nhật bài viết'),
    ('post', 'delete', 'Xóa bài viết'),
    ('post', 'lock', 'Khóa tương tác bài viết'),
    ('post', 'review', 'Duyệt bài viết'),
    ('post', 'hide', 'Ẩn bài viết'),
    ('post', 'restore', 'Khôi phục bài viết'),
    ('post', 'feature', 'Quản lý bài nổi bật'),
    ('comment', 'create', 'Tạo bình luận'),
    ('comment', 'read', 'Đọc bình luận'),
    ('comment', 'update', 'Cập nhật bình luận'),
    ('comment', 'delete', 'Xóa bình luận'),
    ('comment', 'hide', 'Ẩn bình luận'),
    ('report', 'create', 'Tạo báo cáo'),
    ('report', 'read-status', 'Xem trạng thái báo cáo của mình'),
    ('report', 'read', 'Đọc hàng chờ báo cáo'),
    ('report', 'claim', 'Nhận xử lý báo cáo'),
    ('report', 'resolve', 'Giải quyết báo cáo'),
    ('appeal', 'create', 'Tạo khiếu nại'),
    ('appeal', 'read', 'Đọc khiếu nại'),
    ('appeal', 'resolve', 'Giải quyết khiếu nại'),
    ('profile', 'read-public', 'Đọc hồ sơ công khai'),
    ('profile', 'update', 'Cập nhật hồ sơ'),
    ('profile', 'delete', 'Yêu cầu xóa tài khoản'),
    ('profile', 'read-moderation', 'Đọc dữ liệu phục vụ kiểm duyệt'),
    ('profile', 'warn', 'Cảnh cáo tài khoản'),
    ('profile', 'mute', 'Hạn chế tài khoản'),
    ('category', 'read', 'Đọc chuyên mục'),
    ('category', 'manage', 'Quản lý chuyên mục'),
    ('tag', 'read', 'Đọc thẻ'),
    ('tag', 'manage', 'Quản lý thẻ'),
    ('role', 'assign', 'Gán vai trò'),
    ('role', 'revoke', 'Thu hồi vai trò'),
    ('config', 'read', 'Đọc cấu hình'),
    ('config', 'update', 'Cập nhật cấu hình'),
    ('audit', 'read', 'Đọc audit log');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'ADMIN';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'MODERATOR'
  AND (p.resource, p.action) IN (
      ('post', 'read'), ('post', 'review'), ('post', 'hide'), ('post', 'restore'), ('post', 'feature'), ('post', 'lock'),
      ('comment', 'read'), ('comment', 'hide'), ('comment', 'delete'),
      ('report', 'read'), ('report', 'claim'), ('report', 'resolve'),
      ('appeal', 'read'), ('appeal', 'resolve'),
      ('profile', 'read-public'), ('profile', 'read-moderation'), ('profile', 'warn'), ('profile', 'mute'),
      ('category', 'read'), ('tag', 'read'), ('config', 'read'), ('audit', 'read')
  );

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'USER'
  AND (p.resource, p.action) IN (
      ('post', 'create'), ('post', 'read'), ('post', 'update'), ('post', 'delete'), ('post', 'lock'),
      ('comment', 'create'), ('comment', 'read'), ('comment', 'update'), ('comment', 'delete'),
      ('report', 'create'), ('report', 'read-status'),
      ('appeal', 'create'), ('appeal', 'read'),
      ('profile', 'read-public'), ('profile', 'update'), ('profile', 'delete'),
      ('category', 'read'), ('tag', 'read')
  );

INSERT INTO badges (key, name, description, icon_token, color_token) VALUES
    ('LEVEL_2', 'Level 2', 'Huy hiệu mặc định cho LV2', 'badge.level2', 'level.2'),
    ('LEVEL_3', 'Level 3', 'Huy hiệu mặc định cho LV3', 'badge.level3', 'level.3'),
    ('LEVEL_4', 'Level 4', 'Huy hiệu mặc định cho LV4', 'badge.level4', 'level.4'),
    ('LEVEL_5', 'Level 5', 'Huy hiệu mặc định cho LV5', 'badge.level5', 'level.5');

INSERT INTO level_policies (
    level, badge_id, minimum_points, post_limit_24_hours, comment_limit_24_hours,
    report_weight, queue_priority, direct_publish
) VALUES
    ('LV1', NULL, 0, 1, 20, 1, 0, false),
    ('LV2', (SELECT id FROM badges WHERE key = 'LEVEL_2'), 50, 3, 60, 2, 0, false),
    ('LV3', (SELECT id FROM badges WHERE key = 'LEVEL_3'), 500, 5, 100, 5, 10, false),
    ('LV4', (SELECT id FROM badges WHERE key = 'LEVEL_4'), 2500, 10, 200, 10, 20, false),
    ('LV5', (SELECT id FROM badges WHERE key = 'LEVEL_5'), 5000, NULL, NULL, 10, 30, true);

INSERT INTO violation_policies (reason, severity, violation_points, default_action) VALUES
    ('UNMARKED_SPOILER', 'LOW', 0, 'FORCE_SPOILER'),
    ('OFF_TOPIC', 'LOW', 0, 'WARN'),
    ('SPAM', 'MEDIUM', 1, 'SOFT_DELETE_CONTENT'),
    ('SELF_PROMOTION', 'MEDIUM', 1, 'SOFT_DELETE_CONTENT'),
    ('MISINFORMATION', 'MEDIUM', 2, 'SOFT_DELETE_CONTENT'),
    ('HARASSMENT', 'HIGH', 3, 'MUTE_7_DAYS'),
    ('HATE', 'HIGH', 3, 'MUTE_30_DAYS'),
    ('NSFW', 'HIGH', 3, 'SOFT_DELETE_CONTENT'),
    ('GRAPHIC_VIOLENCE', 'HIGH', 3, 'SOFT_DELETE_CONTENT'),
    ('SCAM', 'CRITICAL', 5, 'TEMPORARY_BAN'),
    ('PHISHING', 'CRITICAL', 5, 'TEMPORARY_BAN'),
    ('IMPERSONATION', 'CRITICAL', 5, 'TEMPORARY_BAN'),
    ('CREDIBLE_THREAT', 'CRITICAL', 5, 'TEMPORARY_BAN'),
    ('COPYRIGHT', 'MANUAL_REVIEW', 0, 'MANUAL_REVIEW'),
    ('OTHER', 'MANUAL_REVIEW', 0, 'MANUAL_REVIEW');

INSERT INTO system_configs (key, value) VALUES
    ('media.avatar', '{"maxCount":1,"maxBytes":5242880,"mimeTypes":["image/jpeg","image/png","image/webp"]}'::JSONB),
    ('media.post', '{"maxCount":10,"maxImageBytes":10485760,"maxVideoCount":1,"maxVideoBytes":209715200,"videoMimeTypes":["video/mp4","video/quicktime"]}'::JSONB),
    ('media.comment', '{"maxCount":1,"maxBytes":5242880,"mimeTypes":["image/jpeg","image/png","image/webp"]}'::JSONB),
    ('media.appeal', '{"maxCount":5,"maxBytes":10485760,"mimeTypes":["image/jpeg","image/png","image/webp"]}'::JSONB),
    ('featured.max_per_route', '{"value":5}'::JSONB),
    ('reputation.vote_thresholds', '{"post":10,"comment":5}'::JSONB),
    ('moderation.report_weight_threshold', '{"value":50}'::JSONB),
    ('notification.milestones', '{"values":[10,100,500]}'::JSONB),
    ('maintenance', '{"enabled":false}'::JSONB);
