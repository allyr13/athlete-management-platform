BEGIN;

-- =====================================================
-- 0008 CORE SECURITY HARDENING
-- =====================================================

-- 1. Restrict schema access.

REVOKE ALL ON SCHEMA core
FROM PUBLIC, anon;

GRANT USAGE ON SCHEMA core
TO authenticated;


-- 2. Remove anonymous table permissions.

REVOKE ALL PRIVILEGES
ON ALL TABLES IN SCHEMA core
FROM PUBLIC, anon;


-- 3. Remove anonymous function permissions.

REVOKE ALL PRIVILEGES
ON ALL FUNCTIONS IN SCHEMA core
FROM PUBLIC, anon;


-- 4. Explicitly restrict identity table permissions.

REVOKE ALL PRIVILEGES ON
    core.profiles,
    core.organizations,
    core.organization_members
FROM authenticated;


-- 5. Restore authorized identity table permissions.

GRANT SELECT ON
    core.profiles,
    core.organizations,
    core.organization_members
TO authenticated;

GRANT UPDATE (
    first_name,
    last_name,
    avatar_url
)
ON core.profiles
TO authenticated;

GRANT UPDATE (
    name,
    logo_url,
    timezone
)
ON core.organizations
TO authenticated;


-- 6. Protect internal trigger functions.

REVOKE ALL ON FUNCTION
    core.handle_new_user(),
    core.set_updated_at(),
    core.enable_synq_for_new_sport()
FROM PUBLIC, anon, authenticated;


-- 7. Establish secure defaults for future core tables.

ALTER DEFAULT PRIVILEGES IN SCHEMA core
REVOKE ALL ON TABLES
FROM PUBLIC, anon, authenticated;


-- 8. Establish secure defaults for future sequences.

ALTER DEFAULT PRIVILEGES IN SCHEMA core
REVOKE ALL ON SEQUENCES
FROM PUBLIC, anon, authenticated;


-- 9. Remove default public execution of future functions
-- created by the migration role.

ALTER DEFAULT PRIVILEGES
REVOKE EXECUTE ON FUNCTIONS
FROM PUBLIC;

ALTER DEFAULT PRIVILEGES IN SCHEMA core
REVOKE ALL ON FUNCTIONS
FROM PUBLIC, anon, authenticated;


-- =====================================================
-- COMPLETE MIGRATION
-- =====================================================

COMMIT;