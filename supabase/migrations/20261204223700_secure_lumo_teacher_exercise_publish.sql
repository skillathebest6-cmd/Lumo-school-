-- Harden exercise publishing: require an active teacher membership and reject NULL question arrays.
CREATE OR REPLACE FUNCTION public.publish_lumo_exercise(
  p_school_id uuid,
  p_title text,
  p_description text,
  p_class_label text,
  p_subject_label text,
  p_questions jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'private', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_exercise_id uuid;
  v_item jsonb;
  v_question_id uuid;
  v_position integer := 0;
  v_correct jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Connexion requise.';
  END IF;

  IF p_school_id IS NULL OR NOT private.has_active_school_license(p_school_id) THEN
    RAISE EXCEPTION 'Licence scolaire inactive.';
  END IF;

  IF NOT (
    private.has_school_role(p_school_id, ARRAY['school_admin']::public.school_role[])
    OR EXISTS (
      SELECT 1
      FROM public.teacher_assignments ta
      JOIN public.school_memberships sm
        ON sm.school_id = ta.school_id
       AND sm.user_id = ta.teacher_user_id
      WHERE ta.school_id = p_school_id
        AND ta.teacher_user_id = v_uid
        AND ta.class_label = p_class_label
        AND ta.subject_label = p_subject_label
        AND sm.role = 'teacher'::public.school_role
        AND sm.is_active = true
    )
  ) THEN
    RAISE EXCEPTION 'Vous ne pouvez publier que pour une classe et une matière qui vous sont attribuées dans un établissement où votre compte enseignant est actif.';
  END IF;

  IF char_length(trim(coalesce(p_title, ''))) < 3
     OR char_length(trim(coalesce(p_title, ''))) > 220
     OR nullif(trim(coalesce(p_class_label, '')), '') IS NULL
     OR nullif(trim(coalesce(p_subject_label, '')), '') IS NULL
     OR p_questions IS NULL
     OR jsonb_typeof(p_questions) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_questions) < 1
     OR jsonb_array_length(p_questions) > 40 THEN
    RAISE EXCEPTION 'Titre, classe, matière ou nombre de questions invalide.';
  END IF;

  INSERT INTO public.learning_exercises(
    school_id, title, description, class_label, subject_label, is_published, created_by
  )
  VALUES (
    p_school_id, trim(p_title), coalesce(trim(p_description), ''),
    trim(p_class_label), trim(p_subject_label), true, v_uid
  )
  RETURNING id INTO v_exercise_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_questions) LOOP
    v_position := v_position + 1;

    IF coalesce(v_item->>'question_type', '') NOT IN ('single_choice', 'true_false', 'short_text') THEN
      RAISE EXCEPTION 'Type de question invalide.';
    END IF;

    IF nullif(trim(v_item->>'prompt'), '') IS NULL
       OR nullif(trim(v_item->>'answer'), '') IS NULL THEN
      RAISE EXCEPTION 'Chaque question doit avoir une consigne et une réponse correcte.';
    END IF;

    IF v_item->>'question_type' = 'true_false' THEN
      IF lower(trim(v_item->>'answer')) NOT IN ('true', 'false') THEN
        RAISE EXCEPTION 'La réponse vrai/faux doit être true ou false.';
      END IF;
      v_correct := to_jsonb((v_item->>'answer')::boolean);
    ELSE
      v_correct := to_jsonb(v_item->>'answer');
    END IF;

    INSERT INTO public.learning_exercise_questions(
      exercise_id, prompt, question_type, options, points, position
    )
    VALUES (
      v_exercise_id,
      trim(v_item->>'prompt'),
      v_item->>'question_type',
      coalesce(v_item->'options', '[]'::jsonb),
      coalesce(nullif(v_item->>'points', '')::numeric, 1),
      v_position
    )
    RETURNING id INTO v_question_id;

    INSERT INTO private.learning_exercise_answer_keys(question_id, correct_answer, explanation)
    VALUES (v_question_id, v_correct, nullif(v_item->>'explanation', ''));
  END LOOP;

  RETURN v_exercise_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.publish_lumo_exercise(uuid, text, text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_lumo_exercise(uuid, text, text, text, text, jsonb) TO authenticated;