-- Add tsvector columns to searchable tables

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS search_vector tsvector;
ALTER TABLE "Lesson" ADD COLUMN IF NOT EXISTS search_vector tsvector;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS search_vector tsvector;
ALTER TABLE "Story" ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create or replace trigger functions to auto-update search_vector

CREATE OR REPLACE FUNCTION user_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english',
    coalesce(NEW.username, '') || ' ' ||
    coalesce(NEW."displayName", '') || ' ' ||
    coalesce(NEW.bio, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION lesson_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english',
    coalesce(NEW.title, '') || ' ' ||
    coalesce(NEW.description, '') || ' ' ||
    coalesce(NEW.content, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION course_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english',
    coalesce(NEW.title, '') || ' ' ||
    coalesce(NEW.description, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION story_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english',
    coalesce(NEW.title, '') || ' ' ||
    coalesce(NEW.description, '') || ' ' ||
    coalesce(NEW.content, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers

DROP TRIGGER IF EXISTS trg_user_search_vector ON "User";
CREATE TRIGGER trg_user_search_vector
  BEFORE INSERT OR UPDATE OF username, "displayName", bio
  ON "User"
  FOR EACH ROW
  EXECUTE FUNCTION user_search_vector_update();

DROP TRIGGER IF EXISTS trg_lesson_search_vector ON "Lesson";
CREATE TRIGGER trg_lesson_search_vector
  BEFORE INSERT OR UPDATE OF title, description, content
  ON "Lesson"
  FOR EACH ROW
  EXECUTE FUNCTION lesson_search_vector_update();

DROP TRIGGER IF EXISTS trg_course_search_vector ON "Course";
CREATE TRIGGER trg_course_search_vector
  BEFORE INSERT OR UPDATE OF title, description
  ON "Course"
  FOR EACH ROW
  EXECUTE FUNCTION course_search_vector_update();

DROP TRIGGER IF EXISTS trg_story_search_vector ON "Story";
CREATE TRIGGER trg_story_search_vector
  BEFORE INSERT OR UPDATE OF title, description, content
  ON "Story"
  FOR EACH ROW
  EXECUTE FUNCTION story_search_vector_update();

-- Create GIN indexes for fast full-text search

CREATE INDEX IF NOT EXISTS idx_user_search_vector ON "User" USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_lesson_search_vector ON "Lesson" USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_course_search_vector ON "Course" USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_story_search_vector ON "Story" USING GIN(search_vector);
