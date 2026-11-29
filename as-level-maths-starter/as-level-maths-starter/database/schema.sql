-- A owns the schema. Coordinate field changes with B and update docs/API.md.
CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY NOT NULL,
    syllabus TEXT NOT NULL,
    category TEXT CHECK (category IN ('calculation', 'definition', 'explanation', 'scenario usage')),
    question TEXT NOT NULL,
    answer TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS questions_syllabus ON questions(syllabus);
