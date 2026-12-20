-- SpriteWorks Phase 2 — durcissement des tentatives d'examen.
-- Ne modifie aucune donnée existante. Les règles pédagogiques et les seuils restent inchangés.
begin;

-- Sérialise le démarrage pour éviter deux tentatives simultanées pour le même apprenant/cours.
create or replace function public.sw_start_exam(p_course text)
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare
  v_user uuid:=auth.uid();
  v_exam public.exams%rowtype;
  v_attempt public.exam_attempts%rowtype;
  v_ids uuid[];
  v_done integer;
  v_total integer;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED' using hint='Connexion requise.'; end if;
  if p_course is null or btrim(p_course)='' then raise exception 'COURSE_INVALID'; end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user::text||':'||p_course,0));

  select e.* into v_exam
  from public.exams e join public.courses c on c.id=e.course_id
  where e.course_id=p_course and e.published and c.published
    and c.status='available' and c.certifiable;
  if not found then raise exception 'EXAM_UNAVAILABLE' using hint='Aucun examen ouvert pour cette formation.'; end if;

  if exists(select 1 from public.certificates where user_id=v_user and course_id=p_course and revoked_at is null) then
    raise exception 'ALREADY_CERTIFIED' using hint='Vous possédez déjà ce certificat.';
  end if;

  select * into v_attempt from public.exam_attempts
  where user_id=v_user and course_id=p_course and submitted_at is null and expires_at>now()
  order by started_at desc limit 1 for update;

  if not found then
    select done,total into v_done,v_total from public.sw_course_lessons_done(v_user,p_course);
    if v_total=0 or v_done<v_total then
      raise exception 'COURSE_NOT_COMPLETED'
        using hint=format('Terminez d’abord la formation : %s chapitre(s) validé(s) sur %s.',v_done,v_total);
    end if;
    if (select count(*) from public.exam_attempts
        where user_id=v_user and course_id=p_course and started_at>now()-interval '24 hours')
       >=v_exam.max_attempts_per_day then
      raise exception 'TOO_MANY_ATTEMPTS' using hint='Nombre maximal de tentatives atteint pour 24 heures.';
    end if;
    select array_agg(id order by random()) into v_ids
    from (select id from public.exam_questions where course_id=p_course and active
          order by random() limit v_exam.question_count) q;
    if coalesce(array_length(v_ids,1),0)<>v_exam.question_count then
      raise exception 'EXAM_NOT_READY' using hint='La banque de questions est incomplète.';
    end if;
    insert into public.exam_attempts(user_id,course_id,question_ids,expires_at)
    values(v_user,p_course,v_ids,now()+make_interval(mins=>v_exam.duration_minutes))
    returning * into v_attempt;
  end if;

  return json_build_object(
    'attempt_id',v_attempt.id,'expires_at',v_attempt.expires_at,
    'pass_percent',v_exam.pass_percent,'question_count',v_exam.question_count,
    'questions',(select json_agg(json_build_object('id',q.id,'prompt',q.prompt,'options',q.options) order by t.ord)
      from unnest(v_attempt.question_ids) with ordinality t(qid,ord)
      join public.exam_questions q on q.id=t.qid)
  );
end; $$;
revoke all on function public.sw_start_exam(text) from public,anon;
grant execute on function public.sw_start_exam(text) to authenticated;

