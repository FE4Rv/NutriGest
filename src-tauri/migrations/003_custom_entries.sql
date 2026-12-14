CREATE TABLE restrictions_new (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id     INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    food_id        INTEGER REFERENCES foods(id) ON DELETE CASCADE,
    food_group_id  INTEGER REFERENCES food_groups(id) ON DELETE CASCADE,
    custom_name    TEXT,
    type           TEXT NOT NULL CHECK (type IN ('allergy', 'intolerance', 'dislike')),
    note           TEXT,
    CHECK ((food_id IS NOT NULL) + (food_group_id IS NOT NULL) + (custom_name IS NOT NULL) = 1)
);
INSERT INTO restrictions_new (id, patient_id, food_id, food_group_id, type, note)
    SELECT id, patient_id, food_id, food_group_id, type, note FROM restrictions;
DROP TABLE restrictions;
ALTER TABLE restrictions_new RENAME TO restrictions;
CREATE INDEX idx_restrictions_patient ON restrictions(patient_id);

CREATE TABLE diet_meal_items_new (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    diet_meal_id  INTEGER NOT NULL REFERENCES diet_meals(id) ON DELETE CASCADE,
    food_id       INTEGER REFERENCES foods(id) ON DELETE RESTRICT,
    recipe_id     INTEGER REFERENCES recipes(id) ON DELETE RESTRICT,
    custom_name   TEXT,
    grams         REAL CHECK (grams IS NULL OR grams > 0),
    display_qty   TEXT,
    note          TEXT,
    CHECK ((food_id IS NOT NULL) + (recipe_id IS NOT NULL) + (custom_name IS NOT NULL) = 1),
    CHECK (custom_name IS NOT NULL OR grams IS NOT NULL)
);
INSERT INTO diet_meal_items_new (id, diet_meal_id, food_id, recipe_id, grams, display_qty, note)
    SELECT id, diet_meal_id, food_id, recipe_id, grams, display_qty, note FROM diet_meal_items;
DROP TABLE diet_meal_items;
ALTER TABLE diet_meal_items_new RENAME TO diet_meal_items;
CREATE INDEX idx_diet_meal_items_meal ON diet_meal_items(diet_meal_id);
