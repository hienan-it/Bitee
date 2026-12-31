-- Home cooking (ADR 015). A dish can be cooked when it has a recipe; eat_out says whether it is
-- also something to go out for. Existing dishes all stay "eat out".
ALTER TABLE dish ADD COLUMN eat_out BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE recipe (
    dish_id BIGINT PRIMARY KEY REFERENCES dish (id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('MAIN', 'SOUP', 'VEGETABLE', 'ONE_DISH')),
    servings_min SMALLINT NOT NULL CHECK (servings_min > 0),
    servings_max SMALLINT NOT NULL,
    minutes_min SMALLINT NOT NULL CHECK (minutes_min > 0),
    minutes_max SMALLINT NOT NULL,
    time_note VARCHAR(200),
    note VARCHAR(1000),
    source VARCHAR(300) NOT NULL,
    source_url VARCHAR(500),
    CHECK (servings_max >= servings_min),
    CHECK (minutes_max >= minutes_min)
);

CREATE TABLE recipe_ingredient (
    dish_id BIGINT NOT NULL REFERENCES recipe (dish_id) ON DELETE CASCADE,
    position SMALLINT NOT NULL CHECK (position > 0),
    name VARCHAR(200) NOT NULL,
    amount VARCHAR(100) NOT NULL,
    note VARCHAR(200),
    PRIMARY KEY (dish_id, position)
);

CREATE TABLE recipe_step (
    dish_id BIGINT NOT NULL REFERENCES recipe (dish_id) ON DELETE CASCADE,
    position SMALLINT NOT NULL CHECK (position > 0),
    title VARCHAR(200),
    instruction VARCHAR(2000) NOT NULL,
    PRIMARY KEY (dish_id, position)
);
