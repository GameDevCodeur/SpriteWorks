-- Test d'intégration du suivi Supabase pour Assembleur Z80.
-- À exécuter après les migrations 20261218083000_register_z80_course_progress.sql
-- et 20261219090000_register_z80_module_3_lessons.sql.
-- Toutes les écritures sont annulées à la fin : aucun compte ni progression ne persiste.

begin;

do $$
declare
  v_user_id uuid := gen_random_uuid();
  v_pct integer;
  v_progress integer;
  v_completed_at timestamptz;
  v_last_lesson text;
  v_lesson_count integer;
  v_done_count integer;
  v_lesson text;
  v_expected integer;
  v_index integer := 0;
  v_lessons text[] := array[
    'chapitres/01-binaire-hexadecimal-memoire',
    'chapitres/02-registres-ld-add',
    'chapitres/03-memoire-hl-texte',
    'chapitres/04-drapeaux-boucles',
    'chapitres/05-arithmetique-16-bits',
    'chapitres/06-logique-bits',
    'chapitres/07-pile-sous-programmes',
    'chapitres/08-firmware-texte-clavier',
    'chapitres/09-appeler-depuis-basic',
    'chapitres/10-ecran-modes-palette',
    'chapitres/11-sprite-mode-1',
    'chapitres/12-masque-ix',
    'chapitres/13-animation-synchronisation',
    'chapitres/14-clavier-joystick',
    'chapitres/15-projet-mini-jeu-debogage'
  ];
  v_total integer := array_length(v_lessons, 1);
begin
  if not exists (
    select 1 from public.courses
    where id = 'assembleur-z80-amstrad-cpc'
      and published = true and status = 'available'
  ) then
    raise exception 'Formation Z80 absente ou indisponible : appliquer la migration avant les tests.';
  end if;

  select count(*) into v_lesson_count
  from public.course_lessons
  where course_id = 'assembleur-z80-amstrad-cpc'
    and lesson_id = any(v_lessons);

  if v_lesson_count <> v_total then
    raise exception '% chapitres Z80 attendus dans le catalogue ; reçus : %.', v_total, v_lesson_count;
  end if;

  insert into auth.users (
    id, aud, role, email, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data
  )
  values (
    v_user_id, 'authenticated', 'authenticated',
    'z80-progress-' || replace(v_user_id::text, '-', '') || '@example.invalid',
    now(), now(), '{}'::jsonb, '{}'::jsonb
  );

  perform set_config('request.jwt.claim.sub', v_user_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', v_user_id::text, 'role', 'authenticated', 'aud', 'authenticated')::text,
    true
  );

  -- Progression arrondie sur les dix chapitres : 10, 20, 30… 100 %.
  foreach v_lesson in array v_lessons loop
    v_index := v_index + 1;
    v_expected := round(v_index * 100.0 / v_total)::integer;
    v_pct := public.sw_set_lesson_completed(
      'assembleur-z80-amstrad-cpc', v_lesson, true
    );
    if v_pct <> v_expected then
      raise exception 'Après le chapitre %, progression attendue : % %% ; reçue : % %%', v_index, v_expected, v_pct;
    end if;
  end loop;

  select progress_percent, completed_at, last_lesson_id
    into v_progress, v_completed_at, v_last_lesson
  from public.user_course_progress
  where user_id = v_user_id and course_id = 'assembleur-z80-amstrad-cpc';

  if v_progress <> 100 or v_completed_at is null
     or v_last_lesson <> v_lessons[v_total] then
    raise exception 'La ligne user_course_progress ne reflète pas la validation complète des dix chapitres.';
  end if;

  select count(*) into v_done_count
  from public.user_lesson_progress
  where user_id = v_user_id
    and course_id = 'assembleur-z80-amstrad-cpc'
    and completed_at is not null;

  if v_done_count <> v_total then
    raise exception '% validations de chapitre attendues ; reçues : %.', v_total, v_done_count;
  end if;

  v_pct := public.sw_merge_completed_lessons(
    'assembleur-z80-amstrad-cpc', v_lessons
  );
  if v_pct <> 100 then
    raise exception 'La fusion d’une progression locale complète doit conserver 100 %% ; reçu : %.', v_pct;
  end if;

  select count(*) into v_done_count
  from public.user_lesson_progress
  where user_id = v_user_id
    and course_id = 'assembleur-z80-amstrad-cpc';

  if v_done_count <> v_total then
    raise exception 'La synchronisation répétée a créé des doublons ou perdu des chapitres.';
  end if;

  if not has_function_privilege(
    'authenticated',
    'public.sw_set_lesson_completed(text,text,boolean)', 'EXECUTE'
  ) then
    raise exception 'Le rôle authenticated ne peut pas appeler sw_set_lesson_completed.';
  end if;

  if has_function_privilege(
    'anon',
    'public.sw_set_lesson_completed(text,text,boolean)', 'EXECUTE'
  ) then
    raise exception 'Le rôle anon ne doit pas pouvoir appeler sw_set_lesson_completed.';
  end if;

  raise notice 'OK — dix chapitres, progression 10/20/…/100 %%, reprise et fusion idempotente.';
end;
$$;

rollback;
