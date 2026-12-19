-- RIVIERA II security migration.
-- This migration preserves school records. It refuses to remove legacy codes
-- until every current account has a matching Supabase Auth identity.
begin;

do $$
declare
  missing_teacher_ids text;
begin
  if not exists (
    select 1 from auth.users u
    where lower(u.email) = 'direction@riviera2.example'
      and u.raw_app_meta_data ->> 'role' = 'admin'
  ) then
    raise exception 'Compte Auth Direction absent; ne pas verrouiller avant le provisionnement.';
  end if;

  select string_agg(t.id::text, ', ' order by t.id)
    into missing_teacher_ids
  from public.teachers t
  where not exists (
    select 1 from auth.users u
    where lower(u.email) = lower('teacher-' || t.id::text || '@riviera2.example')
      and u.raw_app_meta_data ->> 'role' = 'teacher'
      and u.raw_app_meta_data ->> 'teacher_id' = t.id::text
  );

  if missing_teacher_ids is not null then
    raise exception 'Comptes Auth manquants pour les professeurs: %', missing_teacher_ids;
  end if;
end;
$$;

-- Remove plaintext login codes only after the Auth account preflight succeeds.
update public.teachers set access_code = null where access_code is not null;
-- The legacy settings table requires a value for every row. The admin login
-- code is moving to Supabase Auth, so allow this obsolete setting to be empty.
alter table public.app_settings alter column value drop not null;
update public.app_settings
set value = null, updated_at = now()
where key = 'admin_access_code';

-- Auth metadata is set only by the server-side provisioning function.
create or replace function public.riviera_is_admin()
returns boolean
language sql stable
set search_path = pg_catalog
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
$$;

create or replace function public.riviera_is_teacher()
returns boolean
language sql stable
set search_path = pg_catalog
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'teacher', false)
$$;

create or replace function public.riviera_teacher_id()
returns integer
language sql stable
set search_path = pg_catalog
as $$
  select case
    when auth.jwt() -> 'app_metadata' ->> 'role' = 'teacher'
    then nullif(auth.jwt() -> 'app_metadata' ->> 'teacher_id', '')::integer
    else null
  end
$$;

create or replace function public.riviera_teacher_name()
returns text
language sql stable security definer
set search_path = pg_catalog
as $$
  select t.name from public.teachers t where t.id = public.riviera_teacher_id()
$$;

create or replace function public.riviera_teacher_has_class(p_class text)
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.teachers t
    cross join lateral unnest(string_to_array(coalesce(t.classes, ''), ',')) as assigned(value)
    where t.id = public.riviera_teacher_id()
      and btrim(assigned.value) = p_class
  )
$$;

create or replace function public.riviera_teacher_has_subject(p_subject text)
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.teachers t
    cross join lateral unnest(string_to_array(coalesce(t.subjects, ''), ',')) as assigned(value)
    where t.id = public.riviera_teacher_id()
      and btrim(assigned.value) = p_subject
  )
$$;

create or replace function public.riviera_teacher_can_access_student(p_matricule text)
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1 from public.students s
    where s.matricule = p_matricule
      and public.riviera_teacher_has_class(s.class_name)
  )
$$;

create or replace function public.riviera_teacher_owns_name(p_name text)
returns boolean
language sql stable security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1 from public.teachers t
    where t.id = public.riviera_teacher_id() and t.name = p_name
  )
$$;

-- Do not allow a closed trimester to be altered or deleted through direct SQL/API.
create or replace function public.check_trimester_not_closed()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
declare
  target_trimester text;
  is_closed boolean;
  old_trimester_closed boolean;
begin
  if tg_op = 'UPDATE' then
    select tc.closed into old_trimester_closed
    from public.trimesters_config tc
    where tc.name = old.trimester;

    if old_trimester_closed is distinct from false then
      raise exception 'Action refusée : le trimestre source "%" est clôturé ou absent de la configuration.', old.trimester;
    end if;
  end if;

  target_trimester := case when tg_op = 'DELETE' then old.trimester else new.trimester end;
  select tc.closed into is_closed
  from public.trimesters_config tc
  where tc.name = target_trimester;

  if is_closed is distinct from false then
    raise exception 'Action refusée : le trimestre "%" est clôturé ou absent de la configuration.', target_trimester;
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

