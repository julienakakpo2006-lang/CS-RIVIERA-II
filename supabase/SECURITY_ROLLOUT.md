# Mise en service sécurisée de RIVIERA II

Cette procédure couvre la sécurisation des données, la gestion des frais scolaires, la gestion des années scolaires (Option C), le journal des activités et la gestion complète des comptes professeurs. Elle préserve intégralement les données existantes et les codes actuels comme mots de passe Supabase Auth.

## État des migrations SQL (3 fichiers)

Les trois migrations suivantes sont présentes dans `supabase/migrations/` et doivent être exécutées dans cet ordre exact lors de la fenêtre de maintenance :

1. `migrations/20261122000100_secure_school_data.sql` — Verrouillage RLS, Auth Supabase pour Direction/Professeurs, garde de clôture des trimestres et validation 12h.
2. `migrations/20261123000100_tuition_management.sql` — Tables dédiées aux frais scolaires (`school_year_fees`, `student_fee_accounts`, `tuition_payments`, `tuition_audit_log`) et RPC sécurisées.
3. `migrations/20261203000100_school_years_audit_security.sql` — Tables `school_years`, `student_enrollments` (transition annuelle Option C avec conservation des matricules et rétro-remplissage `2026-2027`), `activity_logs`, colonne additive `school_year` sur les tables scolaires, contrainte `grades` par année scolaire, triggers d'année clôturée, `rename_teacher_safely` et isolation stricte `timetables` par professeur.

> **Important :** Ne pas publier le nouveau frontend sur Vercel avant d'avoir exécuté les migrations `1` et `2` (et idéalement `3`), car `20261122000100` supprime les anciennes fonctions RPC de connexion remplacées par Supabase Auth, et `20261203000100` met à jour la contrainte unique de `grades` pour les années multiples.

## Avant la fenêtre de mise à jour

1. Effectuer une sauvegarde complète de la base Supabase de production (Point-in-Time / Dump SQL) et télécharger une sauvegarde JSON depuis l'application.
2. Vérifier en lecture seule que le compte Direction (`direction@riviera2.example`) et tous les comptes professeurs (`teacher-<id>@riviera2.example`) existent dans `auth.users` avec les bons `raw_app_meta_data` (`role`, `teacher_id`). Ne pas afficher ni copier les mots de passe.
3. Confirmer que tous les codes d'accès actuels comportent au moins 6 caractères (minimum requis par Supabase Auth).
4. Tester réellement la connexion Direction et celle des professeurs avant d'appliquer `20261122000100_secure_school_data.sql`.
5. Vérifier dans Supabase que la fonction temporaire `provision-codes` et le secret `RIVIERA_BOOTSTRAP_SECRET` sont désactivés/supprimés une fois le provisionnement initial terminé.

## Pendant la fenêtre de maintenance (Ordre exact)

Dans le SQL Editor de production (`CS_RIVIERA_II`), vérifier d'abord si une migration a déjà été exécutée (par ex. présence de `public.school_year_fees` ou `public.school_years`), puis exécuter dans cet ordre :

1. `20261122000100_secure_school_data.sql` (en cas d'erreur sur les comptes manquants, sa transaction annule ses changements ; ne pas passer aux suivantes).
2. `20261123000100_tuition_management.sql`
3. `20261203000100_school_years_audit_security.sql`

Ensuite :

4. Déployer la fonction Edge mise à jour :
   ```bash
   supabase functions deploy create-teacher-account
   ```
   (`supabase/config.toml` impose `verify_jwt = true` ; cette fonction gère création, audit d'état Auth, réinitialisation/activation de code d'accès et suppression synchronisée.)
5. Ne **pas** redéployer `provision-codes`.
6. Publier le frontend mis à jour sur **Vercel** (`index.html`, `css/style.css`, `js/app.js`, `sw.js`, `manifest.json`, `assets/`). Le Service Worker (`riviera-scolaire-v11`) rafraîchira automatiquement le cache des clients.

## Vérifications SQL en lecture seule après migration

```sql
select
  (select count(*) from public.teachers where access_code is not null) as teacher_codes_remaining,
  (select count(*) from public.app_settings where key = 'admin_access_code' and value is not null) as admin_codes_remaining;

select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;

select 'students' as table_name, count(*) as row_count from public.students
union all select 'student_enrollments', count(*) from public.student_enrollments
union all select 'grades', count(*) from public.grades
union all select 'attendance', count(*) from public.attendance
union all select 'teachers', count(*) from public.teachers
union all select 'school_years', count(*) from public.school_years;
```

Résultats attendus : `teacher_codes_remaining = 0`, `admin_codes_remaining = 0`, `rowsecurity = true` sur toutes les tables `public`, `student_enrollments` initialisé avec les élèves `2026-2027`, et volumes de lignes identiques à la sauvegarde.
