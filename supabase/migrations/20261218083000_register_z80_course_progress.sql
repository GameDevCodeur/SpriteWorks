-- SpriteWorks — Enregistre la formation Assembleur Z80 dans le suivi Supabase.
-- Migration additive et idempotente : aucune progression ni donnée existante n'est modifiée.

insert into public.courses (
  id, slug, title, description, level, category, duration_minutes,
  access_tier, published, status, certifiable
)
values (
  'assembleur-z80-amstrad-cpc',
  'assembleur-z80-amstrad-cpc',
  'Assembleur Z80 sur Amstrad CPC',
  'Apprenez le langage machine du processeur Z80 sur Amstrad CPC : binaire et hexadécimal, registres, mémoire, boucles, écran, puis un premier sprite. Simulateur intégré, sans installation.',
  'beginner', 'Programmation', 120, 'free', true, 'available', false
)
on conflict (id) do nothing;

-- Si un identifiant existe déjà avec une configuration incompatible, on arrête
-- la migration au lieu d'écraser silencieusement les informations présentes.
do $$
begin
  if not exists (
    select 1 from public.courses
    where id = 'assembleur-z80-amstrad-cpc'
      and slug = 'assembleur-z80-amstrad-cpc'
      and title = 'Assembleur Z80 sur Amstrad CPC'
      and published = true and status = 'available'
      and access_tier = 'free' and certifiable = false
  ) then
    raise exception 'La formation Assembleur Z80 existe avec des métadonnées incompatibles ; aucune donnée existante n’a été modifiée.';
  end if;
end;
$$;

-- Les sept chapitres doivent être connus du moteur de progression Supabase.
insert into public.course_lessons (course_id, lesson_id, position)
values
  ('assembleur-z80-amstrad-cpc', 'chapitres/01-binaire-hexadecimal-memoire', 1),
  ('assembleur-z80-amstrad-cpc', 'chapitres/02-registres-ld-add', 2),
  ('assembleur-z80-amstrad-cpc', 'chapitres/03-memoire-hl-texte', 3),
  ('assembleur-z80-amstrad-cpc', 'chapitres/04-drapeaux-boucles', 4),
  ('assembleur-z80-amstrad-cpc', 'chapitres/05-arithmetique-16-bits', 5),
  ('assembleur-z80-amstrad-cpc', 'chapitres/06-logique-bits', 6),
  ('assembleur-z80-amstrad-cpc', 'chapitres/07-pile-sous-programmes', 7)
on conflict (course_id, lesson_id) do nothing;

-- Vérifie les positions attendues sans supprimer ni déplacer d'éventuelles lignes.
do $$
begin
  if exists (
    select 1
    from (values
      ('chapitres/01-binaire-hexadecimal-memoire'::text, 1),
      ('chapitres/02-registres-ld-add'::text, 2),
      ('chapitres/03-memoire-hl-texte'::text, 3),
      ('chapitres/04-drapeaux-boucles'::text, 4),
      ('chapitres/05-arithmetique-16-bits'::text, 5),
      ('chapitres/06-logique-bits'::text, 6),
      ('chapitres/07-pile-sous-programmes'::text, 7)
    ) as expected(lesson_id, position)
    left join public.course_lessons actual
      on actual.course_id = 'assembleur-z80-amstrad-cpc'
     and actual.lesson_id = expected.lesson_id
     and actual.position = expected.position
    where actual.lesson_id is null
  ) then
    raise exception 'Le catalogue Supabase Z80 ne contient pas les sept chapitres aux positions attendues.';
  end if;
end;
$$;
