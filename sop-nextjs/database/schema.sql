-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- CLEAN SLATE (DROP IN ORDER)
-- ============================================================
DROP TABLE IF EXISTS contents CASCADE;
DROP TABLE IF EXISTS accelerators CASCADE;
DROP TABLE IF EXISTS entities CASCADE;
DROP TABLE IF EXISTS folders CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TYPE IF EXISTS accelerator_type_enum CASCADE;
DROP TYPE IF EXISTS user_role_enum CASCADE;
DROP TYPE IF EXISTS content_status_enum CASCADE;

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE user_role_enum AS ENUM ('admin', 'sme', 'reviewer');
CREATE TYPE accelerator_type_enum AS ENUM ('document', 'template', 'image', 'link', 'video');
CREATE TYPE content_status_enum AS ENUM ('draft', 'submitted', 'approved', 'rejected');

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role user_role_enum NOT NULL DEFAULT 'sme',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- FOLDERS
-- ============================================================
CREATE TABLE folders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    parent_folder_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ENTITIES (Roadmap / SOP tree nodes)
-- ============================================================
CREATE TABLE entities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    entity_type VARCHAR(100) NOT NULL DEFAULT 'entity',
    parent_id UUID REFERENCES entities(id) ON DELETE CASCADE,
    folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,
    has_overview BOOLEAN DEFAULT FALSE,
    has_accelerators BOOLEAN DEFAULT FALSE,
    overview_content TEXT,
    order_index INTEGER DEFAULT 0,
    created_by VARCHAR(100) DEFAULT 'system',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_entities_parent_id ON entities(parent_id);
CREATE INDEX idx_entities_parent_order ON entities(parent_id, order_index);
CREATE INDEX idx_entities_folder_id ON entities(folder_id);

-- ============================================================
-- ACCELERATORS
-- ============================================================
CREATE TABLE accelerators (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    accelerator_type accelerator_type_enum NOT NULL,
    url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_accelerators_entity_id ON accelerators(entity_id);

-- ============================================================
-- CONTENTS (SME-created content submitted for review)
-- ============================================================
CREATE TABLE contents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(500) NOT NULL,
    description TEXT,
    entity_id UUID REFERENCES entities(id) ON DELETE SET NULL,
    accelerator_id UUID REFERENCES accelerators(id) ON DELETE SET NULL,
    created_by_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status content_status_enum NOT NULL DEFAULT 'draft',
    reviewer_notes TEXT,
    file_url TEXT,
    file_name VARCHAR(500),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_contents_created_by ON contents(created_by_id);
CREATE INDEX idx_contents_reviewer ON contents(reviewer_id);
CREATE INDEX idx_contents_status ON contents(status);

-- ============================================================
-- AUTO-UPDATE TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_entities_updated_at
    BEFORE UPDATE ON entities
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_folders_updated_at
    BEFORE UPDATE ON folders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contents_updated_at
    BEFORE UPDATE ON contents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