-- A teacher may not approve or alter the content of their own evaluation request.
-- The only teacher-side transition is the existing automatic approval after 12h.
create or replace function public.riviera_guard_eval_request_update()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if auth.jwt() -> 'app_metadata' ->> 'role' = 'admin' then
    return new;
  end if;

  if auth.jwt() -> 'app_metadata' ->> 'role' is distinct from 'teacher' then
    raise exception 'Action refusée : rôle non autorisé.';
  end if;

  if (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status')
    or old.status <> 'EN_ATTENTE'
    or new.status <> 'AUTO_12H'
    or old.created_at is null
    or old.created_at > statement_timestamp() - interval '12 hours' then
    raise exception 'Action refusée : seule l’approbation automatique après 12 heures est autorisée.';
  end if;

  return new;
end;
$$;

-- The browser timer is not trusted: verify the source request in the database
-- before a teacher can add an automatic calendar evaluation.
create or replace function public.riviera_guard_auto_evaluation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if auth.jwt() -> 'app_metadata' ->> 'role' = 'admin' then
    return new;
  end if;

  if auth.jwt() -> 'app_metadata' ->> 'role' is distinct from 'teacher'
    or new.created_by is distinct from (public.riviera_teacher_name() || ' (Auto 12h)') then
    raise exception 'Action refusée : rôle ou identité de création invalide.';
  end if;

  -- Serialize retries for the same approved request. The next transaction sees
  -- the committed evaluation before it checks for a duplicate.
  perform 1
  from public.eval_requests r
  where r.teacher_name = public.riviera_teacher_name()
    and r.status = 'AUTO_12H'
    and r.created_at <= statement_timestamp() - interval '12 hours'
    and r.class_name = new.class_name
    and r.subject_name = new.subject_name
    and r.title = new.title
    and r.eval_date = new.eval_date
    and r.type = new.type
    and coalesce(r.instructions, '') = coalesce(new.instructions, '')
  order by r.id
  limit 1
  for update;
  if not found then
    raise exception 'Action refusée : aucune demande automatique éligible après 12 heures.';
  end if;

  if exists (
    select 1
    from public.evaluations e
    where e.created_by = new.created_by
      and e.class_name = new.class_name
      and e.subject_name = new.subject_name
      and e.title = new.title
      and e.eval_date = new.eval_date
      and e.type = new.type
      and coalesce(e.instructions, '') = coalesce(new.instructions, '')
  ) then
    raise exception 'Action refusée : cette évaluation automatique existe déjà.';
  end if;

  return new;
end;
$$;

create trigger trg_guard_eval_request_updates
before update on public.eval_requests
for each row execute function public.riviera_guard_eval_request_update();

create trigger trg_guard_auto_evaluations
before insert on public.evaluations
for each row execute function public.riviera_guard_auto_evaluation();

drop trigger if exists trg_prevent_grades_on_closed_trimester on public.grades;
create trigger trg_prevent_grades_on_closed_trimester
before insert or update or delete on public.grades
for each row execute function public.check_trimester_not_closed();

-- Remove every broad legacy policy before adding least-privilege policies.
do $$
declare
  p record;
begin
  for p in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'classes', 'subjects', 'teachers', 'students', 'grades', 'attendance',
        'eval_requests', 'derogations', 'evaluations', 'timetables',
        'announcements', 'notifications', 'app_settings', 'trimesters_config'
      )
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end;
$$;

revoke all on public.classes, public.subjects, public.teachers, public.students,
  public.grades, public.attendance, public.eval_requests, public.derogations,
  public.evaluations, public.timetables, public.announcements,
  public.notifications, public.app_settings, public.trimesters_config
  from public, anon, authenticated;
drop function if exists public.verify_admin_login(text);
drop function if exists public.verify_teacher_login(integer, text);
drop function if exists public.change_admin_password(text, text);
drop function if exists public.change_teacher_password(integer, text, text);

grant select on public.classes, public.subjects, public.students, public.grades,
  public.attendance, public.eval_requests, public.derogations, public.evaluations,
  public.timetables, public.announcements, public.notifications,
  public.app_settings, public.trimesters_config to authenticated;
