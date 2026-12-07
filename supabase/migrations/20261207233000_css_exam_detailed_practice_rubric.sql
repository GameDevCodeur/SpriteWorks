-- SpriteWorks — grille détaillée de correction CSS.
begin;

alter table public.exam_attempts
  add column if not exists practice_rubric jsonb;

-- Nouvelle signature : la note pratique est calculée côté serveur à partir des cinq critères.
create or replace function public.sw_grade_css_exam(
  p_attempt uuid,
  p_analysis_score smallint,
  p_practice_rubric jsonb,
  p_notes text default null
)
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare
  v_attempt public.exam_attempts%rowtype;
  v_total integer;
  v_practice integer;
  v_passed boolean;
begin
  if auth.uid() is null or not public.sw_is_admin() then
    raise exception 'ADMIN_REQUIRED' using hint='Correction réservée à un administrateur.';
  end if;
  if p_analysis_score is null or p_analysis_score not between 0 and 10
     or jsonb_typeof(p_practice_rubric) is distinct from 'array'
     or jsonb_array_length(p_practice_rubric) <> 5
     or exists (
       select 1
       from jsonb_array_elements(p_practice_rubric) as item(value)
       where jsonb_typeof(item.value) <> 'number'
          or (item.value #>> '{}') !~ '^[0-4]$'
     ) then
    raise exception 'GRADE_INVALID' using hint='La note d’analyse doit être comprise entre 0 et 10 et les cinq critères CSS entre 0 et 4.';
  end if;

  select * into v_attempt
  from public.exam_attempts
  where id=p_attempt and course_id='css-en-profondeur'
  for update;
  if not found or v_attempt.submitted_at is null or v_attempt.qcm_correct_count is null then
    raise exception 'ATTEMPT_NOT_READY';
  end if;

  select sum((value #>> '{}')::integer) into v_practice
  from jsonb_array_elements(p_practice_rubric);
  v_total := v_attempt.qcm_correct_count + p_analysis_score + v_practice;
  v_passed := v_attempt.qcm_correct_count >= 16 and v_total >= 40;

  update public.exam_attempts
  set analysis_score=p_analysis_score,
      practice_score=v_practice,
      practice_rubric=p_practice_rubric,
      total_points=v_total,
      score=v_total*2,
      passed=v_passed,
      grading_notes=left(coalesce(p_notes,''),5000),
      graded_at=now()
  where id=p_attempt;

  return json_build_object(
    'status','graded',
    'qcm_correct',v_attempt.qcm_correct_count,
    'analysis_score',p_analysis_score,
    'practice_score',v_practice,
    'practice_rubric',p_practice_rubric,
    'total_points',v_total,
    'score_percent',v_total*2,
    'passed',v_passed
  );
end; $$;
revoke all on function public.sw_grade_css_exam(uuid,smallint,jsonb,text) from public,anon;
grant execute on function public.sw_grade_css_exam(uuid,smallint,jsonb,text) to authenticated;

create or replace function public.sw_list_css_exam_submissions()
returns json language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null or not public.sw_is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;
  return coalesce((
    select json_agg(json_build_object(
      'attempt_id',a.id,'user_id',a.user_id,'started_at',a.started_at,
      'submitted_at',a.submitted_at,'expires_at',a.expires_at,
      'qcm_correct_count',a.qcm_correct_count,'analysis_answers',a.analysis_answers,
      'css_submission',a.css_submission,'analysis_score',a.analysis_score,
      'practice_score',a.practice_score,'practice_rubric',a.practice_rubric,
      'total_points',a.total_points,'passed',a.passed,'grading_notes',a.grading_notes
    ) order by a.submitted_at desc)
    from public.exam_attempts a
    where a.course_id='css-en-profondeur' and a.submitted_at is not null
  ),'[]'::json);
end; $$;
revoke all on function public.sw_list_css_exam_submissions() from public,anon;
grant execute on function public.sw_list_css_exam_submissions() to authenticated;

commit;
