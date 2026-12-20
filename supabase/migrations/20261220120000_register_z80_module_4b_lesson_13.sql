-- SpriteWorks — Enregistre les chapitre 13 (module 4) de la formation Assembleur Z80
-- dans le suivi Supabase. Migration additive et idempotente : aucune progression ni donnée
-- existante n'est modifiée. À appliquer après 20261220090000_register_z80_module_4a_lessons.sql.

do $$
begin
  if not exists (
    select 1 from public.courses
    where id = 'assembleur-z80-amstrad-cpc'
      and published = true and status = 'available'
  ) then
    raise exception 'La formation Assembleur Z80 est absente : appliquer d’abord la migration 20261218083000.';
  end if;
end;
$$;

insert into public.course_lessons (course_id, lesson_id, position)
values
  ('assembleur-z80-amstrad-cpc', 'chapitres/13-animation-synchronisation', 13)
on conflict (course_id, lesson_id) do nothing;

-- Vérifie les positions attendues sans supprimer ni déplacer d'éventuelles lignes.
do $$
begin
  if exists (
    select 1
    from (values
      ('chapitres/13-animation-synchronisation'::text, 13)
    ) as expected(lesson_id, position)
    left join public.course_lessons actual
      on actual.course_id = 'assembleur-z80-amstrad-cpc'
     and actual.lesson_id = expected.lesson_id
     and actual.position = expected.position
    where actual.lesson_id is null
  ) then
    raise exception 'Le catalogue Supabase Z80 ne contient pas les chapitre 13 aux positions attendues.';
  end if;
end;
$$;
