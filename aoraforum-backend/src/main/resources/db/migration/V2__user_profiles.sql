CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100) NOT NULL,
    bio VARCHAR(500),
    date_of_birth DATE,
    gender VARCHAR(20) NOT NULL DEFAULT 'UNDISCLOSED',
    avatar_media_id UUID UNIQUE REFERENCES media_assets(id) ON DELETE RESTRICT,
    CONSTRAINT ck_user_profiles_display_name CHECK (btrim(display_name) <> ''),
    CONSTRAINT ck_user_profiles_gender CHECK (gender IN ('MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED'))
);

INSERT INTO user_profiles (user_id, display_name)
SELECT id, username FROM users;
