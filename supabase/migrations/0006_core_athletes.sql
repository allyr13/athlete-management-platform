CREATE TABLE core.athletes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL
        REFERENCES core.organizations(id)
        ON DELETE RESTRICT,

    user_id UUID
        REFERENCES core.profiles(id)
        ON DELETE SET NULL,

    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,

    preferred_name TEXT,
    email TEXT,
    avatar_url TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, organization_id),
    UNIQUE (organization_id, user_id),

    CHECK (trim(first_name) <> ''),
    CHECK (trim(last_name) <> '')
);

CREATE INDEX athletes_organization_id_idx
    ON core.athletes(organization_id);

CREATE INDEX athletes_user_id_idx
    ON core.athletes(user_id);

    CREATE TABLE core.team_athletes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    team_id UUID NOT NULL,
    athlete_id UUID NOT NULL,
    organization_id UUID NOT NULL,
    sport_id UUID NOT NULL,

    jersey_number TEXT,

    roster_status TEXT NOT NULL DEFAULT 'active'
        CHECK (
            roster_status IN (
                'active',
                'inactive',
                'redshirt',
                'graduated',
                'transferred',
                'removed'
            )
        ),

    joined_on DATE NOT NULL DEFAULT CURRENT_DATE,
    left_on DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (team_id, organization_id)
        REFERENCES core.teams(id, organization_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (team_id, sport_id)
        REFERENCES core.teams(id, sport_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (athlete_id, organization_id)
        REFERENCES core.athletes(id, organization_id)
        ON DELETE RESTRICT,

    UNIQUE (team_id, athlete_id),
    UNIQUE (id, sport_id),

    CHECK (
        left_on IS NULL
        OR left_on >= joined_on
    )
);

CREATE INDEX team_athletes_athlete_id_idx
    ON core.team_athletes(athlete_id);

CREATE INDEX team_athletes_team_status_idx
    ON core.team_athletes(team_id, roster_status);

    CREATE TABLE core.athlete_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    team_athlete_id UUID NOT NULL,
    position_id UUID NOT NULL,
    sport_id UUID NOT NULL,

    is_primary BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (team_athlete_id, sport_id)
        REFERENCES core.team_athletes(id, sport_id)
        ON DELETE CASCADE,

    FOREIGN KEY (position_id, sport_id)
        REFERENCES core.positions(id, sport_id)
        ON DELETE RESTRICT,

    UNIQUE (team_athlete_id, position_id)
);

CREATE UNIQUE INDEX athlete_positions_one_primary_idx
    ON core.athlete_positions(team_athlete_id)
    WHERE is_primary = TRUE;

CREATE INDEX athlete_positions_position_id_idx
    ON core.athlete_positions(position_id);

    CREATE OR REPLACE FUNCTION core.can_access_athlete(
    p_athlete_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.athletes AS a
        JOIN core.organizations AS o
            ON o.id = a.organization_id
        WHERE a.id = p_athlete_id
          AND o.is_active = TRUE
          AND (
              core.is_organization_admin(
                  a.organization_id
              )
              OR EXISTS (
                  SELECT 1
                  FROM core.team_athletes AS ta
                  WHERE ta.athlete_id = a.id
                    AND core.can_access_team(ta.team_id)
              )
          )
    );
$$;

CREATE OR REPLACE FUNCTION core.can_manage_team_athlete(
    p_team_athlete_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.team_athletes AS ta
        WHERE ta.id = p_team_athlete_id
          AND core.can_coach_team(ta.team_id)
    );
$$;

CREATE OR REPLACE FUNCTION core.can_access_team_athlete(
    p_team_athlete_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.team_athletes AS ta
        WHERE ta.id = p_team_athlete_id
          AND core.can_access_team(ta.team_id)
    );
$$;

