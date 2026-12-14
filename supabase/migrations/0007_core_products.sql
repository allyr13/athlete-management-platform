BEGIN;

-- =====================================================
-- 0007 CORE PRODUCTS
-- =====================================================

-- =====================================================
-- 1. PRODUCTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS core.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (trim(name) <> ''),
    CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);


-- =====================================================
-- 2. PRODUCT SPORT COMPATIBILITY
-- =====================================================

CREATE TABLE IF NOT EXISTS core.product_sports (
    product_id UUID NOT NULL
        REFERENCES core.products(id)
        ON DELETE RESTRICT,

    sport_id UUID NOT NULL
        REFERENCES core.sports(id)
        ON DELETE RESTRICT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (product_id, sport_id)
);

CREATE INDEX IF NOT EXISTS product_sports_sport_id_idx
    ON core.product_sports(sport_id);


-- =====================================================
-- 3. TEAM PRODUCT ACCESS
-- =====================================================

CREATE TABLE IF NOT EXISTS core.product_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    team_id UUID NOT NULL,
    product_id UUID NOT NULL,
    sport_id UUID NOT NULL,

    access_status TEXT NOT NULL DEFAULT 'active'
        CHECK (
            access_status IN (
                'trial',
                'active',
                'suspended',
                'expired',
                'cancelled'
            )
        ),

    starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (team_id, sport_id)
        REFERENCES core.teams(id, sport_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (product_id, sport_id)
        REFERENCES core.product_sports(
            product_id,
            sport_id
        )
        ON DELETE RESTRICT,

    UNIQUE (team_id, product_id),

    CHECK (
        expires_at IS NULL
        OR expires_at > starts_at
    ),

    CHECK (
        access_status <> 'trial'
        OR expires_at IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS product_access_product_id_idx
    ON core.product_access(product_id);

CREATE INDEX IF NOT EXISTS product_access_compatibility_idx
    ON core.product_access(product_id, sport_id);


-- =====================================================
-- 4. SEED PRODUCTS
-- =====================================================

INSERT INTO core.products (
    name,
    slug,
    description
)
VALUES
    (
        'SynQ',
        'synq',
        'Athletic scheduling and availability management'
    ),
    (
        'ImpaQt',
        'impaqt',
        'Athletic performance tracking and analytics'
    )
ON CONFLICT (slug) DO NOTHING;


-- =====================================================
-- 5. SYNQ SPORT COMPATIBILITY
-- =====================================================

-- SynQ supports every sport.

INSERT INTO core.product_sports (
    product_id,
    sport_id
)
SELECT
    p.id,
    s.id
FROM core.products AS p
CROSS JOIN core.sports AS s
WHERE p.slug = 'synq'
ON CONFLICT (product_id, sport_id) DO NOTHING;


-- Automatically support newly created sports in SynQ.

CREATE OR REPLACE FUNCTION core.enable_synq_for_new_sport()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO core.product_sports (
        product_id,
        sport_id
    )
    SELECT
        p.id,
        NEW.id
    FROM core.products AS p
    WHERE p.slug = 'synq'
    ON CONFLICT (product_id, sport_id)
    DO NOTHING;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION
    core.enable_synq_for_new_sport()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS enable_synq_for_new_sport
ON core.sports;

CREATE TRIGGER enable_synq_for_new_sport
AFTER INSERT ON core.sports
FOR EACH ROW
EXECUTE FUNCTION core.enable_synq_for_new_sport();


-- =====================================================
-- 6. IMPAQT SPORT COMPATIBILITY
-- =====================================================

-- ImpaQt currently supports softball only.

INSERT INTO core.product_sports (
    product_id,
    sport_id
)
SELECT
    p.id,
    s.id
FROM core.products AS p
CROSS JOIN core.sports AS s
WHERE p.slug = 'impaqt'
  AND s.slug = 'softball'
ON CONFLICT (product_id, sport_id) DO NOTHING;


-- =====================================================
-- 7. PRODUCT SECURITY FUNCTIONS
-- =====================================================

-- Check sport compatibility.

CREATE OR REPLACE FUNCTION core.is_product_supported(
    p_sport_id UUID,
    p_product_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM core.product_sports AS ps
        JOIN core.products AS p
            ON p.id = ps.product_id
        JOIN core.sports AS s
            ON s.id = ps.sport_id
        WHERE ps.sport_id = p_sport_id
          AND p.slug = p_product_slug
          AND ps.is_active = TRUE
          AND p.is_active = TRUE
          AND s.is_active = TRUE
    );
$$;


-- Check team product access.

CREATE OR REPLACE FUNCTION core.can_access_product(
    p_team_id UUID,
    p_product_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        core.can_access_team(p_team_id)
        AND EXISTS (
            SELECT 1
            FROM core.product_access AS pa
            JOIN core.products AS p
                ON p.id = pa.product_id
            WHERE pa.team_id = p_team_id
              AND p.slug = p_product_slug
              AND pa.access_status IN (
                  'active',
                  'trial'
              )
              AND pa.starts_at <= NOW()
              AND (
                  pa.expires_at IS NULL
                  OR pa.expires_at > NOW()
              )
              AND core.is_product_supported(
                  pa.sport_id,
                  p_product_slug
              )
        );
$$;


-- Check coaching permissions and product access.

CREATE OR REPLACE FUNCTION core.can_coach_product(
    p_team_id UUID,
    p_product_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        core.can_coach_team(p_team_id)
        AND core.can_access_product(
            p_team_id,
            p_product_slug
        );
$$;


-- Check management permissions and product access.

CREATE OR REPLACE FUNCTION core.can_manage_product(
    p_team_id UUID,
    p_product_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        core.can_manage_team(p_team_id)
        AND core.can_access_product(
            p_team_id,
            p_product_slug
        );
$$;


-- =====================================================
-- 8. FUNCTION PERMISSIONS
-- =====================================================

REVOKE ALL ON FUNCTION
    core.is_product_supported(UUID, TEXT),
    core.can_access_product(UUID, TEXT),
    core.can_coach_product(UUID, TEXT),
    core.can_manage_product(UUID, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    core.is_product_supported(UUID, TEXT),
    core.can_access_product(UUID, TEXT),
    core.can_coach_product(UUID, TEXT),
    core.can_manage_product(UUID, TEXT)
TO authenticated;


-- =====================================================
-- 9. AUTOMATIC TIMESTAMPS
-- =====================================================

DROP TRIGGER IF EXISTS products_updated_at
ON core.products;

CREATE TRIGGER products_updated_at
BEFORE UPDATE ON core.products
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();


DROP TRIGGER IF EXISTS product_sports_updated_at
ON core.product_sports;

CREATE TRIGGER product_sports_updated_at
BEFORE UPDATE ON core.product_sports
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();


DROP TRIGGER IF EXISTS product_access_updated_at
ON core.product_access;

CREATE TRIGGER product_access_updated_at
BEFORE UPDATE ON core.product_access
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();


-- =====================================================
-- 10. ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE core.products
ENABLE ROW LEVEL SECURITY;

ALTER TABLE core.product_sports
ENABLE ROW LEVEL SECURITY;

ALTER TABLE core.product_access
ENABLE ROW LEVEL SECURITY;


-- =====================================================
-- 11. SECURITY POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Users can view products"
ON core.products;

CREATE POLICY "Users can view products"
ON core.products
FOR SELECT
TO authenticated
USING (TRUE);


DROP POLICY IF EXISTS "Users can view product compatibility"
ON core.product_sports;

CREATE POLICY "Users can view product compatibility"
ON core.product_sports
FOR SELECT
TO authenticated
USING (TRUE);


DROP POLICY IF EXISTS
    "Users can view authorized team product access"
ON core.product_access;

CREATE POLICY "Users can view authorized team product access"
ON core.product_access
FOR SELECT
TO authenticated
USING (
    core.can_access_team(team_id)
);


-- =====================================================
-- 12. TABLE PERMISSIONS
-- =====================================================

REVOKE ALL ON
    core.products,
    core.product_sports,
    core.product_access
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON core.products
TO authenticated;

GRANT SELECT ON core.product_sports
TO authenticated;

GRANT SELECT ON core.product_access
TO authenticated;


-- =====================================================
-- 13. COMPLETE MIGRATION
-- =====================================================

COMMIT;