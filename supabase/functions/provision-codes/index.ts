import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-riviera-bootstrap",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function safeEqual(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let mismatch = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    mismatch |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return mismatch === 0;
}

function emailForTeacher(id: number): string {
  return `teacher-${id}@riviera2.example`;
}

const adminEmail = "direction@riviera2.example";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return Response.json({ error: "Méthode non autorisée." }, { status: 405, headers: corsHeaders });
  }

  const bootstrapSecret = Deno.env.get("RIVIERA_BOOTSTRAP_SECRET");
  const providedSecret = request.headers.get("x-riviera-bootstrap") ?? "";
  if (!bootstrapSecret || !safeEqual(providedSecret, bootstrapSecret)) {
    return Response.json({ error: "Accès refusé." }, { status: 401, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = request.headers.get("Authorization");
  if (!supabaseUrl || !anonKey || !serviceKey || !authorization) {
    return Response.json({ error: "Configuration serveur incomplète." }, { status: 500, headers: corsHeaders });
  }

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: callerData, error: callerError } = await caller.auth.getUser();
  if (callerError || callerData.user?.app_metadata?.role !== "admin") {
    return Response.json({ error: "Action réservée à la Direction." }, { status: 403, headers: corsHeaders });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const [{ data: teachers, error: teachersError }, { data: setting, error: settingError }] = await Promise.all([
      admin.from("teachers").select("id, access_code").order("id"),
      admin.from("app_settings").select("value").eq("key", "admin_access_code").maybeSingle(),
    ]);
    if (teachersError) throw new Error(`Lecture des comptes professeurs impossible (${teachersError.code ?? "DB"}).`);
    if (settingError) throw new Error(`Lecture du compte Direction impossible (${settingError.code ?? "DB"}).`);
    if (!setting?.value || typeof setting.value !== "string") {
      throw new Error("Le code Direction n’est pas configuré.");
    }
    if (!Array.isArray(teachers) || teachers.length === 0) {
      throw new Error("Aucun compte professeur à provisionner.");
    }

    const { data: existingPage, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw new Error("Lecture des comptes Auth existants impossible.");
    const byEmail = new Map((existingPage.users ?? []).map((user) => [user.email?.toLowerCase(), user]));
    let created = 0;
    let linked = 0;
    const failures: number[] = [];

    const ensureAccount = async (email: string, password: string, appMetadata: Record<string, unknown>, teacherId?: number) => {
      const existing = byEmail.get(email.toLowerCase());
      const securedMetadata = { ...appMetadata, riviera_code_login: true };
      if (existing) {
        const needsInitialPassword = existing.app_metadata?.riviera_code_login !== true;
        if (needsInitialPassword && password.length < 6) {
          if (teacherId !== undefined) failures.push(teacherId);
          else throw new Error("Le code Direction est trop court pour créer un compte Auth.");
          return;
        }
        const { error } = await admin.auth.admin.updateUserById(existing.id, {
          app_metadata: securedMetadata,
          ...(needsInitialPassword ? { password } : {}),
        });
        if (error) {
          if (teacherId !== undefined) failures.push(teacherId);
          else throw new Error("Mise à jour du compte Direction impossible.");
          return;
        }
        linked += 1;
        return;
      }
      if (password.length < 6) {
        if (teacherId !== undefined) failures.push(teacherId);
        else throw new Error("Le code Direction est trop court pour créer un compte Auth.");
        return;
      }

      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: securedMetadata,
      });
      if (error || !data.user) {
        if (teacherId !== undefined) failures.push(teacherId);
        else throw new Error("Création du compte Direction impossible.");
        return;
      }
      created += 1;
      byEmail.set(email.toLowerCase(), data.user);
    };

    await ensureAccount(adminEmail, setting.value, { role: "admin" });
    for (const teacher of teachers) {
      if (!Number.isInteger(teacher.id)) {
        failures.push(teacher.id);
        continue;
      }
      const email = emailForTeacher(teacher.id);
      if (!byEmail.has(email.toLowerCase()) && !teacher.access_code) {
        failures.push(teacher.id);
        continue;
      }
      await ensureAccount(email, teacher.access_code ?? "", {
        role: "teacher",
        teacher_id: teacher.id,
      }, teacher.id);
    }

    return Response.json({
      created,
      linked,
      failed_teacher_ids: [...new Set(failures)],
      message: failures.length === 0
        ? "Comptes Auth provisionnés. Les codes existants restent les mots de passe."
        : "Certains comptes nécessitent une vérification avant de verrouiller les tables.",
    }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur interne.";
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
});