REVOKE ALL ON FUNCTION
    core.can_access_athlete(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    core.can_manage_team_athlete(UUID)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
    core.can_access_team_athlete(UUID)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
    core.can_access_athlete(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    core.can_manage_team_athlete(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    core.can_access_team_athlete(UUID)
TO authenticated;

CREATE OR REPLACE FUNCTION core.create_athlete(
    p_team_id UUID,
    p_first_name TEXT,
    p_last_name TEXT,
    p_jersey_number TEXT DEFAULT NULL,
    p_email TEXT DEFAULT NULL,
    p_preferred_name TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_organization_id UUID;
    v_sport_id UUID;
    v_athlete_id UUID;
    v_team_athlete_id UUID;
BEGIN
    IF NOT core.can_coach_team(p_team_id) THEN
        RAISE EXCEPTION 'Permission denied';
    END IF;

    SELECT organization_id, sport_id
    INTO v_organization_id, v_sport_id
    FROM core.teams
    WHERE id = p_team_id;

    INSERT INTO core.athletes (
        organization_id,
        first_name,
        last_name,
        preferred_name,
        email
    )
    VALUES (
        v_organization_id,
        trim(p_first_name),
        trim(p_last_name),
        NULLIF(trim(p_preferred_name), ''),
        NULLIF(lower(trim(p_email)), '')
    )
    RETURNING id INTO v_athlete_id;

    INSERT INTO core.team_athletes (
        team_id,
        athlete_id,
        organization_id,
        sport_id,
        jersey_number
    )
    VALUES (
        p_team_id,
        v_athlete_id,
        v_organization_id,
        v_sport_id,
        NULLIF(trim(p_jersey_number), '')
    )
    RETURNING id INTO v_team_athlete_id;

    RETURN v_team_athlete_id;
END;
$$;


REVOKE ALL ON FUNCTION core.create_athlete(
    UUID, TEXT, TEXT, TEXT, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION core.create_athlete(
    UUID, TEXT, TEXT, TEXT, TEXT, TEXT
)
TO authenticated;

CREATE TRIGGER athletes_updated_at
BEFORE UPDATE ON core.athletes
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();


CREATE TRIGGER team_athletes_updated_at
BEFORE UPDATE ON core.team_athletes
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();


CREATE TRIGGER athlete_positions_updated_at
BEFORE UPDATE ON core.athlete_positions
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();

ALTER TABLE core.athletes
ENABLE ROW LEVEL SECURITY;

ALTER TABLE core.team_athletes
ENABLE ROW LEVEL SECURITY;

ALTER TABLE core.athlete_positions
ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view authorized athletes"
ON core.athletes
FOR SELECT
TO authenticated
USING (
    core.can_access_athlete(id)
);


CREATE POLICY "Organization admins can update athletes"
ON core.athletes
FOR UPDATE
TO authenticated
USING (
    core.is_organization_admin(organization_id)
)
WITH CHECK (
    core.is_organization_admin(organization_id)
);

CREATE POLICY "Users can view authorized rosters"
ON core.team_athletes
FOR SELECT
TO authenticated
USING (
    core.can_access_team(team_id)
);


CREATE POLICY "Coaches can update their rosters"
ON core.team_athletes
FOR UPDATE
TO authenticated
USING (
    core.can_coach_team(team_id)
)
WITH CHECK (
    core.can_coach_team(team_id)
);

CREATE POLICY "Users can view authorized athlete positions"
ON core.athlete_positions
FOR SELECT
TO authenticated
USING (
    core.can_access_team_athlete(team_athlete_id)
);


CREATE POLICY "Coaches can assign athlete positions"
ON core.athlete_positions
FOR INSERT
TO authenticated
WITH CHECK (
    core.can_manage_team_athlete(team_athlete_id)
);


CREATE POLICY "Coaches can update athlete positions"
ON core.athlete_positions
FOR UPDATE
TO authenticated
USING (
    core.can_manage_team_athlete(team_athlete_id)
)
WITH CHECK (
    core.can_manage_team_athlete(team_athlete_id)
);


CREATE POLICY "Coaches can remove athlete positions"
ON core.athlete_positions
FOR DELETE
TO authenticated
USING (
    core.can_manage_team_athlete(team_athlete_id)
);

REVOKE ALL ON
    core.athletes,
    core.team_athletes,
    core.athlete_positions
FROM PUBLIC, anon, authenticated;


GRANT SELECT ON core.athletes
TO authenticated;

GRANT UPDATE (
    first_name,
    last_name,
    preferred_name,
    email,
    avatar_url
)
ON core.athletes
TO authenticated;


GRANT SELECT ON core.team_athletes
TO authenticated;

GRANT UPDATE (
    jersey_number,
    roster_status,
    joined_on,
    left_on
)
ON core.team_athletes
TO authenticated;


GRANT SELECT ON core.athlete_positions
TO authenticated;

GRANT INSERT (
    team_athlete_id,
    position_id,
    sport_id,
    is_primary
)
ON core.athlete_positions
TO authenticated;

GRANT UPDATE (is_primary)
ON core.athlete_positions
TO authenticated;

GRANT DELETE ON core.athlete_positions
TO authenticated;