-- Même verrou de démarrage pour l'examen CSS dédié.
create or replace function public.sw_start_css_exam(p_course text default 'css-en-profondeur')
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare
  v_user uuid:=auth.uid(); v_admin boolean; v_exam public.exams%rowtype;
  v_attempt public.exam_attempts%rowtype; v_ids uuid[]; v_done integer; v_total integer;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED' using hint='Connexion requise.'; end if;
  if p_course<>'css-en-profondeur' then raise exception 'COURSE_INVALID'; end if;
  v_admin:=public.sw_is_admin();
  perform pg_advisory_xact_lock(hashtextextended(v_user::text||':'||p_course,0));

  select e.* into v_exam from public.exams e join public.courses c on c.id=e.course_id
  where e.course_id=p_course and c.published and c.status='available' and (e.published or v_admin);
  if not found then raise exception 'EXAM_UNAVAILABLE' using hint='Examen indisponible.'; end if;
  if exists(select 1 from public.certificates where user_id=v_user and course_id=p_course and revoked_at is null) then
    raise exception 'ALREADY_CERTIFIED' using hint='Vous possédez déjà ce certificat.';
  end if;

  select * into v_attempt from public.exam_attempts
  where user_id=v_user and course_id=p_course and submitted_at is null and expires_at>now()
  order by started_at desc limit 1 for update;

  if not found then
    if not v_admin then
      select done,total into v_done,v_total from public.sw_course_lessons_done(v_user,p_course);
      if v_total=0 or v_done<v_total then
        raise exception 'COURSE_NOT_COMPLETED'
          using hint=format('Terminez les dix chapitres avant de commencer l’examen (%s/%s).',v_done,v_total);
      end if;
      if (select count(*) from public.exam_attempts
          where user_id=v_user and course_id=p_course and started_at>now()-interval '24 hours')
         >=v_exam.max_attempts_per_day then
        raise exception 'TOO_MANY_ATTEMPTS' using hint='Nombre maximal de tentatives atteint pour 24 heures.';
      end if;
    end if;
    select array_agg(id order by random()) into v_ids
    from (select id from public.exam_questions where course_id=p_course and active
          order by random() limit v_exam.question_count) q;
    if coalesce(array_length(v_ids,1),0)<>v_exam.question_count then
      raise exception 'EXAM_NOT_READY' using hint='La banque de questions est incomplète.';
    end if;
    insert into public.exam_attempts(user_id,course_id,question_ids,expires_at)
    values(v_user,p_course,v_ids,now()+make_interval(mins=>v_exam.duration_minutes))
    returning * into v_attempt;
  end if;

  return json_build_object(
    'attempt_id',v_attempt.id,'expires_at',v_attempt.expires_at,'pass_percent',v_exam.pass_percent,
    'question_count',v_exam.question_count,'draft_payload',v_attempt.draft_payload,
    'questions',(select json_agg(json_build_object('id',q.id,'prompt',q.prompt,'options',q.options) order by t.ord)
      from unnest(v_attempt.question_ids) with ordinality t(qid,ord)
      join public.exam_questions q on q.id=t.qid)
  );
end; $$;
revoke all on function public.sw_start_css_exam(text) from public,anon;
grant execute on function public.sw_start_css_exam(text) to authenticated;

