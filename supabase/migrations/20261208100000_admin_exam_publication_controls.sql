-- SpriteWorks — gestion administrateur de l'état de publication des examens.
begin;

create or replace function public.sw_admin_list_exams()
returns table (
  course_id text,
  title text,
  published boolean,
  question_count integer,
  duration_minutes integer,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if auth.uid() is null or not public.sw_is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  return query
    select e.course_id, e.title, e.published, e.question_count,
           e.duration_minutes, e.updated_at
    from public.exams e
    order by e.title;
end;
$function$;

create or replace function public.sw_admin_set_exam_published(
  p_course_id text,
  p_published boolean
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_exam public.exams%rowtype;
begin
  if auth.uid() is null or not public.sw_is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  if p_course_id is null or btrim(p_course_id) = '' or p_published is null then
    raise exception 'INVALID_ARGUMENT';
  end if;

  update public.exams
     set published = p_published,
         updated_at = now()
   where course_id = p_course_id
   returning * into v_exam;

  if not found then
    raise exception 'EXAM_NOT_FOUND';
  end if;

  return jsonb_build_object(
    'course_id', v_exam.course_id,
    'title', v_exam.title,
    'published', v_exam.published,
    'updated_at', v_exam.updated_at
  );
end;
$function$;

revoke all on function public.sw_admin_list_exams() from public, anon;
revoke all on function public.sw_admin_set_exam_published(text, boolean) from public, anon;
grant execute on function public.sw_admin_list_exams() to authenticated;
grant execute on function public.sw_admin_set_exam_published(text, boolean) to authenticated;

commit;
