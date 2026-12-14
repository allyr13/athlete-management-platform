CREATE TABLE core.sports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,

    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

CREATE TABLE core.positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    sport_id UUID NOT NULL
        REFERENCES core.sports(id)
        ON DELETE RESTRICT,

    name TEXT NOT NULL,
    abbreviation TEXT NOT NULL,

    description TEXT,

    sort_order INTEGER NOT NULL DEFAULT 0,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (sport_id, abbreviation),
    UNIQUE (sport_id, name),
    UNIQUE (id, sport_id),

    CHECK (sort_order >= 0)
);

INSERT INTO core.sports (name, slug)
VALUES
    ('Softball', 'softball'),
    ('Baseball', 'baseball'),
    ('Basketball', 'basketball'),
    ('Football', 'football'),
    ('Volleyball', 'volleyball'),
    ('Soccer', 'soccer'),
    ('Tennis', 'tennis'),
    ('Golf', 'golf'),
    ('Track and Field', 'track-and-field'),
    ('Cross Country', 'cross-country'),
    ('Swimming and Diving', 'swimming-and-diving'),
    ('Wrestling', 'wrestling'),
    ('Lacrosse', 'lacrosse'),
    ('Gymnastics', 'gymnastics')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO core.positions (
    sport_id,
    name,
    abbreviation,
    sort_order
)
SELECT
    s.id,
    p.name,
    p.abbreviation,
    p.sort_order
FROM core.sports AS s
CROSS JOIN (
    VALUES
        ('Pitcher', 'P', 1),
        ('Catcher', 'C', 2),
        ('First Base', '1B', 3),
        ('Second Base', '2B', 4),
        ('Third Base', '3B', 5),
        ('Shortstop', 'SS', 6),
        ('Left Field', 'LF', 7),
        ('Center Field', 'CF', 8),
        ('Right Field', 'RF', 9),
        ('Designated Player', 'DP', 10),
        ('Flex', 'FLEX', 11)
) AS p(name, abbreviation, sort_order)
WHERE s.slug = 'softball'
ON CONFLICT (sport_id, abbreviation) DO NOTHING;

INSERT INTO core.positions (
    sport_id,
    name,
    abbreviation,
    sort_order
)
SELECT
    s.id,
    p.name,
    p.abbreviation,
    p.sort_order
FROM core.sports AS s
CROSS JOIN (
    VALUES
        ('Pitcher', 'P', 1),
        ('Catcher', 'C', 2),
        ('First Base', '1B', 3),
        ('Second Base', '2B', 4),
        ('Third Base', '3B', 5),
        ('Shortstop', 'SS', 6),
        ('Left Field', 'LF', 7),
        ('Center Field', 'CF', 8),
        ('Right Field', 'RF', 9),
        ('Designated Hitter', 'DH', 10)
) AS p(name, abbreviation, sort_order)
WHERE s.slug = 'baseball'
ON CONFLICT (sport_id, abbreviation) DO NOTHING;

CREATE TRIGGER sports_updated_at
BEFORE UPDATE ON core.sports
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();


CREATE TRIGGER positions_updated_at
BEFORE UPDATE ON core.positions
FOR EACH ROW
EXECUTE FUNCTION core.set_updated_at();

ALTER TABLE core.sports
ENABLE ROW LEVEL SECURITY;

ALTER TABLE core.positions
ENABLE ROW LEVEL SECURITY;


CREATE POLICY "Authenticated users can view sports"
ON core.sports
FOR SELECT
TO authenticated
USING (TRUE);


CREATE POLICY "Authenticated users can view positions"
ON core.positions
FOR SELECT
TO authenticated
USING (TRUE);


REVOKE ALL ON core.sports, core.positions
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON core.sports
TO authenticated;

GRANT SELECT ON core.positions
TO authenticated;