-- Valide le contenu du brouillon CSS avant stockage.
create or replace function public.sw_save_css_exam_draft(p_attempt uuid,p_draft jsonb)
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare v_attempt public.exam_attempts%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_draft is null or jsonb_typeof(p_draft) is distinct from 'object' then
    raise exception 'DRAFT_INVALID' using hint='Brouillon incomplet ou invalide.';
  end if;
  if jsonb_typeof(p_draft->'answers') is distinct from 'array' then
    raise exception 'DRAFT_INVALID' using hint='Les réponses du QCM doivent former un tableau.';
  end if;
  if jsonb_array_length(p_draft->'answers')<>20 then
    raise exception 'DRAFT_INVALID' using hint='Les 20 réponses du QCM sont requises.';
  end if;
  if jsonb_typeof(p_draft->'analysis_answers') is distinct from 'array' then
    raise exception 'DRAFT_INVALID' using hint='Les réponses d’analyse doivent former un tableau.';
  end if;
  if jsonb_array_length(p_draft->'analysis_answers')<>5 then
    raise exception 'DRAFT_INVALID' using hint='Les cinq réponses d’analyse sont requises.';
  end if;
  if jsonb_typeof(p_draft->'css_submission') is distinct from 'string' then
    raise exception 'DRAFT_INVALID' using hint='La feuille CSS doit être du texte.';
  end if;
  if exists(select 1 from jsonb_array_elements(p_draft->'answers') a
            where jsonb_typeof(a) is distinct from 'number'
               or (a #>> '{}') !~ '^-1$|^[0-3]$') then
    raise exception 'ANSWERS_INVALID';
  end if;
  if exists(select 1 from jsonb_array_elements(p_draft->'analysis_answers') a
            where jsonb_typeof(a) is distinct from 'string'
               or length(a #>> '{}')>10000) then
    raise exception 'ANALYSIS_INVALID';
  end if;
  if length(p_draft->>'css_submission')>50000 then raise exception 'CSS_INVALID'; end if;

  select * into v_attempt from public.exam_attempts
  where id=p_attempt and user_id=auth.uid() and course_id='css-en-profondeur' for update;
  if not found then raise exception 'ATTEMPT_UNKNOWN'; end if;
  if v_attempt.submitted_at is not null then raise exception 'ALREADY_SUBMITTED'; end if;
  if now()>v_attempt.expires_at then raise exception 'ATTEMPT_EXPIRED'; end if;
  update public.exam_attempts set draft_payload=p_draft where id=p_attempt;
  return json_build_object('saved',true);
end; $$;
revoke all on function public.sw_save_css_exam_draft(uuid,jsonb) from public,anon;
grant execute on function public.sw_save_css_exam_draft(uuid,jsonb) to authenticated;

-- Vérifie les indices du QCM et les tailles des réponses avant même le traitement d'une copie expirée.
create or replace function public.sw_submit_exam(p_attempt uuid,p_answers integer[])
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare
  v_user uuid:=auth.uid(); v_attempt public.exam_attempts%rowtype;
  v_pass integer; v_total integer; v_correct integer; v_score integer;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED' using hint='Connexion requise.'; end if;
  select * into v_attempt from public.exam_attempts
  where id=p_attempt and user_id=v_user for update;
  if not found then raise exception 'ATTEMPT_UNKNOWN' using hint='Tentative introuvable.'; end if;
  if v_attempt.submitted_at is not null then raise exception 'ALREADY_SUBMITTED'; end if;

  v_total:=coalesce(array_length(v_attempt.question_ids,1),0);
  if v_total=0 or p_answers is null or coalesce(array_length(p_answers,1),0)<>v_total then
    raise exception 'ANSWERS_INVALID' using hint='Le nombre de réponses ne correspond pas aux questions.';
  end if;
  if exists(
    select 1
    from unnest(v_attempt.question_ids,p_answers) as t(qid,answer)
    join public.exam_questions q on q.id=t.qid
    where t.answer is null or t.answer < -1 or t.answer >= jsonb_array_length(q.options)
  ) then raise exception 'ANSWERS_INVALID' using hint='Un indice de réponse est invalide.'; end if;

  select pass_percent into v_pass from public.exams where course_id=v_attempt.course_id;
  if now()>v_attempt.expires_at+interval '1 minute' then
    update public.exam_attempts set submitted_at=now(),score=0,passed=false,answers=p_answers
    where id=p_attempt;
    return json_build_object('status','expired','score',0,'passed',false,
      'pass_percent',v_pass,'correct',0,'total',v_total);
  end if;

  select count(*) into v_correct
  from unnest(v_attempt.question_ids,p_answers) as t(qid,answer)
  join public.exam_questions q on q.id=t.qid where t.answer=q.correct_index;
  v_score:=round(v_correct*100.0/v_total)::integer;
  update public.exam_attempts set submitted_at=now(),answers=p_answers,score=v_score,passed=(v_score>=v_pass)
  where id=p_attempt;
  return json_build_object('status','graded','score',v_score,'passed',v_score>=v_pass,
    'pass_percent',v_pass,'correct',v_correct,'total',v_total);
end; $$;
revoke all on function public.sw_submit_exam(uuid,integer[]) from public,anon;
grant execute on function public.sw_submit_exam(uuid,integer[]) to authenticated;

-- Renforce la remise CSS : réponses obligatoires, indices valides et champs texte bornés.
create or replace function public.sw_submit_css_exam(
  p_attempt uuid,p_answers integer[],p_analysis_answers jsonb,p_css_submission text
)
returns json language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_attempt public.exam_attempts%rowtype;
  v_total integer; v_correct integer;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED' using hint='Connexion requise.'; end if;
  select * into v_attempt from public.exam_attempts
  where id=p_attempt and user_id=v_user and course_id='css-en-profondeur' for update;
  if not found then raise exception 'ATTEMPT_UNKNOWN' using hint='Tentative introuvable.'; end if;
  if v_attempt.submitted_at is not null then raise exception 'ALREADY_SUBMITTED'; end if;

  v_total:=coalesce(array_length(v_attempt.question_ids,1),0);
  if v_total<>20 or p_answers is null or coalesce(array_length(p_answers,1),0)<>v_total then
    raise exception 'ANSWERS_INVALID';
  end if;
  if exists(
    select 1 from unnest(v_attempt.question_ids,p_answers) as t(qid,answer)
    join public.exam_questions q on q.id=t.qid
    where t.answer is null or t.answer<0 or t.answer>=jsonb_array_length(q.options)
  ) then raise exception 'ANSWERS_INVALID'; end if;
  if p_analysis_answers is null or jsonb_typeof(p_analysis_answers) is distinct from 'array' then
    raise exception 'ANALYSIS_INVALID';
  end if;
  if jsonb_array_length(p_analysis_answers)<>5 then
    raise exception 'ANALYSIS_INVALID';
  end if;
  if exists(select 1 from jsonb_array_elements(p_analysis_answers) a
            where jsonb_typeof(a) is distinct from 'string'
               or length(a #>> '{}')>10000 or length(btrim(a #>> '{}'))=0) then
    raise exception 'ANALYSIS_INVALID';
  end if;
  if p_css_submission is null or length(btrim(p_css_submission))=0 or length(p_css_submission)>50000 then
    raise exception 'CSS_INVALID';
  end if;

  if now()>v_attempt.expires_at+interval '1 minute' then
    update public.exam_attempts set submitted_at=now(),answers=p_answers,
      analysis_answers=p_analysis_answers,css_submission=p_css_submission,
      qcm_correct_count=0,score=0,passed=false
    where id=p_attempt;
    return json_build_object('status','expired','score',0,'passed',false);
  end if;

  select count(*) into v_correct
  from unnest(v_attempt.question_ids,p_answers) t(qid,answer)
  join public.exam_questions q on q.id=t.qid where t.answer=q.correct_index;
  update public.exam_attempts set submitted_at=now(),answers=p_answers,
    analysis_answers=p_analysis_answers,css_submission=p_css_submission,
    qcm_correct_count=v_correct,score=round(v_correct*100.0/v_total)::integer,
    passed=null,analysis_score=null,practice_score=null,total_points=null,graded_at=null
  where id=p_attempt;
  return json_build_object('status','submitted','qcm_correct',v_correct,'qcm_total',v_total,
    'qcm_passed',v_correct>=16,'manual_grading_required',true);
end; $$;
revoke all on function public.sw_submit_css_exam(uuid,integer[],jsonb,text) from public,anon;
grant execute on function public.sw_submit_css_exam(uuid,integer[],jsonb,text) to authenticated;



-- Séquence la validation du barème pour éviter jsonb_array_length sur une valeur non-tableau.
create or replace function public.sw_grade_css_exam(
  p_attempt uuid,p_analysis_score smallint,p_practice_rubric jsonb,p_notes text default null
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
  if p_analysis_score is null or p_analysis_score not between 0 and 10 then
    raise exception 'GRADE_INVALID' using hint='La note d’analyse doit être comprise entre 0 et 10.';
  end if;
  if p_practice_rubric is null or jsonb_typeof(p_practice_rubric) is distinct from 'array' then
    raise exception 'GRADE_INVALID' using hint='Les cinq critères CSS doivent être transmis sous forme de tableau.';
  end if;
  if jsonb_array_length(p_practice_rubric)<>5 then
    raise exception 'GRADE_INVALID' using hint='Les cinq critères CSS sont requis.';
  end if;
  if exists(
    select 1 from jsonb_array_elements(p_practice_rubric) as item(value)
    where jsonb_typeof(item.value) is distinct from 'number'
       or (item.value #>> '{}') !~ '^[0-4]$'
  ) then
    raise exception 'GRADE_INVALID' using hint='Chaque critère CSS doit être noté de 0 à 4.';
  end if;

  select * into v_attempt from public.exam_attempts
  where id=p_attempt and course_id='css-en-profondeur' for update;
  if not found or v_attempt.submitted_at is null or v_attempt.qcm_correct_count is null then
    raise exception 'ATTEMPT_NOT_READY';
  end if;
  select sum((value #>> '{}')::integer) into v_practice
  from jsonb_array_elements(p_practice_rubric);
  v_total:=v_attempt.qcm_correct_count+p_analysis_score+v_practice;
  v_passed:=v_attempt.qcm_correct_count>=16 and v_total>=40;
  update public.exam_attempts
  set analysis_score=p_analysis_score,practice_score=v_practice,
      practice_rubric=p_practice_rubric,total_points=v_total,score=v_total*2,
      passed=v_passed,grading_notes=left(coalesce(p_notes,''),5000),graded_at=now()
  where id=p_attempt;
  return json_build_object('status','graded','qcm_correct',v_attempt.qcm_correct_count,
    'analysis_score',p_analysis_score,'practice_score',v_practice,
    'practice_rubric',p_practice_rubric,'total_points',v_total,
    'score_percent',v_total*2,'passed',v_passed);
end; $$;
revoke all on function public.sw_grade_css_exam(uuid,smallint,jsonb,text) from public,anon;
grant execute on function public.sw_grade_css_exam(uuid,smallint,jsonb,text) to authenticated;

commit;