grant insert, update, delete on public.classes, public.subjects, public.students,
  public.grades, public.attendance, public.eval_requests, public.derogations,
  public.evaluations, public.timetables, public.announcements,
  public.app_settings, public.trimesters_config to authenticated;
grant insert on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

-- The browser may show the staff selector, but cannot read any login code.
grant select (id, name) on public.teachers to anon;
grant select (id, name, subjects, classes) on public.teachers to authenticated;
grant update (name, subjects, classes) on public.teachers to authenticated;
grant delete on public.teachers to authenticated;

-- Limit sequence privileges to sequences owned by these application tables.
do $$
declare
  seq record;
begin
  for seq in
    select sn.nspname as schema_name, s.relname as sequence_name
    from pg_class s
    join pg_namespace sn on sn.oid = s.relnamespace
    join pg_depend d on d.objid = s.oid and d.deptype in ('a', 'i')
    join pg_class t on t.oid = d.refobjid
    join pg_namespace tn on tn.oid = t.relnamespace
    where s.relkind = 'S'
      and sn.nspname = 'public'
      and tn.nspname = 'public'
      and t.relname in (
        'classes', 'subjects', 'teachers', 'students', 'grades', 'attendance',
        'eval_requests', 'derogations', 'evaluations', 'timetables',
        'announcements', 'notifications', 'app_settings', 'trimesters_config'
      )
  loop
    execute format(
      'revoke all on sequence %I.%I from public, anon, authenticated',
      seq.schema_name, seq.sequence_name
    );
    execute format(
      'grant usage, select on sequence %I.%I to authenticated',
      seq.schema_name, seq.sequence_name
    );
  end loop;
end;
$$;

do $$
declare
  t text;
  tables text[] := array[
    'classes', 'subjects', 'teachers', 'students', 'grades', 'attendance',
    'eval_requests', 'derogations', 'evaluations', 'timetables',
    'announcements', 'notifications', 'app_settings', 'trimesters_config'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.riviera_is_admin()) with check (public.riviera_is_admin())',
      'riviera_admin_all_' || t, t
    );
  end loop;
end;
$$;

-- Public login directory: names and assignments only; no student or credential data.
create policy riviera_anon_teacher_directory
on public.teachers for select to anon using (true);
create policy riviera_auth_teacher_directory
on public.teachers for select to authenticated
using (public.riviera_is_admin() or public.riviera_is_teacher());

create policy riviera_teacher_read_classes
on public.classes for select to authenticated using (public.riviera_is_teacher());
create policy riviera_teacher_read_subjects
on public.subjects for select to authenticated using (public.riviera_is_teacher());
create policy riviera_teacher_read_students
on public.students for select to authenticated
using (public.riviera_teacher_has_class(class_name));

create policy riviera_teacher_read_grades
on public.grades for select to authenticated
using (public.riviera_teacher_can_access_student(student_matricule)
  and public.riviera_teacher_has_subject(subject_name));
create policy riviera_teacher_insert_grades
on public.grades for insert to authenticated
with check (public.riviera_teacher_owns_name(teacher_name)
  and public.riviera_teacher_can_access_student(student_matricule)
  and public.riviera_teacher_has_subject(subject_name));
create policy riviera_teacher_update_grades
on public.grades for update to authenticated
using (public.riviera_teacher_owns_name(teacher_name)
  and public.riviera_teacher_can_access_student(student_matricule)
  and public.riviera_teacher_has_subject(subject_name))
with check (public.riviera_teacher_owns_name(teacher_name)
  and public.riviera_teacher_can_access_student(student_matricule)
  and public.riviera_teacher_has_subject(subject_name));

create policy riviera_teacher_read_attendance
on public.attendance for select to authenticated
using (public.riviera_teacher_owns_name(recorded_by)
  and public.riviera_teacher_has_class(class_name));
create policy riviera_teacher_insert_attendance
on public.attendance for insert to authenticated
with check (public.riviera_teacher_owns_name(recorded_by)
  and public.riviera_teacher_has_class(class_name)
  and public.riviera_teacher_can_access_student(student_matricule));

