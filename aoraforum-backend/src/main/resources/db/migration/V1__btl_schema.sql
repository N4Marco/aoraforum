-- Aora Forum BTL: 12 bảng nghiệp vụ.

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

CREATE UNIQUE INDEX uq_users_email ON users (lower(email));
CREATE UNIQUE INDEX uq_users_username ON users (lower(username));

CREATE TABLE auth_identities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(20) NOT NULL,
    provider_subject VARCHAR(320) NOT NULL,
    password_hash VARCHAR(255),
    verified_at TIMESTAMPTZ,
    linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_used_at TIMESTAMPTZ,
    CONSTRAINT ck_auth_identities_provider CHECK (provider = 'LOCAL'),
    CONSTRAINT ck_auth_identities_local_password CHECK (provider <> 'LOCAL' OR password_hash IS NOT NULL),
    CONSTRAINT uq_auth_identities_provider_subject UNIQUE (provider, provider_subject),
    CONSTRAINT uq_auth_identities_user_provider UNIQUE (user_id, provider)
);

CREATE TABLE auth_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    transaction_token_hash VARCHAR(64) NOT NULL UNIQUE,
    provisional_user_id UUID,
    destination VARCHAR(320),
    username VARCHAR(50),
    password_hash VARCHAR(255),
    destination_hash VARCHAR(255),
    purpose VARCHAR(40) NOT NULL,
    secret_hash VARCHAR(255) NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_auth_challenges_purpose CHECK (purpose IN (
        'VERIFY_EMAIL', 'RESET_PASSWORD'
    )),
    CONSTRAINT ck_auth_challenges_attempts CHECK (attempts >= 0),
    CONSTRAINT ck_auth_challenges_expiry CHECK (expires_at > created_at),
    CONSTRAINT ck_auth_challenges_consumed CHECK (consumed_at IS NULL OR consumed_at >= created_at)
);

CREATE TABLE auth_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    CONSTRAINT ck_roles_code CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);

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
    CONSTRAINT ck_categories_sort_order CHECK (sort_order >= 0),
    CONSTRAINT uq_categories_parent_order UNIQUE NULLS NOT DISTINCT (parent_id, sort_order)
        DEFERRABLE INITIALLY DEFERRED
);

CREATE UNIQUE INDEX uq_categories_name ON categories (lower(name));
CREATE UNIQUE INDEX uq_categories_slug ON categories (lower(slug));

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
    ON role_assignments (user_id, role_id, scope_type, COALESCE(scope_category_id, '00000000-0000-0000-0000-000000000000'::uuid))
    WHERE revoked_at IS NULL;

CREATE TABLE tag_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    CONSTRAINT uq_tag_groups_order UNIQUE (sort_order) DEFERRABLE INITIALLY DEFERRED
);

CREATE UNIQUE INDEX uq_tag_groups_name ON tag_groups (lower(name));

CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES tag_groups(id) ON DELETE RESTRICT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_tags_name ON tags (lower(name));
CREATE UNIQUE INDEX uq_tags_slug ON tags (lower(slug));

CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_revision_id UUID,
    pending_revision_id UUID,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    entity_version BIGINT NOT NULL DEFAULT 0,
    CHECK (published_revision_id IS NULL OR pending_revision_id IS NULL
        OR published_revision_id <> pending_revision_id)
);

CREATE TABLE post_revisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id),
    title VARCHAR(300) NOT NULL,
    body JSONB NOT NULL,
    tag_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    spoiler BOOLEAN NOT NULL DEFAULT false,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REVIEWING', 'PUBLISHED', 'REJECTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    submitted_at TIMESTAMPTZ,
    reviewed_at TIMESTAMPTZ,
    reviewer_id UUID REFERENCES users(id),
    rejection_reason VARCHAR(2000),
    UNIQUE (id, post_id),
    CHECK (status = 'DRAFT' OR (submitted_at IS NOT NULL AND btrim(title) <> '')),
    CHECK (status <> 'DRAFT' OR reviewer_id IS NULL),
    CHECK (status NOT IN ('PUBLISHED', 'REJECTED') OR (reviewer_id IS NOT NULL AND reviewed_at IS NOT NULL)),
    CHECK (status <> 'REJECTED' OR (rejection_reason IS NOT NULL AND btrim(rejection_reason) <> '')),
    CHECK (status = 'REJECTED' OR rejection_reason IS NULL)
);

ALTER TABLE posts
    ADD CONSTRAINT fk_posts_public
        FOREIGN KEY (published_revision_id, id) REFERENCES post_revisions(id, post_id) DEFERRABLE INITIALLY DEFERRED,
    ADD CONSTRAINT fk_posts_pending
        FOREIGN KEY (pending_revision_id, id) REFERENCES post_revisions(id, post_id) DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE media_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id),
    object_key VARCHAR(1024) NOT NULL UNIQUE,
    mime_type VARCHAR(150) NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO roles (code) VALUES ('ADMIN'), ('MODERATOR');
