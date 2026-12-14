CREATE TABLE patients (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name  TEXT NOT NULL,
    last_name   TEXT NOT NULL DEFAULT '',
    birth_date  TEXT,
    sex         TEXT CHECK (sex IN ('female', 'male', 'other')),
    phone       TEXT,
    email       TEXT,
    notes       TEXT,
    status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX idx_patients_status ON patients(status);
CREATE INDEX idx_patients_name ON patients(last_name, first_name);

CREATE TABLE conditions (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    name   TEXT NOT NULL UNIQUE,
    icon   TEXT NOT NULL,
    color  TEXT NOT NULL
);

CREATE TABLE patient_conditions (
    patient_id    INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    condition_id  INTEGER NOT NULL REFERENCES conditions(id) ON DELETE CASCADE,
    details       TEXT,
    PRIMARY KEY (patient_id, condition_id)
);

CREATE TABLE food_groups (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL UNIQUE
);

CREATE TABLE foods (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT NOT NULL,
    food_group_id  INTEGER REFERENCES food_groups(id) ON DELETE SET NULL,
    kcal           REAL NOT NULL DEFAULT 0,
    protein_g      REAL NOT NULL DEFAULT 0,
    fat_g          REAL NOT NULL DEFAULT 0,
    carbs_g        REAL NOT NULL DEFAULT 0,
    fiber_g        REAL NOT NULL DEFAULT 0,
    source         TEXT NOT NULL DEFAULT 'custom' CHECK (source IN ('bedca', 'custom'))
);
CREATE INDEX idx_foods_name ON foods(name);
CREATE INDEX idx_foods_group ON foods(food_group_id);

CREATE TABLE restrictions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id     INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    food_id        INTEGER REFERENCES foods(id) ON DELETE CASCADE,
    food_group_id  INTEGER REFERENCES food_groups(id) ON DELETE CASCADE,
    type           TEXT NOT NULL CHECK (type IN ('allergy', 'intolerance', 'dislike')),
    note           TEXT,
    CHECK ((food_id IS NULL) <> (food_group_id IS NULL))
);
CREATE INDEX idx_restrictions_patient ON restrictions(patient_id);

CREATE TABLE measurements (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id  INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    date        TEXT NOT NULL,
    weight_kg   REAL,
    height_cm   REAL,
    fat_pct     REAL,
    muscle_pct  REAL,
    notes       TEXT
);
CREATE INDEX idx_measurements_patient_date ON measurements(patient_id, date);

CREATE TABLE recipes (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    instructions  TEXT
);

CREATE TABLE recipe_ingredients (
    recipe_id  INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    food_id    INTEGER NOT NULL REFERENCES foods(id) ON DELETE RESTRICT,
    grams      REAL NOT NULL CHECK (grams > 0),
    PRIMARY KEY (recipe_id, food_id)
);

CREATE TABLE diets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id  INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    title       TEXT,
    start_date  TEXT NOT NULL,
    notes       TEXT,
    is_current  INTEGER NOT NULL DEFAULT 0 CHECK (is_current IN (0, 1))
);
CREATE INDEX idx_diets_patient ON diets(patient_id);
CREATE UNIQUE INDEX idx_diets_one_current ON diets(patient_id) WHERE is_current = 1;

CREATE TABLE diet_meals (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    diet_id   INTEGER NOT NULL REFERENCES diets(id) ON DELETE CASCADE,
    day       INTEGER NOT NULL CHECK (day BETWEEN 1 AND 7),
    position  INTEGER NOT NULL,
    name      TEXT NOT NULL
);
CREATE INDEX idx_diet_meals_diet ON diet_meals(diet_id, day, position);

CREATE TABLE diet_meal_items (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    diet_meal_id  INTEGER NOT NULL REFERENCES diet_meals(id) ON DELETE CASCADE,
    food_id       INTEGER REFERENCES foods(id) ON DELETE RESTRICT,
    recipe_id     INTEGER REFERENCES recipes(id) ON DELETE RESTRICT,
    grams         REAL NOT NULL CHECK (grams > 0),
    display_qty   TEXT,
    note          TEXT,
    CHECK ((food_id IS NULL) <> (recipe_id IS NULL))
);
CREATE INDEX idx_diet_meal_items_meal ON diet_meal_items(diet_meal_id);

CREATE TABLE appointments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id    INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    starts_at     TEXT NOT NULL,
    duration_min  INTEGER NOT NULL DEFAULT 30 CHECK (duration_min > 0),
    notes         TEXT
);
CREATE INDEX idx_appointments_starts_at ON appointments(starts_at);

CREATE TABLE settings (
    key    TEXT PRIMARY KEY,
    value  TEXT
);

INSERT INTO conditions (name, icon, color) VALUES
    ('Diabetes', '🩸', '#c0392b'),
    ('Embarazo', '🤰', '#8e44ad'),
    ('Hipertensión', '❤️', '#d35400'),
    ('Celiaquía', '🌾', '#b7950b');