create policy riviera_teacher_read_eval_requests
on public.eval_requests for select to authenticated
using (public.riviera_teacher_owns_name(teacher_name));
create policy riviera_teacher_insert_eval_requests
on public.eval_requests for insert to authenticated
with check (public.riviera_teacher_owns_name(teacher_name)
  and public.riviera_teacher_has_class(class_name)
  and public.riviera_teacher_has_subject(subject_name)
  and status = 'EN_ATTENTE'
  and created_at >= statement_timestamp() - interval '5 minutes'
  and created_at <= statement_timestamp() + interval '1 minute');
create policy riviera_teacher_update_eval_requests
on public.eval_requests for update to authenticated
using (public.riviera_teacher_owns_name(teacher_name))
with check (public.riviera_teacher_owns_name(teacher_name)
  and public.riviera_teacher_has_class(class_name)
  and public.riviera_teacher_has_subject(subject_name));

create policy riviera_teacher_read_derogations
on public.derogations for select to authenticated
using (public.riviera_teacher_owns_name(teacher_name));
create policy riviera_teacher_insert_derogations
on public.derogations for insert to authenticated
with check (public.riviera_teacher_owns_name(teacher_name)
  and public.riviera_teacher_has_class(class_name)
  and public.riviera_teacher_has_subject(subject_name));

create policy riviera_teacher_read_evaluations
on public.evaluations for select to authenticated
using (public.riviera_teacher_has_class(class_name)
  and public.riviera_teacher_has_subject(subject_name));
create policy riviera_teacher_insert_auto_evaluations
on public.evaluations for insert to authenticated
with check (created_by = public.riviera_teacher_name() || ' (Auto 12h)'
  and public.riviera_teacher_has_class(class_name)
  and public.riviera_teacher_has_subject(subject_name));
create policy riviera_teacher_read_timetables
on public.timetables for select to authenticated
using (public.riviera_teacher_owns_name(teacher_name)
  or public.riviera_teacher_has_class(class_name));
create policy riviera_school_read_announcements
on public.announcements for select to authenticated using (public.riviera_is_teacher());
create policy riviera_teacher_read_notifications
on public.notifications for select to authenticated
using (public.riviera_is_teacher() and recipient_role in ('TEACHER', 'ALL'));
create policy riviera_teacher_insert_admin_notification
on public.notifications for insert to authenticated
with check (recipient_role = 'ADMIN');
create policy riviera_teacher_update_notifications
on public.notifications for update to authenticated
using (recipient_role in ('TEACHER', 'ALL'))
with check (recipient_role in ('TEACHER', 'ALL'));
create policy riviera_teacher_read_public_setting
on public.app_settings for select to authenticated
using (public.riviera_is_teacher() and key = 'allow_prof_bulletin_print');
create policy riviera_teacher_read_trimesters
on public.trimesters_config for select to authenticated using (public.riviera_is_teacher());

-- New functions inherit PostgreSQL's default PUBLIC execute grant; close that
-- default explicitly before allowing authenticated clients to call the helpers.
revoke execute on function public.riviera_is_admin() from public, anon;
revoke execute on function public.riviera_is_teacher() from public, anon;
revoke execute on function public.riviera_teacher_id() from public, anon;
revoke execute on function public.riviera_teacher_name() from public, anon;
revoke execute on function public.riviera_teacher_has_class(text) from public, anon;
revoke execute on function public.riviera_teacher_has_subject(text) from public, anon;
revoke execute on function public.riviera_teacher_can_access_student(text) from public, anon;
revoke execute on function public.riviera_teacher_owns_name(text) from public, anon;
revoke execute on function public.check_trimester_not_closed() from public, anon, authenticated;
revoke execute on function public.riviera_guard_eval_request_update() from public, anon, authenticated;
revoke execute on function public.riviera_guard_auto_evaluation() from public, anon, authenticated;

grant execute on function public.riviera_is_admin() to authenticated;
grant execute on function public.riviera_is_teacher() to authenticated;
grant execute on function public.riviera_teacher_id() to authenticated;
grant execute on function public.riviera_teacher_name() to authenticated;
grant execute on function public.riviera_teacher_has_class(text) to authenticated;
grant execute on function public.riviera_teacher_has_subject(text) to authenticated;
grant execute on function public.riviera_teacher_can_access_student(text) to authenticated;
grant execute on function public.riviera_teacher_owns_name(text) to authenticated;

commit;
