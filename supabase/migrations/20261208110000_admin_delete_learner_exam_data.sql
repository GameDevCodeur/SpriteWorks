-- Admin-only deletion of one learner's exam attempts, grades and certificates.
begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.sw_admin_search_exam_learners(p_query text)
returns table (
  user_id uuid,
  email text,
  display_name text,
  username text,
  exam_count bigint,
  certificate_count bigint
)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.sw_is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  if p_query is null or length(btrim(p_query)) < 2 then
    raise exception 'SEARCH_QUERY_TOO_SHORT';
  end if;

  return query
    select u.id,
           u.email::text,
           coalesce(nullif(btrim(p.display_name), ''), nullif(btrim(p.username), ''), u.email)::text,
           p.username,
           (select count(*) from public.exam_attempts a where a.user_id = u.id),
           (select count(*) from public.certificates c where c.user_id = u.id)
      from auth.users u
      left join public.profiles p on p.id = u.id
     where not exists (select 1 from public.sw_admins ad where ad.user_id = u.id)
       and u.id <> auth.uid()
       and (
         u.email ilike '%' || btrim(p_query) || '%'
         or coalesce(p.display_name, '') ilike '%' || btrim(p_query) || '%'
         or coalesce(p.username, '') ilike '%' || btrim(p_query) || '%'
       )
     order by coalesce(nullif(btrim(p.display_name), ''), nullif(btrim(p.username), ''), u.email)
     limit 50;
end;
$function$;

create or replace function private.sw_admin_delete_learner_exam_data(
  p_user_id uuid,
  p_confirm_email text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text;
  v_certificates bigint;
  v_attempts bigint;
begin
  if auth.uid() is null or not public.sw_is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  if p_user_id is null or p_confirm_email is null or btrim(p_confirm_email) = '' then
    raise exception 'INVALID_ARGUMENT';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'CANNOT_DELETE_SELF';
  end if;

  if exists (select 1 from public.sw_admins ad where ad.user_id = p_user_id) then
    raise exception 'CANNOT_DELETE_ADMIN_DATA';
  end if;

  select u.email into v_email
    from auth.users u
   where u.id = p_user_id
   for update;

  if not found then
    raise exception 'LEARNER_NOT_FOUND';
  end if;

  if lower(btrim(p_confirm_email)) <> lower(v_email) then
    raise exception 'CONFIRMATION_EMAIL_MISMATCH';
  end if;

  select count(*) into v_certificates
    from public.certificates c
   where c.user_id = p_user_id;

  select count(*) into v_attempts
    from public.exam_attempts a
   where a.user_id = p_user_id;

  delete from public.certificates where user_id = p_user_id;
  delete from public.exam_attempts where user_id = p_user_id;

  return jsonb_build_object(
    'user_id', p_user_id,
    'deleted_certificates', v_certificates,
    'deleted_attempts', v_attempts,
    'preserved_account', true,
    'preserved_course_progress', true
  );
end;
$function$;

revoke all on function private.sw_admin_search_exam_learners(text) from public, anon;
revoke all on function private.sw_admin_delete_learner_exam_data(uuid, text) from public, anon;
grant execute on function private.sw_admin_search_exam_learners(text) to authenticated;
grant execute on function private.sw_admin_delete_learner_exam_data(uuid, text) to authenticated;

create or replace function public.sw_admin_search_exam_learners(p_query text)
returns table (
  user_id uuid,
  email text,
  display_name text,
  username text,
  exam_count bigint,
  certificate_count bigint
)
language sql
security invoker
set search_path = ''
as $function$
  select * from private.sw_admin_search_exam_learners(p_query);
$function$;

create or replace function public.sw_admin_delete_learner_exam_data(
  p_user_id uuid,
  p_confirm_email text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.sw_admin_delete_learner_exam_data(p_user_id, p_confirm_email);
$function$;

revoke all on function public.sw_admin_search_exam_learners(text) from public, anon;
revoke all on function public.sw_admin_delete_learner_exam_data(uuid, text) from public, anon;
grant execute on function public.sw_admin_search_exam_learners(text) to authenticated;
grant execute on function public.sw_admin_delete_learner_exam_data(uuid, text) to authenticated;

commit;
