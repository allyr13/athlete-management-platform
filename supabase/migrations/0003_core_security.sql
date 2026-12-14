CREATE OR REPLACE FUNCTION core.is_organization_member(
    p_organization_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.organization_members AS om
        WHERE om.organization_id = p_organization_id
          AND om.user_id = auth.uid()
          AND om.is_active = TRUE
    );
$$;

CREATE OR REPLACE FUNCTION core.is_organization_admin(
    p_organization_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.organization_members AS om
        WHERE om.organization_id = p_organization_id
          AND om.user_id = auth.uid()
          AND om.role IN ('owner', 'admin')
          AND om.is_active = TRUE
    );
$$;

CREATE OR REPLACE FUNCTION core.is_organization_owner(
    p_organization_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.organization_members AS om
        WHERE om.organization_id = p_organization_id
          AND om.user_id = auth.uid()
          AND om.role = 'owner'
          AND om.is_active = TRUE
    );
$$;

REVOKE ALL ON FUNCTION
    core.is_organization_member(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    core.is_organization_admin(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    core.is_organization_owner(UUID)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
    core.is_organization_member(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    core.is_organization_admin(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    core.is_organization_owner(UUID)
TO authenticated;

CREATE POLICY "Users can view their own profile"
ON core.profiles
FOR SELECT
TO authenticated
USING (
    id = (SELECT auth.uid())
);


CREATE POLICY "Users can update their own profile"
ON core.profiles
FOR UPDATE
TO authenticated
USING (
    id = (SELECT auth.uid())
)
WITH CHECK (
    id = (SELECT auth.uid())
);

CREATE POLICY "Members can view their organizations"
ON core.organizations
FOR SELECT
TO authenticated
USING (
    core.is_organization_member(id)
);


CREATE POLICY "Admins can update their organizations"
ON core.organizations
FOR UPDATE
TO authenticated
USING (
    core.is_organization_admin(id)
)
WITH CHECK (
    core.is_organization_admin(id)
);

CREATE POLICY "Users can view authorized memberships"
ON core.organization_members
FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid())
    OR core.is_organization_admin(organization_id)
);

CREATE OR REPLACE FUNCTION core.create_organization(
    p_name TEXT,
    p_slug TEXT,
    p_organization_type TEXT,
    p_timezone TEXT DEFAULT 'America/Chicago'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID;
    v_organization_id UUID;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_name IS NULL OR trim(p_name) = '' THEN
        RAISE EXCEPTION 'Organization name is required';
    END IF;

    IF p_slug IS NULL
       OR p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN
        RAISE EXCEPTION 'Invalid organization slug';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_timezone_names
        WHERE name = p_timezone
    ) THEN
        RAISE EXCEPTION 'Invalid timezone';
    END IF;

    INSERT INTO core.organizations (
        name,
        slug,
        organization_type,
        timezone
    )
    VALUES (
        trim(p_name),
        p_slug,
        p_organization_type,
        p_timezone
    )
    RETURNING id INTO v_organization_id;

    INSERT INTO core.organization_members (
        organization_id,
        user_id,
        role
    )
    VALUES (
        v_organization_id,
        v_user_id,
        'owner'
    );

    RETURN v_organization_id;
END;
$$;


REVOKE ALL ON FUNCTION core.create_organization(
    TEXT, TEXT, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION core.create_organization(
    TEXT, TEXT, TEXT, TEXT
)
TO authenticated;

GRANT USAGE ON SCHEMA core
TO authenticated;

GRANT SELECT ON core.profiles
TO authenticated;

GRANT UPDATE (
    first_name,
    last_name,
    avatar_url
)
ON core.profiles
TO authenticated;


GRANT SELECT ON core.organizations
TO authenticated;

GRANT UPDATE (
    name,
    logo_url,
    timezone
)
ON core.organizations
TO authenticated;


GRANT SELECT ON core.organization_members
TO authenticated;