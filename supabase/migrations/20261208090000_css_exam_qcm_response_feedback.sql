create or replace function public.sw_list_css_exam_submissions()
returns json
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if auth.uid() is null or not public.sw_is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  return coalesce((
    select json_agg(json_build_object(
      'attempt_id', a.id,
      'user_id', a.user_id,
      'started_at', a.started_at,
      'submitted_at', a.submitted_at,
      'expires_at', a.expires_at,
      'qcm_correct_count', a.qcm_correct_count,
      'qcm_responses', coalesce((
        select json_agg(json_build_object(
          'prompt', q.prompt,
          'options', q.options,
          'selected_index', a.answers[s.ordinality::integer],
          'correct_index', q.correct_index,
          'is_correct', a.answers[s.ordinality::integer] = q.correct_index,
          'explanation', q.explanation,
          'topic', q.topic,
          'chapter_slug', q.chapter_slug
        ) order by s.ordinality)
        from unnest(a.question_ids) with ordinality as s(question_id, ordinality)
        join public.exam_questions q on q.id = s.question_id
      ), '[]'::json),
      'analysis_answers', a.analysis_answers,
      'css_submission', a.css_submission,
      'analysis_score', a.analysis_score,
      'practice_score', a.practice_score,
      'practice_rubric', a.practice_rubric,
      'total_points', a.total_points,
      'passed', a.passed,
      'grading_notes', a.grading_notes
    ) order by a.submitted_at desc)
    from public.exam_attempts a
    where a.course_id = 'css-en-profondeur'
      and a.submitted_at is not null
  ), '[]'::json);
end;
$function$;
