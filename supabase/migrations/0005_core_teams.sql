CREATE TABLE core.teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES core.organizations(id)
        ON DELETE RESTRICT,

    sport_id UUID NOT NULL
        REFERENCES core.sports(id)
        ON DELETE RESTRICT,

    name TEXT NOT NULL,
    slug TEXT NOT NULL,

    gender TEXT NOT NULL DEFAULT 'unspecified'
        CHECK (
            gender IN (
                'men',
                'women',
                'coed',
                'unspecified'
            )
        ),

    competition_level TEXT NOT NULL DEFAULT 'varsity'
        CHECK (
            competition_level IN (
                'varsity',
                'junior_varsity',
                'club',
                'recreational',
                'professional',
                'other'
            )
        ),

    logo_url TEXT,
    primary_color TEXT,
    secondary_color TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (organization_id, slug),
    UNIQUE (id, organization_id),
    UNIQUE (id, sport_id),

    CHECK (trim(name) <> ''),
    CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),

    CHECK (
        primary_color IS NULL
        OR primary_color ~ '^#[0-9A-Fa-f]{6}$'
    ),

    CHECK (
        secondary_color IS NULL
        OR secondary_color ~ '^#[0-9A-Fa-f]{6}$'
    )
);

CREATE INDEX teams_sport_id_idx
    ON core.teams(sport_id);

    CREATE TABLE core.team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    team_id UUID NOT NULL,

    organization_id UUID NOT NULL,

    user_id UUID NOT NULL,

    role TEXT NOT NULL DEFAULT 'viewer'
        CHECK (
            role IN (
                'head_coach',
                'assistant_coach',
                'graduate_assistant',
                'team_manager',
                'viewer'
            )
        ),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (team_id, organization_id)
        REFERENCES core.teams(id, organization_id)
        ON DELETE CASCADE,

    FOREIGN KEY (organization_id, user_id)
        REFERENCES core.organization_members(
            organization_id,
            user_id
        )
        ON DELETE CASCADE,

    UNIQUE (team_id, user_id)
);

CREATE INDEX team_members_user_id_idx
    ON core.team_members(user_id);

CREATE INDEX team_members_organization_user_idx
    ON core.team_members(organization_id, user_id);

    CREATE OR REPLACE FUNCTION core.can_access_team(
    p_team_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.teams AS t
        JOIN core.organizations AS o
            ON o.id = t.organization_id
        WHERE t.id = p_team_id
          AND t.is_active = TRUE
          AND o.is_active = TRUE
          AND (
              core.is_organization_admin(
                  t.organization_id
              )
              OR (
                  core.is_organization_member(
                      t.organization_id
                  )
                  AND EXISTS (
                      SELECT 1
                      FROM core.team_members AS tm
                      WHERE tm.team_id = t.id
                        AND tm.user_id = auth.uid()
                        AND tm.is_active = TRUE
                  )
              )
          )
    );
$$;

CREATE OR REPLACE FUNCTION core.can_manage_team(
    p_team_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.teams AS t
        WHERE t.id = p_team_id
          AND core.can_access_team(t.id)
          AND (
              core.is_organization_admin(
                  t.organization_id
              )
              OR EXISTS (
                  SELECT 1
                  FROM core.team_members AS tm
                  WHERE tm.team_id = t.id
                    AND tm.user_id = auth.uid()
                    AND tm.role = 'head_coach'
                    AND tm.is_active = TRUE
              )
          )
    );
$$;

CREATE OR REPLACE FUNCTION core.can_coach_team(
    p_team_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        core.can_access_team(p_team_id)
        AND (
            core.can_manage_team(p_team_id)
            OR EXISTS (
                SELECT 1
                FROM core.team_members AS tm
                WHERE tm.team_id = p_team_id
                  AND tm.user_id = auth.uid()
                  AND tm.role IN (
                      'head_coach',
                      'assistant_coach',
                      'graduate_assistant'
                  )
                  AND tm.is_active = TRUE
            )
        );
$$;

REVOKE ALL ON FUNCTION
    core.can_access_team(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    core.can_manage_team(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    core.can_coach_team(UUID)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
    core.can_access_team(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    core.can_manage_team(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    core.can_coach_team(UUID)
TO authenticated;

CREATE OR REPLACE FUNCTION core.create_team(
    p_organization_id UUID,
    p_sport_id UUID,
    p_name TEXT,
    p_slug TEXT,
    p_gender TEXT DEFAULT 'unspecified',
    p_competition_level TEXT DEFAULT 'varsity'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_team_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT core.is_organization_admin(
        p_organization_id
    ) THEN
        RAISE EXCEPTION 'Permission denied';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM core.organizations
        WHERE id = p_organization_id
          AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Organization is inactive or invalid';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM core.sports
        WHERE id = p_sport_id
          AND is_active = TRUE
    ) THEN
        RAISE EXCEPTION 'Invalid or inactive sport';
    END IF;

    INSERT INTO core.teams (
        organization_id,
        sport_id,
        name,
        slug,
        gender,
        competition_level
    )
    VALUES (
        p_organization_id,
        p_sport_id,
        trim(p_name),
        p_slug,
        p_gender,
        p_competition_level
    )
    RETURNING id INTO v_team_id;

    RETURN v_team_id;
END;
$$;


REVOKE ALL ON FUNCTION core.create_team(
    UUID, UUID, TEXT, TEXT, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION core.create_team(
    UUID, UUID, TEXT, TEXT, TEXT, TEXT
)
TO authenticated;

CREATE TRIGGER teams_updated_at
BEFORE UPDATE ON core.teams
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();


CREATE TRIGGER team_members_updated_at
BEFORE UPDATE ON core.team_members
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();

ALTER TABLE core.teams
ENABLE ROW LEVEL SECURITY;

ALTER TABLE core.team_members
ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view authorized teams"
ON core.teams
FOR SELECT
TO authenticated
USING (
    core.can_access_team(id)
);


CREATE POLICY "Managers can update teams"
ON core.teams
FOR UPDATE
TO authenticated
USING (
    core.can_manage_team(id)
)
WITH CHECK (
    core.can_manage_team(id)
);

CREATE POLICY "Users can view authorized team memberships"
ON core.team_members
FOR SELECT
TO authenticated
USING (
    core.can_access_team(team_id)
);

REVOKE ALL ON core.teams, core.team_members
FROM PUBLIC, anon, authenticated;


GRANT SELECT ON core.teams
TO authenticated;

GRANT UPDATE (
    name,
    logo_url,
    primary_color,
    secondary_color
)
ON core.teams
TO authenticated;


GRANT SELECT ON core.team_members
TO authenticated;