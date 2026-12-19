import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function emailForTeacher(teacherId: number): string {
  return `teacher-${teacherId}@riviera2.example`;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") {
    return Response.json({ error: "Méthode non autorisée." }, { status: 405, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = request.headers.get("Authorization");
  if (!supabaseUrl || !anonKey || !serviceKey || !authorization) {
    return Response.json({ error: "Configuration ou session manquante." }, { status: 401, headers: corsHeaders });
  }

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerData, error: callerError } = await caller.auth.getUser();
  if (callerError || callerData.user?.app_metadata?.role !== "admin") {
    return Response.json({ error: "Action réservée à la Direction." }, { status: 403, headers: corsHeaders });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Données invalides." }, { status: 400, headers: corsHeaders });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Audit des comptes Auth professeurs (sans jamais exposer les mots de passe)
  if (body.action === "audit_status") {
    const [{ data: teachers, error: tErr }, { data: usersPage, error: uErr }] = await Promise.all([
      admin.from("teachers").select("id, name").order("id", { ascending: true }),
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);
    if (tErr || uErr) {
      return Response.json({ error: "Lecture des comptes impossible." }, { status: 500, headers: corsHeaders });
    }
    const usersByEmail = new Map((usersPage?.users ?? []).map((u) => [u.email?.toLowerCase(), u]));
    const statuses: Record<string, { hasAuth: boolean; roleMatch: boolean }> = {};
    for (const t of teachers ?? []) {
      const email = emailForTeacher(t.id).toLowerCase();
      const user = usersByEmail.get(email);
      statuses[String(t.id)] = {
        hasAuth: Boolean(user),
        roleMatch: Boolean(
          user &&
          user.app_metadata?.role === "teacher" &&
          Number(user.app_metadata?.teacher_id) === Number(t.id)
        ),
      };
    }
    return Response.json({ statuses }, { headers: corsHeaders });
  }

  // 2. Associer un compte Auth manquant ou réinitialiser le code d'accès d'un professeur existant
  if (body.action === "ensure_or_reset") {
    const teacherId = Number(body.teacher_id);
    const password = typeof body.access_code === "string" ? body.access_code : "";
    if (!Number.isInteger(teacherId) || teacherId <= 0 || password.length < 6) {
      return Response.json({ error: "Identifiant professeur ou code (6 caractères min.) invalide." }, { status: 400, headers: corsHeaders });
    }
    const { data: teacher, error: teacherErr } = await admin
      .from("teachers")
      .select("id, name, subjects, classes")
      .eq("id", teacherId)
      .maybeSingle();
    if (teacherErr || !teacher) {
      return Response.json({ error: "Fiche professeur introuvable." }, { status: 404, headers: corsHeaders });
    }

    const email = emailForTeacher(teacherId);
    const { data: usersPage, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listErr) {
      return Response.json({ error: "Lecture des comptes Auth impossible." }, { status: 500, headers: corsHeaders });
    }
    const existingUser = (usersPage?.users ?? []).find((u) => u.email?.toLowerCase() === email.toLowerCase());
    const appMetadata = { role: "teacher", teacher_id: teacherId, riviera_code_login: true };

    if (existingUser) {
      const { error: updErr } = await admin.auth.admin.updateUserById(existingUser.id, {
        password,
        email_confirm: true,
        app_metadata: appMetadata,
      });
      if (updErr) {
        return Response.json({ error: "Mise à jour du compte Auth impossible." }, { status: 500, headers: corsHeaders });
      }
      return Response.json({ teacher, mode: "updated" }, { headers: corsHeaders });
    }

    const { error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: appMetadata,
    });
    if (createErr) {
      return Response.json({ error: "Création du compte Auth impossible." }, { status: 500, headers: corsHeaders });
    }
    return Response.json({ teacher, mode: "created" }, { headers: corsHeaders });
  }

  // 3. Suppression synchronisée (Auth + Fiche)
  if (body.action === "delete") {
    const teacherId = Number(body.teacher_id);
    if (!Number.isInteger(teacherId) || teacherId <= 0) {
      return Response.json({ error: "Identifiant professeur invalide." }, { status: 400, headers: corsHeaders });
    }
    const email = emailForTeacher(teacherId);
    const { data: usersPage } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const authUser = (usersPage?.users ?? []).find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (authUser) {
      const { error: delAuthErr } = await admin.auth.admin.deleteUser(authUser.id);
      if (delAuthErr) {
        return Response.json({ error: "Suppression du compte Auth impossible." }, { status: 500, headers: corsHeaders });
      }
    }
    const { error: delDbErr } = await admin.from("teachers").delete().eq("id", teacherId);
    if (delDbErr) {
      return Response.json({ error: "Suppression de la fiche professeur impossible." }, { status: 500, headers: corsHeaders });
    }
    return Response.json({ deleted: teacherId }, { headers: corsHeaders });
  }

  // 4. Création d'un nouveau professeur + compte Auth automatique (sans doublon)
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const subjects = typeof body.subjects === "string" ? body.subjects.trim() : "";
  const classes = typeof body.classes === "string" ? body.classes.trim() : "";
  const password = typeof body.access_code === "string" ? body.access_code : "";
  if (!name || !password || password.length < 6 || name.length > 160 || subjects.length > 500 || classes.length > 500) {
    return Response.json({ error: "Nom, code de 6 caractères minimum, matières ou classes invalides." }, { status: 400, headers: corsHeaders });
  }

  const { data: existingDup } = await admin
    .from("teachers")
    .select("id")
    .ilike("name", name)
    .maybeSingle();
  if (existingDup) {
    return Response.json({ error: "Un professeur portant ce nom existe déjà." }, { status: 409, headers: corsHeaders });
  }

  const { data: teacher, error: insertError } = await admin
    .from("teachers")
    .insert({ name, subjects: subjects || "Général", classes: classes || "6e", access_code: null })
    .select("id, name, subjects, classes")
    .single();
  if (insertError || !teacher) {
    return Response.json({ error: "Création du professeur impossible." }, { status: 500, headers: corsHeaders });
  }

  const email = emailForTeacher(teacher.id);
  const appMetadata = { role: "teacher", teacher_id: teacher.id, riviera_code_login: true };
  const { data: usersPage } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const orphanAuth = (usersPage?.users ?? []).find((u) => u.email?.toLowerCase() === email.toLowerCase());

  let authError: unknown = null;
  if (orphanAuth) {
    const { error } = await admin.auth.admin.updateUserById(orphanAuth.id, {
      password,
      email_confirm: true,
      app_metadata: appMetadata,
    });
    authError = error;
  } else {
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: appMetadata,
    });
    authError = error;
  }

  if (authError) {
    await admin.from("teachers").delete().eq("id", teacher.id);
    return Response.json({ error: "Le compte Auth n’a pas pu être créé; la fiche ajoutée a été annulée." }, { status: 500, headers: corsHeaders });
  }

  return Response.json({ teacher }, { headers: corsHeaders });
});
