-- Test d'intégration du suivi Supabase pour Assembleur Z80.
-- À exécuter après la migration 20261218083000_register_z80_course_progress.sql.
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
begin
  if not exists (
    select 1 from public.courses
    where id = 'assembleur-z80-amstrad-cpc'
      and published = true
      and status = 'available'
  ) then
    raise exception 'Formation Z80 absente ou indisponible : appliquer la migration avant les tests.';
  end if;

  select count(*) into v_lesson_count
  from public.course_lessons
  where course_id = 'assembleur-z80-amstrad-cpc'
    and lesson_id in (
      'chapitres/01-binaire-hexadecimal-memoire',
      'chapitres/02-registres-ld-add',
      'chapitres/03-memoire-hl-texte'
    );

  if v_lesson_count <> 3 then
    raise exception 'Les trois chapitres Z80 ne sont pas déclarés correctement.';
  end if;

  -- Compte temporaire de test. La transaction globale le supprimera par rollback.
  insert into auth.users (
    id, aud, role, email, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data
  )
  values (
    v_user_id,
    'authenticated',
    'authenticated',
    'z80-progress-' || replace(v_user_id::text, '-', '') || '@example.invalid',
    now(),
    now(),
    '{}'::jsonb,
    '{}'::jsonb
  );

  perform set_config('request.jwt.claim.sub', v_user_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', v_user_id::text, 'role', 'authenticated', 'aud', 'authenticated')::text,
    true
  );

  -- La progression doit être calculée sur trois chapitres : 33 %%, 67 %%, puis 100 %%.
  v_pct := public.sw_set_lesson_completed(
    'assembleur-z80-amstrad-cpc',
    'chapitres/01-binaire-hexadecimal-memoire',
    true
  );
  if v_pct <> 33 then
    raise exception 'Après le chapitre 1, progression attendue : 33 %% ; reçue : %.', v_pct;
  end if;

  v_pct := public.sw_set_lesson_completed(
    'assembleur-z80-amstrad-cpc',
    'chapitres/02-registres-ld-add',
    true
  );
  if v_pct <> 67 then
    raise exception 'Après le chapitre 2, progression attendue : 67 %% ; reçue : %.', v_pct;
  end if;

  v_pct := public.sw_set_lesson_completed(
    'assembleur-z80-amstrad-cpc',
    'chapitres/03-memoire-hl-texte',
    true
  );
  if v_pct <> 100 then
    raise exception 'Après le chapitre 3, progression attendue : 100 %% ; reçue : %.', v_pct;
  end if;

  select progress_percent, completed_at, last_lesson_id
    into v_progress, v_completed_at, v_last_lesson
  from public.user_course_progress
  where user_id = v_user_id
    and course_id = 'assembleur-z80-amstrad-cpc';

  if v_progress <> 100 or v_completed_at is null
     or v_last_lesson <> 'chapitres/03-memoire-hl-texte' then
    raise exception 'La ligne user_course_progress ne reflète pas la validation complète du parcours.';
  end if;

  select count(*) into v_done_count
  from public.user_lesson_progress
  where user_id = v_user_id
    and course_id = 'assembleur-z80-amstrad-cpc'
    and completed_at is not null;

  if v_done_count <> 3 then
    raise exception 'Trois validations de chapitre attendues ; reçues : %.', v_done_count;
  end if;

  -- La synchronisation d'une progression locale déjà connue doit être idempotente.
  v_pct := public.sw_merge_completed_lessons(
    'assembleur-z80-amstrad-cpc',
    array[
      'chapitres/01-binaire-hexadecimal-memoire',
      'chapitres/02-registres-ld-add',
      'chapitres/03-memoire-hl-texte'
    ]::text[]
  );
  if v_pct <> 100 then
    raise exception 'La fusion d’une progression locale complète doit conserver 100 %% ; reçu : %.', v_pct;
  end if;

  select count(*) into v_done_count
  from public.user_lesson_progress
  where user_id = v_user_id
    and course_id = 'assembleur-z80-amstrad-cpc';

  if v_done_count <> 3 then
    raise exception 'La synchronisation répétée a créé des doublons ou perdu des chapitres.';
  end if;

  -- Une fonction RPC de validation doit être réservée aux comptes authentifiés.
  if not has_function_privilege(
    'authenticated',
    'public.sw_set_lesson_completed(text,text,boolean)',
    'EXECUTE'
  ) then
    raise exception 'Le rôle authenticated ne peut pas appeler sw_set_lesson_completed.';
  end if;

  if has_function_privilege(
    'anon',
    'public.sw_set_lesson_completed(text,text,boolean)',
    'EXECUTE'
  ) then
    raise exception 'Le rôle anon ne doit pas pouvoir appeler sw_set_lesson_completed.';
  end if;

  raise notice 'OK — catalogue, RPC, 33/67/100 %%, reprise et fusion idempotente.';
end;
$$;

rollback;
