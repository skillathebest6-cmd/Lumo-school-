-- Keep exercise answer keys inaccessible to client roles.
-- SECURITY DEFINER grading/publishing RPCs run as postgres and retain trusted access.
ALTER TABLE private.learning_exercise_answer_keys ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.learning_exercise_answer_keys FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE private.learning_exercise_answer_keys IS
  'Private answer key storage. No client role has direct access; only trusted SECURITY DEFINER grading and publishing functions may access this table.';
