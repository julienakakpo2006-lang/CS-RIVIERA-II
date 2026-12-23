
/* ==========================================================
   COMPLEXE SCOLAIRE RIVIERA II — MOTEUR D'APPLICATION V4.0
   Gestion Complète de l'Emploi du Temps + Temps Réel + Persistance
   ========================================================== */

const SUPABASE_URL = "https://crxcaaghkmhrpgoxkrar.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Uy1ohUaZeyKNhJixDUbOEw_X3BHv1UZ";

// 1. Initialisation sécurisée du client Supabase
let db = null;
try {
  if (window.supabase && typeof window.supabase.createClient === "function") {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (e) {
  console.warn("Client Supabase initialisé en mode sécurisé local :", e);
}

// 2. Constantes d'emploi du temps
const TIMETABLE_SLOTS = [
  "07:00 - 08:55",
  "09:00 - 10:55",
  "11:10 - 12:05",
  "14:30 - 16:25",
  "16:30 - 17:25"
];
const TIMETABLE_DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

// 3. État central réactif de l'établissement
const APP_STATE = {
  academicYear: "2026-2027",
  currentTrimester: "1er Trimestre",
  currentUser: null,
  isOnline: navigator.onLine,
  offlineQueue: JSON.parse(localStorage.getItem("riviera_offline_queue") || "[]"),
  trimestersConfig: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_trimesters");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [
      { id: 1, name: "1er Trimestre", start: "2026-09-15", end: "2026-12-18", closed: false },
      { id: 2, name: "2ème Trimestre", start: "2027-01-05", end: "2027-04-09", closed: false },
      { id: 3, name: "3ème Trimestre", start: "2027-04-20", end: "2027-07-02", closed: false }
    ];
  })(),
  classes: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_classes");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return ["6e", "5e", "4e", "3e"];
  })(),
  subjects: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_subjects");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [
      { name: "Français", coef: 4 },
      { name: "Mathématiques", coef: 4 },
      { name: "Anglais", coef: 3 },
      { name: "Histoire-Géographie", coef: 2 },
      { name: "SVT", coef: 2 },
      { name: "Physique-Chimie", coef: 2 },
      { name: "EPS", coef: 1 },
      { name: "Éducation civique", coef: 1 }
    ];
  })(),
  teachers: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_teachers");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [
      { id: 1, name: "M. Camara", subjects: "Mathématiques", classes: "6e" },
      { id: 2, name: "Mme Sow", subjects: "Français", classes: "6e" },
      { id: 3, name: "Mme Brown", subjects: "Anglais", classes: "6e" },
      { id: 4, name: "M. Diop", subjects: "Histoire-Géographie", classes: "6e" },
      { id: 5, name: "Mme Fall", subjects: "SVT", classes: "6e" },
      { id: 6, name: "M. Ndiaye", subjects: "Physique-Chimie", classes: "6e" },
      { id: 7, name: "M. Bah", subjects: "EPS", classes: "6e" },
      { id: 8, name: "Mme Sy", subjects: "Éducation civique", classes: "6e" }
    ];
  })(),
  students: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_students");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [
      { id: 1, matricule: "M2026001", lastName: "KONÉ", firstName: "Aminata", sex: "Féminin", dob: "12 mars 2014", pob: "Lomé", class: "6e", status: "Passant", decision: "Admis(e)" },
      { id: 2, matricule: "M2026002", lastName: "LAWSON", firstName: "Koffi", sex: "Masculin", dob: "05 juillet 2013", pob: "Aného", class: "6e", status: "Passant", decision: "Admis(e)" },
      { id: 3, matricule: "M2026003", lastName: "AGBOVI", firstName: "Akouvi", sex: "Féminin", dob: "18 septembre 2014", pob: "Kpalimé", class: "6e", status: "Passant", decision: "Admis(e)" },
      { id: 4, matricule: "M2026004", lastName: "MENSAH", firstName: "Kodjo", sex: "Masculin", dob: "22 janvier 2014", pob: "Lomé", class: "6e", status: "Passant", decision: "Admis(e)" },
      { id: 5, matricule: "M2026005", lastName: "ADOTEVI", firstName: "Mawuli", sex: "Masculin", dob: "14 août 2013", pob: "Tsévié", class: "6e", status: "Passant", decision: "Admis(e)" },
      { id: 6, matricule: "M2026006", lastName: "DOSSOU", firstName: "Enyonam", sex: "Féminin", dob: "30 novembre 2014", pob: "Lomé", class: "6e", status: "Passant", decision: "Admis(e)" }
    ];
  })(),
  timetables: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_timetables");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  // CHARGEMENT HORS-LIGNE INSTANTANÉ DE TOUTES LES NOTES
  grades: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_grades");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  // CHARGEMENT HORS-LIGNE INSTANTANÉ DES ABSENCES
  attendance: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_attendance");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  // CHARGEMENT HORS-LIGNE INSTANTANÉ DES ÉVALUATIONS
  evaluations: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_evaluations");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  // CHARGEMENT HORS-LIGNE INSTANTANÉ DES DÉROGATIONS
  derogations: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_derogations");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  evalRequests: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_eval_requests");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  announcements: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_announcements");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  notifications: (() => {
    try {
      const cached = localStorage.getItem("riviera_cached_notifications");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return [];
  })(),
  calendarDate: new Date(),
  sortAscending: true,
  teacherAuthStatuses: {},
  _raw: {
    students: [],
    enrollments: [],
    grades: [],
    attendance: [],
    evaluations: [],
    evalRequests: [],
    derogations: [],
    timetables: []
  }
};

// ==========================================================
// FONCTION MAÎTRESSE : RAFRAÎCHISSEMENT GLOBAL IMMÉDIAT
// ==========================================================
function isCurrentYearClosed(targetYear = APP_STATE.academicYear) {
  const years = getStoredSchoolYears();
  const match = years.find(y => y.label === targetYear);
  return Boolean(match?.is_closed);
}

function getStudentsForSchoolYear(schoolYear) {
  const enrollments = APP_STATE._raw?.enrollments || [];
  const rawStudents = APP_STATE._raw?.students || [];
  const yearEnrollments = enrollments.filter(e => e.school_year === schoolYear && e.status !== "Parti");
  if (yearEnrollments.length > 0) return yearEnrollments;
  const filteredRaw = rawStudents.filter(s => (s.school_year || "2026-2027") === schoolYear && s.status !== "Parti");
  if (filteredRaw.length > 0) return filteredRaw;
  // Si aucune inscription n'existe encore pour cette année (ex: nouvelle année vide), retourner []
  const hasAnyYearData = rawStudents.some(s => (s.school_year || "2026-2027") === schoolYear) || enrollments.some(e => e.school_year === schoolYear);
  return hasAnyYearData ? [] : (schoolYear === "2026-2027" ? rawStudents : []);
}

function applyAcademicYearFilter() {
  const yr = APP_STATE.academicYear || "2026-2027";
  const raw = APP_STATE._raw;
  if (!raw) return;

  if (raw.enrollments?.length || raw.students?.length) {
    APP_STATE.students = getStudentsForSchoolYear(yr);
  }
  const byYear = (arr) => (arr || []).filter(item => (item.school_year || "2026-2027") === yr);
  if (raw.grades?.length || yr !== "2026-2027") APP_STATE.grades = byYear(raw.grades);
  if (raw.attendance?.length || yr !== "2026-2027") APP_STATE.attendance = byYear(raw.attendance);
  if (raw.evaluations?.length || yr !== "2026-2027") APP_STATE.evaluations = byYear(raw.evaluations);
  if (raw.evalRequests?.length || yr !== "2026-2027") APP_STATE.evalRequests = byYear(raw.evalRequests);
  if (raw.derogations?.length || yr !== "2026-2027") APP_STATE.derogations = byYear(raw.derogations);
  if (raw.timetables?.length || yr !== "2026-2027") APP_STATE.timetables = byYear(raw.timetables);
}

function renderDashboardClassCounts() {
  const container = document.getElementById("dashboard-class-counts");
  if (!container) return;
  const classes = APP_STATE.classes || [];
  if (!classes.length) {
    container.innerHTML = `<p class="text-muted">Aucune classe active.</p>`;
    return;
  }
  container.innerHTML = classes.map(cls => {
    const count = APP_STATE.students.filter(s => s.class === cls).length;
    return `
      <div class="kpi-card">
        <h3>Classe ${escapeHTML(cls)}</h3>
        <p class="kpi-value">${count}</p>
        <span class="kpi-sub">${count > 1 ? "élèves inscrits" : "élève inscrit"}</span>
      </div>
    `;
  }).join("");
}

function refreshUI() {
  renderAllTables();
  renderCalendar();
  renderNotifications();
  populateAuthUserSelect();
  populateSelectDropdowns();
  populateBulletinStudentDropdown();
  renderAdminTimetable();
  refreshMeritResults();
  renderDashboardClassCounts();

  const kpiStd = document.getElementById("kpi-total-students");
  if (kpiStd) kpiStd.textContent = APP_STATE.students.length;
  const kpiTch = document.getElementById("kpi-total-teachers");
  if (kpiTch) kpiTch.textContent = APP_STATE.teachers.length;
  const kpiCls = document.getElementById("kpi-total-classes");
  if (kpiCls) kpiCls.textContent = APP_STATE.classes.length;
  const kpiClsSub = document.getElementById("kpi-classes-sub");
  if (kpiClsSub) kpiClsSub.textContent = APP_STATE.classes.join(", ") || "Aucune";

  if (APP_STATE.currentUser?.role === "teacher") {
    updateTeacherViews();
    renderTeacherTimetable();
  }
}

// ==========================================================
// INITIALISATION AU CHARGEMENT DU DOM
// ==========================================================
document.addEventListener("DOMContentLoaded", () => {
  setupNetworkListeners();
  setupAuthentication();
  setupPasswordVisibilityToggles();
  setupNavigation();
  setupSidebarToggle();
  setupGlobalModalCloses();
  setupActionMenusGlobalClose();
  setupExcelImport();
  setupInlineRowAdditions();
  setupStudentFilters();
  setupTeacherAssignmentsModal();
  setupCalendarSystem();
  setupTimetableSystem();
  setupTeacherGradeSection();
  setupTeacherEvaluationPrep();
  setupTeacherDerogations();
  setupTeacherAttendanceForm();
  setupPasswordModals();
  setupAnnouncementSystem();
  setupAdminGradesViewFilter();
  setupTrimesterSettings();
  setupBackupAndRestore();
  setupPrintButtons();
  setupBulletinFilters();
  setupMeritResults();
  setupTuitionManagement();
  setupReceiptModalHandlers();
  setupSchoolYearsManagement();
  setupActivityLog();
  setupAdminStats();
  setupNotificationSoundControls();
  setupPeriodicAutoBackup();

  detectActiveTrimester();
  initializeAuthenticationState();

  checkAuto12hEvaluations();
  setInterval(checkAuto12hEvaluations, 60000);
});

// ==========================================================
// RÉSEAU ET FILE HORS-LIGNE (SYNCHRONISATION COMPLÈTE)
// ==========================================================
let isFlushingQueue = false;
let supabaseAuthSubscription = null;

function lockAppAfterAuthLoss() {
  if (!APP_STATE.currentUser) return;
  if (realtimeChannel && db) {
    void db.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
  if (tuitionRealtimeChannel && db) {
    void db.removeChannel(tuitionRealtimeChannel);
    tuitionRealtimeChannel = null;
  }
  clearTimeout(tuitionRealtimeTimer);
  APP_STATE.currentUser = null;
  APP_STATE.classes = [];
  APP_STATE.subjects = [];
  APP_STATE.trimestersConfig = [];
  APP_STATE.teachers = APP_STATE.teachers.map(({ id, name }) => ({ id, name }));
  ["students", "grades", "attendance", "evaluations", "derogations", "evalRequests", "timetables", "announcements", "notifications"]
    .forEach(key => { APP_STATE[key] = []; });
  Object.keys(localStorage).filter(key => key.startsWith("riviera_cached_")).forEach(key => localStorage.removeItem(key));
  tuitionSetEmpty("Session Supabase fermée. Reconnectez-vous.");
  tuitionView.classes = [];
  tuitionView.historyAccountId = null;
  document.getElementById("form-tuition-fee")?.reset();
  document.getElementById("form-tuition-payment")?.reset();
  document.getElementById("modal-tuition-history")?.classList.add("d-none");
  document.getElementById("modal-tuition-edit-payment")?.classList.add("d-none");
  document.getElementById("tuition-history-body")?.replaceChildren();
  ["print-receipt-number", "print-receipt-date", "print-receipt-from", "print-receipt-class", "print-receipt-matricule", "print-receipt-sum-words", "print-receipt-reason", "print-receipt-method", "print-receipt-ref", "print-receipt-amount", "print-receipt-total", "print-receipt-balance", "print-receipt-receivedby"]
    .forEach(id => { const element = document.getElementById(id); if (element) element.textContent = ""; });
  document.getElementById("tuition-receipt-sheet")?.setAttribute("aria-hidden", "true");
  document.getElementById("view-auth")?.classList.remove("d-none");
  document.getElementById("app-layout")?.classList.add("d-none");
  const passwordInput = document.getElementById("login-password");
  if (passwordInput) passwordInput.value = "";
  const errorMsg = document.getElementById("auth-error-msg");
  if (errorMsg) errorMsg.textContent = "Session fermée ou expirée. Reconnectez-vous.";
  populateAuthUserSelect();
  refreshUI();
}

function monitorSupabaseAuthState() {
  if (!db || supabaseAuthSubscription) return;
  const { data } = db.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT") {
      if (APP_STATE.currentUser?.isOfflineSession && !navigator.onLine) return;
      setTimeout(lockAppAfterAuthLoss, 0);
    }
  });
  supabaseAuthSubscription = data?.subscription || null;
}

function ensureSupabaseClient() {
  if (!db && window.supabase && typeof window.supabase.createClient === "function") {
    try {
      db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (e) {}
  }
  monitorSupabaseAuthState();
  return db;
}

function setupNetworkListeners() {
  window.addEventListener("online", async () => {
    APP_STATE.isOnline = true;
    updateNetworkIndicator(true);
    ensureSupabaseClient();
    if (db && APP_STATE.currentUser) {
      try {
        const { data } = await db.auth.getSession();
        if (data?.session?.user) {
          APP_STATE.currentUser.isOfflineSession = false;
          updateNetworkIndicator(true);
          await flushOfflineQueue();
          await loadAllDataFromSupabase();
        } else if (APP_STATE.currentUser.isOfflineSession) {
          updateNetworkIndicator(true);
          if (APP_STATE.offlineQueue.length > 0) {
            alert("🌐 Internet est revenu. Pour synchroniser vos " + APP_STATE.offlineQueue.length + " opération(s) en attente avec le serveur, veuillez valider votre session en vous reconnectant.");
          }
        }
      } catch (e) {}
    }
  });
  window.addEventListener("offline", () => {
    APP_STATE.isOnline = false;
    updateNetworkIndicator(false);
  });

  // Permet de cliquer sur le badge "X en attente" pour forcer la synchro ou débloquer une erreur
  const queueBadge = document.getElementById("offline-queue-badge");
  if (queueBadge) {
    queueBadge.style.cursor = "pointer";
    queueBadge.addEventListener("click", () => {
      if (!navigator.onLine) {
        alert("Vous êtes actuellement hors ligne. La synchronisation se fera automatiquement dès le retour d'Internet.");
      } else {
        flushOfflineQueue(true);
      }
    });
  }

  updateNetworkIndicator(navigator.onLine);
}

function updateNetworkIndicator(online) {
  const badge = document.getElementById("sync-status-badge");
  const text = document.getElementById("sync-status-text");
  const queueBadge = document.getElementById("offline-queue-badge");

  if (!badge || !text) return;
  if (online && !APP_STATE.currentUser?.isOfflineSession) {
    badge.className = "sync-indicator online";
    text.textContent = "En direct";
    badge.title = "Connecté au cloud Supabase";
  } else if (online && APP_STATE.currentUser?.isOfflineSession) {
    badge.className = "sync-indicator offline";
    text.textContent = "Session locale (reconnecter)";
    badge.title = "Internet rétabli : session locale active en attente de validation serveur";
  } else {
    badge.className = "sync-indicator offline";
    text.textContent = APP_STATE.currentUser ? "Session hors ligne" : "Hors ligne";
    badge.title = "Mode hors ligne actif : vos données et modifications sont enregistrées localement";
  }

  if (queueBadge) {
    if (APP_STATE.offlineQueue.length > 0) {
      queueBadge.textContent = `${APP_STATE.offlineQueue.length} en attente`;
      queueBadge.classList.remove("d-none");
    } else {
      queueBadge.classList.add("d-none");
    }
  }
}

function getOfflineQueueDedupeKey(actionType, payload) {
  if (!payload) return null;
  if (actionType === "UPSERT_GRADE") return `UPSERT_GRADE:${payload.student_matricule}|${payload.subject_name}|${payload.trimester}|${payload.school_year || ""}`;
  if (actionType === "UPDATE_STUDENT") return `UPDATE_STUDENT:${payload.originalMatricule || payload.matricule}`;
  if (actionType === "UPDATE_TEACHER") return `UPDATE_TEACHER:${payload.id}`;
  if (actionType === "UPDATE_TIMETABLE") return `UPDATE_TIMETABLE:${payload.id}`;
  if (actionType === "UPSERT_TRIMESTER") return `UPSERT_TRIMESTER:${payload.id}`;
  if (actionType === "UPSERT_SETTING") return `UPSERT_SETTING:${payload.key}`;
  return null;
}

function queueOfflineAction(actionType, payload) {
  const owner = APP_STATE.currentUser
    ? `${APP_STATE.currentUser.role}:${APP_STATE.currentUser.id ?? "admin"}`
    : null;
  const dedupeKey = getOfflineQueueDedupeKey(actionType, payload);
  if (dedupeKey) {
    APP_STATE.offlineQueue = APP_STATE.offlineQueue.filter(
      existing => !(existing.owner === owner && getOfflineQueueDedupeKey(existing.actionType, existing.payload) === dedupeKey)
    );
  }
  const item = {
    id: Date.now() + "_" + Math.random().toString(36).substring(2, 9),
    actionType,
    payload,
    timestamp: Date.now(),
    owner
  };
  APP_STATE.offlineQueue.push(item);
  localStorage.setItem("riviera_offline_queue", JSON.stringify(APP_STATE.offlineQueue));
  updateNetworkIndicator(APP_STATE.isOnline);
}

async function flushOfflineQueue(isManualTrigger = false) {
  ensureSupabaseClient();
  if (isFlushingQueue || !db || !APP_STATE.currentUser || !navigator.onLine || APP_STATE.offlineQueue.length === 0) return;

  isFlushingQueue = true;
  // Ne pas vider la file immédiatement : on travaille sur une copie
  // pour garantir zéro perte de données si la connexion coupe en cours de route
  const queue = [...APP_STATE.offlineQueue];
  let syncedCount = 0;
  let lastErrorMsg = "";

  for (const item of queue) {
    const activeOwner = APP_STATE.currentUser
      ? `${APP_STATE.currentUser.role}:${APP_STATE.currentUser.id ?? "admin"}`
      : null;
    if (!item.owner || item.owner !== activeOwner) {
      lastErrorMsg = "Une action hors-ligne appartient à une autre session ou n’a pas d’identité vérifiable.";
      continue;
    }
    try {
      let reqError = null;

      // 1. NOTES
      if (item.actionType === "UPSERT_GRADE") {
        const gradePayload = { school_year: item.payload?.school_year || APP_STATE.academicYear, ...item.payload };
        let { error } = await db.from("grades").upsert(gradePayload, { onConflict: "student_matricule,subject_name,trimester,school_year" });
        if (error && /school_year|constraint|on conflict|column/i.test(error.message || "")) {
          const { school_year, ...legacyGrade } = gradePayload;
          ({ error } = await db.from("grades").upsert(legacyGrade, { onConflict: "student_matricule,subject_name,trimester" }));
        }
        reqError = error;
      }
      // 2. ABSENCES
      else if (item.actionType === "INSERT_ATTENDANCE") {
        let { error } = await db.from("attendance").insert([item.payload]);
        if (error && /school_year|column/i.test(error.message || "") && item.payload?.school_year) {
          const { school_year, ...legacyAtt } = item.payload;
          ({ error } = await db.from("attendance").insert([legacyAtt]));
        }
        reqError = error;
      }
      // 3. DÉROGATIONS
      else if (item.actionType === "INSERT_DEROG") {
        const { error } = await db.from("derogations").insert([item.payload]);
        reqError = error;
      } else if (item.actionType === "UPDATE_DEROG") {
        const { id, ...fields } = item.payload;
        const { error } = await db.from("derogations").update(fields).eq("id", id);
        reqError = error;
      }
      // 4. ÉVALUATIONS (DEMANDES & CALENDRIER)
      else if (item.actionType === "INSERT_EVAL") {
        const { error } = await db.from("eval_requests").insert([item.payload]);
        reqError = error;
      } else if (item.actionType === "UPDATE_EVAL_REQ") {
        const { id, ...fields } = item.payload;
        const { error } = await db.from("eval_requests").update(fields).eq("id", id);
        reqError = error;
      } else if (item.actionType === "INSERT_CALENDAR_EVAL") {
        const { error } = await db.from("evaluations").insert([item.payload]);
        reqError = error;
      } else if (item.actionType === "DELETE_CALENDAR_EVAL") {
        const { error } = await db.from("evaluations").delete().eq("id", item.payload.id);
        reqError = error;
      }
      // 5. ANNONCES & COMMUNIQUÉS
      else if (item.actionType === "INSERT_ANNOUNCEMENT") {
        const { error } = await db.from("announcements").insert([item.payload]);
        reqError = error;
      } else if (item.actionType === "DELETE_ANNOUNCEMENT") {
        const { error } = await db.from("announcements").delete().eq("id", item.payload.id);
        reqError = error;
      }
      // 6. ÉLÈVES
      else if (item.actionType === "INSERT_STUDENT") {
        let { error } = await db.from("students").insert([item.payload]);
        if (error && /school_year|column/i.test(error.message || "") && item.payload?.school_year) {
          const { school_year, ...legacyStd } = item.payload;
          ({ error } = await db.from("students").insert([legacyStd]));
        }
        if (error && error.message && error.message.includes("students_matricule_key")) {
          // Si le matricule existe déjà en base, considérer comme déjà synchronisé pour ne pas bloquer la file
          console.warn("ℹ️ Élève déjà présent dans Supabase (clé unique respectée) :", item.payload.matricule);
          reqError = null;
        } else {
          reqError = error;
        }
      } else if (item.actionType === "UPDATE_STUDENT") {
        const origMat = item.payload.originalMatricule || item.payload.matricule;
        const { originalMatricule, ...fields } = item.payload;
        const { data, error } = await db.from("students").update(fields).eq("matricule", origMat).select();
        reqError = error || (!data || data.length === 0 ? { message: `Élève introuvable dans Supabase (${origMat})` } : null);
      } else if (item.actionType === "DELETE_STUDENT") {
        const { error } = await db.from("students").delete().eq("matricule", item.payload.matricule);
        reqError = error;
      }
      // 7. PROFESSEURS
      else if (item.actionType === "INSERT_TEACHER") {
        const { error } = await db.from("teachers").insert([item.payload]);
        reqError = error;
      } else if (item.actionType === "UPDATE_TEACHER") {
        const { id, ...fields } = item.payload;
        const { data, error } = await db.from("teachers").update(fields).eq("id", id).select();
        reqError = error || (!data || data.length === 0 ? { message: `Professeur introuvable dans Supabase (id=${id})` } : null);
      } else if (item.actionType === "DELETE_TEACHER") {
        const { error } = await db.from("teachers").delete().eq("id", item.payload.id);
        reqError = error;
      }
      // 8. EMPLOIS DU TEMPS
      else if (item.actionType === "INSERT_TIMETABLE") {
        let { error } = await db.from("timetables").insert([item.payload]);
        if (error && /school_year|column/i.test(error.message || "") && item.payload?.school_year) {
          const { school_year, ...legacyTt } = item.payload;
          ({ error } = await db.from("timetables").insert([legacyTt]));
        }
        reqError = error;
      } else if (item.actionType === "UPDATE_TIMETABLE") {
        const { id, ...fields } = item.payload;
        let { error } = await db.from("timetables").update(fields).eq("id", id);
        if (error && /school_year|column/i.test(error.message || "") && fields?.school_year) {
          const { school_year, ...legacyTt } = fields;
          ({ error } = await db.from("timetables").update(legacyTt).eq("id", id));
        }
        reqError = error;
      } else if (item.actionType === "DELETE_TIMETABLE") {
        const { error } = await db.from("timetables").delete().eq("id", item.payload.id);
        reqError = error;
      }
      // 9. CLASSES, MATIÈRES & TRIMESTRES
      else if (item.actionType === "INSERT_CLASS") {
        const { error } = await db.from("classes").insert([item.payload]);
        reqError = error;
      } else if (item.actionType === "UPDATE_CLASS") {
        const { error } = await db.from("classes").update({ name: item.payload.newName }).eq("name", item.payload.oldName);
        reqError = error;
      } else if (item.actionType === "DELETE_CLASS") {
        const { error } = await db.from("classes").delete().eq("name", item.payload.name);
        reqError = error;
      } else if (item.actionType === "INSERT_SUBJECT") {
        const { error } = await db.from("subjects").insert([item.payload]);
        reqError = error;
      } else if (item.actionType === "UPDATE_SUBJECT") {
        const { error } = await db.from("subjects").update({ name: item.payload.newName, default_coef: item.payload.default_coef }).eq("name", item.payload.oldName);
        reqError = error;
      } else if (item.actionType === "DELETE_SUBJECT") {
        const { error } = await db.from("subjects").delete().eq("name", item.payload.name);
        reqError = error;
      } else if (item.actionType === "UPSERT_TRIMESTER") {
        const { error } = await db.from("trimesters_config").upsert(item.payload);
        reqError = error;
      } else if (item.actionType === "UPSERT_SETTING") {
        const { error } = await db.from("app_settings").upsert(item.payload, { onConflict: "key" });
        reqError = error;
      }

      if (reqError) {
        console.warn(`⚠️ Échec sur ${item.actionType} :`, reqError);
        lastErrorMsg = reqError.message || "Erreur base de données";
      } else {
        syncedCount++;
        // Suppression immédiate et garantie de cet élément confirmé de la mémoire locale
        const itemIdx = APP_STATE.offlineQueue.findIndex(q =>
          (item.id && q.id === item.id) ||
          (q.actionType === item.actionType && q.timestamp === item.timestamp)
        );
        if (itemIdx >= 0) {
          APP_STATE.offlineQueue.splice(itemIdx, 1);
        } else {
          const fallbackIdx = APP_STATE.offlineQueue.indexOf(item);
          if (fallbackIdx >= 0) APP_STATE.offlineQueue.splice(fallbackIdx, 1);
        }
        if (APP_STATE.offlineQueue.length > 0) {
          localStorage.setItem("riviera_offline_queue", JSON.stringify(APP_STATE.offlineQueue));
        } else {
          localStorage.removeItem("riviera_offline_queue");
        }
        updateNetworkIndicator(navigator.onLine);
      }
    } catch (err) {
      lastErrorMsg = err.message || "Erreur réseau";
    }
  }

  isFlushingQueue = false;
  updateNetworkIndicator(navigator.onLine);

  if (syncedCount > 0 && navigator.onLine) {
    loadAllDataFromSupabase();
  }

  if (isManualTrigger) {
    if (APP_STATE.offlineQueue.length === 0) {
      alert("✅ Synchronisation terminée avec succès !");
    } else if (lastErrorMsg) {
      if (confirm(`⚠️ Une opération en attente est bloquée par Supabase :\n"${lastErrorMsg}"\n\nVoulez-vous vider cette file d'attente bloquée ?`)) {
        APP_STATE.offlineQueue = [];
        localStorage.removeItem("riviera_offline_queue");
        updateNetworkIndicator(navigator.onLine);
      }
    }
  }
}

setInterval(() => {
  if (navigator.onLine && APP_STATE.offlineQueue && APP_STATE.offlineQueue.length > 0) {
    flushOfflineQueue();
  }
}, 10000);

// ==========================================================
// AUTHENTIFICATION (EN LIGNE + DÉVERROUILLAGE HORS-LIGNE SÉCURISÉ)
// ==========================================================
const OFFLINE_AUTH_PROFILES_KEY = "riviera_offline_auth_profiles_v1";
const OFFLINE_ACTIVE_KEY = "riviera_offline_active_user_v1";
const SCOPED_CACHE_PREFIX = "riviera_scoped_cache_v1_";

function offlineProfileKey(selectedVal) {
  return selectedVal === "Direction" ? "Direction" : `teacher-${Number(selectedVal)}`;
}

function getOfflineAuthProfiles() {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_AUTH_PROFILES_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

async function deriveOfflineVerifier(accountKey, secret, saltHex) {
  const inputStr = `${accountKey}:${saltHex}:${secret}`;
  try {
    if (window.crypto?.subtle) {
      const enc = new TextEncoder();
      const keyMaterial = await window.crypto.subtle.importKey(
        "raw",
        enc.encode(secret),
        { name: "PBKDF2" },
        false,
        ["deriveBits"]
      );
      const bits = await window.crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: enc.encode(`${accountKey}:${saltHex}`),
          iterations: 50000,
          hash: "SHA-256"
        },
        keyMaterial,
        256
      );
      return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
  } catch (e) {}
  // Repli si WebCrypto indisponible (ex. contexte non-HTTPS)
  let h = 2166136261;
  for (let round = 0; round < 500; round++) {
    const s = `${round}:${inputStr}`;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
  }
  return `fb-${(h >>> 0).toString(16).padStart(8, "0")}`;
}

function generateRandomSaltHex() {
  if (window.crypto?.getRandomValues) {
    const arr = new Uint8Array(16);
    window.crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function rememberOfflineVerifiedUser(selectedVal, password, currentUser) {
  if (!password || !currentUser) return;
  try {
    const key = offlineProfileKey(selectedVal);
    const profiles = getOfflineAuthProfiles();
    const salt = generateRandomSaltHex();
    const verifier = await deriveOfflineVerifier(key, password, salt);
    profiles[key] = {
      key,
      role: currentUser.role,
      id: currentUser.id ?? null,
      name: currentUser.name,
      teacherObj: currentUser.teacherObj || null,
      authUserId: currentUser.authUserId || null,
      salt,
      verifier,
      lastOnlineLoginAt: new Date().toISOString()
    };
    localStorage.setItem(OFFLINE_AUTH_PROFILES_KEY, JSON.stringify(profiles));
    localStorage.setItem(OFFLINE_ACTIVE_KEY, key);
  } catch (e) {}
}

function saveScopedOfflineSnapshot(currentUser) {
  if (!currentUser) return;
  const key = currentUser.role === "admin" ? "Direction" : `teacher-${Number(currentUser.id)}`;
  try {
    const snapshot = {
      savedAt: new Date().toISOString(),
      academicYear: APP_STATE.academicYear,
      classes: APP_STATE.classes,
      subjects: APP_STATE.subjects,
      teachers: APP_STATE.teachers,
      trimestersConfig: APP_STATE.trimestersConfig,
      raw: APP_STATE._raw,
      announcements: APP_STATE.announcements,
      notifications: APP_STATE.notifications
    };
    localStorage.setItem(`${SCOPED_CACHE_PREFIX}${key}`, JSON.stringify(snapshot));
    localStorage.setItem(OFFLINE_ACTIVE_KEY, key);
  } catch (e) {}
}

function restoreScopedOfflineSnapshot(key) {
  try {
    const raw = localStorage.getItem(`${SCOPED_CACHE_PREFIX}${key}`);
    if (!raw) return false;
    const snap = JSON.parse(raw);
    if (snap.academicYear) APP_STATE.academicYear = snap.academicYear;
    if (Array.isArray(snap.classes)) APP_STATE.classes = snap.classes;
    if (Array.isArray(snap.subjects)) APP_STATE.subjects = snap.subjects;
    if (Array.isArray(snap.teachers)) APP_STATE.teachers = snap.teachers;
    if (Array.isArray(snap.trimestersConfig)) APP_STATE.trimestersConfig = snap.trimestersConfig;
    if (snap.raw) APP_STATE._raw = { ...APP_STATE._raw, ...snap.raw };
    if (Array.isArray(snap.announcements)) APP_STATE.announcements = snap.announcements;
    if (Array.isArray(snap.notifications)) APP_STATE.notifications = snap.notifications;
    applyAcademicYearFilter();
    return true;
  } catch (e) {
    return false;
  }
}

function authEmailForSelection(selectedVal) {
  return selectedVal === "Direction"
    ? "direction@riviera2.example"
    : `teacher-${Number(selectedVal)}@riviera2.example`;
}

async function loadTeacherDirectory() {
  ensureSupabaseClient();
  if (!db || !navigator.onLine) {
    try {
      const profiles = getOfflineAuthProfiles();
      if (APP_STATE.teachers.length === 0 || !APP_STATE.teachers[0]?.id) {
        const cachedTeachers = Object.values(profiles)
          .filter(p => p.role === "teacher" && p.teacherObj)
          .map(p => p.teacherObj);
        if (cachedTeachers.length > 0) APP_STATE.teachers = cachedTeachers;
      }
    } catch (e) {}
    populateAuthUserSelect();
    return;
  }
  const { data: sessionData } = await db.auth.getSession();
  const teacherFields = sessionData?.session?.user ? "id, name, subjects, classes" : "id, name";
  const { data, error } = await db
    .from("teachers")
    .select(teacherFields)
    .order("id", { ascending: true });
  if (error) {
    console.warn("Impossible de charger la liste des professeurs.", error);
    return;
  }
  if (Array.isArray(data)) APP_STATE.teachers = data;
  populateAuthUserSelect();
}

async function activateAuthenticatedUser(user, options = {}) {
  const metadata = user?.app_metadata || {};
  const isOfflineSession = Boolean(options.isOfflineSession);
  let currentUser;
  if (metadata.role === "admin") {
    currentUser = { role: "admin", name: "Direction", authUserId: user.id, isOfflineSession };
  } else if (metadata.role === "teacher" && Number.isInteger(Number(metadata.teacher_id))) {
    const teacher = APP_STATE.teachers.find(t => Number(t.id) === Number(metadata.teacher_id)) || options.teacherObj;
    if (!teacher) return false;
    currentUser = {
      role: "teacher", id: Number(teacher.id), name: teacher.name,
      teacherObj: teacher, authUserId: user.id, isOfflineSession
    };
  } else {
    return false;
  }

  APP_STATE.currentUser = currentUser;
  const authWrapper = document.getElementById("view-auth");
  const appLayout = document.getElementById("app-layout");
  const userDisplayName = document.getElementById("user-display-name");
  const userDisplayRole = document.getElementById("user-display-role");
  const navAdmin = document.getElementById("nav-group-admin");
  const navTeacher = document.getElementById("nav-group-teacher");

  if (userDisplayName) userDisplayName.textContent = currentUser.name;
  if (userDisplayRole) {
    userDisplayRole.textContent = isOfflineSession
      ? `${currentUser.role === "admin" ? "Admin" : "Prof"} (Hors ligne)`
      : (currentUser.role === "admin" ? "Admin" : "Professeur");
  }
  navAdmin?.classList.toggle("d-none", currentUser.role !== "admin");
  navTeacher?.classList.toggle("d-none", currentUser.role !== "teacher");
  if (currentUser.role === "admin") {
    switchSection("section-admin-dashboard");
  } else {
    const welcomeEl = document.getElementById("teacher-dashboard-welcome");
    if (welcomeEl) welcomeEl.textContent = currentUser.name;
    switchSection("section-teacher-dashboard");
    populateTeacherSelectors(currentUser.teacherObj);
  }
  authWrapper?.classList.add("d-none");
  appLayout?.classList.remove("d-none");

  if (!isOfflineSession && navigator.onLine) {
    await loadAllDataFromSupabase();
    subscribeToSupabaseRealtime();
    await flushOfflineQueue();
    saveScopedOfflineSnapshot(currentUser);
    if (currentUser.role === "admin") refreshTeacherAuthStatuses();
  } else {
    const key = currentUser.role === "admin" ? "Direction" : `teacher-${Number(currentUser.id)}`;
    restoreScopedOfflineSnapshot(key);
    detectActiveTrimester();
  }
  updateNetworkIndicator(navigator.onLine);
  refreshUI();
  renderNotifications();
  renderAnnouncements();
  return true;
}

async function initializeAuthenticationState() {
  ensureSupabaseClient();
  if (localStorage.getItem("riviera_auth_upgrade_v1") !== "done") {
    Object.keys(localStorage).filter(key => key.startsWith("riviera_cached_")).forEach(key => localStorage.removeItem(key));
    localStorage.removeItem("riviera_admin_code");
    APP_STATE.teachers = APP_STATE.teachers.map(({ id, name }) => ({ id, name }));
    ["students", "grades", "attendance", "evaluations", "derogations", "evalRequests", "timetables", "announcements", "notifications"].forEach(key => {
      APP_STATE[key] = [];
    });
    if (APP_STATE._raw) {
      Object.keys(APP_STATE._raw).forEach(k => { APP_STATE._raw[k] = []; });
    }
    localStorage.setItem("riviera_auth_upgrade_v1", "done");
  }
  await loadTeacherDirectory();

  // Hors ligne : restaurer automatiquement la session déjà ouverte sur cet appareil
  if (!navigator.onLine) {
    const activeKey = localStorage.getItem(OFFLINE_ACTIVE_KEY);
    const profiles = getOfflineAuthProfiles();
    const profile = activeKey ? profiles[activeKey] : null;
    if (profile) {
      restoreScopedOfflineSnapshot(activeKey);
      const fakeUser = {
        id: profile.authUserId,
        app_metadata: { role: profile.role, teacher_id: profile.id }
      };
      const activated = await activateAuthenticatedUser(fakeUser, {
        isOfflineSession: true,
        teacherObj: profile.teacherObj
      });
      if (activated) return;
    }
    refreshUI();
    return;
  }

  if (!db) {
    populateAuthUserSelect();
    refreshUI();
    return;
  }
  const { data, error } = await db.auth.getSession();
  if (!error && data?.session?.user) {
    const activated = await activateAuthenticatedUser(data.session.user);
    if (activated) return;
    await db.auth.signOut();
  }
  refreshUI();
}

function setupAuthentication() {
  const form = document.getElementById("form-login");
  const btnLogin = document.getElementById("btn-login");
  const userSelect = document.getElementById("login-user-select");
  const passwordInput = document.getElementById("login-password");
  const errorMsg = document.getElementById("auth-error-msg");
  const authWrapper = document.getElementById("view-auth");
  const appLayout = document.getElementById("app-layout");

  if (passwordInput) passwordInput.value = "";
  populateAuthUserSelect();

  const handleLogin = async (e) => {
    e?.preventDefault?.();
    if (btnLogin?.disabled) return;
    const selectedVal = userSelect?.value || "Direction";
    const password = passwordInput?.value || "";
    if (errorMsg) errorMsg.textContent = "";
    if (!password) {
      if (errorMsg) errorMsg.textContent = "Veuillez entrer votre code d'accès.";
      return;
    }
    ensureSupabaseClient();

    // Connexion hors-ligne sécurisée pour les utilisateurs déjà authentifiés sur cet appareil
    if (!db || !navigator.onLine) {
      const key = offlineProfileKey(selectedVal);
      const profile = getOfflineAuthProfiles()[key];
      if (!profile) {
        if (errorMsg) errorMsg.textContent = "Première connexion impossible hors ligne : ce compte doit d'abord se connecter avec Internet.";
        return;
      }
      if (btnLogin) {
        btnLogin.disabled = true;
        btnLogin.textContent = "⏳ Déverrouillage hors ligne...";
      }
      try {
        const candidateHash = await deriveOfflineVerifier(key, password, profile.salt);
        if (candidateHash !== profile.verifier) {
          if (errorMsg) errorMsg.textContent = "Code d'accès incorrect (mode hors ligne).";
          return;
        }
        restoreScopedOfflineSnapshot(key);
        localStorage.setItem(OFFLINE_ACTIVE_KEY, key);
        const offlineUser = {
          id: profile.authUserId,
          app_metadata: { role: profile.role, teacher_id: profile.id }
        };
        if (!await activateAuthenticatedUser(offlineUser, { isOfflineSession: true, teacherObj: profile.teacherObj })) {
          if (errorMsg) errorMsg.textContent = "Données locales indisponibles pour ce compte.";
          return;
        }
        if (passwordInput) passwordInput.value = "";
        resetPasswordInputsVisibility();
      } finally {
        if (btnLogin) {
          btnLogin.disabled = false;
          btnLogin.textContent = "Se connecter";
        }
      }
      return;
    }

    if (btnLogin) {
      btnLogin.disabled = true;
      btnLogin.textContent = "⏳ Vérification...";
    }
    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: authEmailForSelection(selectedVal),
        password,
      });
      if (error || !data?.user) {
        if (errorMsg) errorMsg.textContent = "Code d'accès incorrect ou compte indisponible.";
        return;
      }
      const expectedRole = selectedVal === "Direction" ? "admin" : "teacher";
      const expectedTeacherId = Number(selectedVal);
      const metadata = data.user.app_metadata || {};
      if (metadata.role !== expectedRole || (expectedRole === "teacher" && Number(metadata.teacher_id) !== expectedTeacherId)) {
        await db.auth.signOut();
        if (errorMsg) errorMsg.textContent = "Ce code ne correspond pas au compte sélectionné.";
        return;
      }
      if (expectedRole === "teacher") {
        const { data: teacherProfile, error: profileError } = await db
          .from("teachers")
          .select("id, name, subjects, classes")
          .eq("id", expectedTeacherId)
          .maybeSingle();
        if (profileError || !teacherProfile) {
          await db.auth.signOut();
          if (errorMsg) errorMsg.textContent = "Profil professeur indisponible. Vérifiez les accès Supabase avant de réessayer.";
          return;
        }
        const profileIndex = APP_STATE.teachers.findIndex(teacher => Number(teacher.id) === expectedTeacherId);
        if (profileIndex >= 0) APP_STATE.teachers[profileIndex] = teacherProfile;
        else APP_STATE.teachers.push(teacherProfile);
      }
      if (!await activateAuthenticatedUser(data.user)) {
        await db.auth.signOut();
        if (errorMsg) errorMsg.textContent = "Compte scolaire introuvable.";
        return;
      }
      await rememberOfflineVerifiedUser(selectedVal, password, APP_STATE.currentUser);
      saveScopedOfflineSnapshot(APP_STATE.currentUser);
      if (passwordInput) passwordInput.value = "";
      resetPasswordInputsVisibility();
    } catch (error) {
      try { await db?.auth.signOut(); } catch (signOutError) {}
      if (errorMsg) errorMsg.textContent = "Connexion impossible. Vérifiez votre réseau et réessayez.";
    } finally {
      if (btnLogin) {
        btnLogin.disabled = false;
        btnLogin.textContent = "Se connecter";
      }
    }
  };

  form?.addEventListener("submit", handleLogin);
  btnLogin?.addEventListener("click", handleLogin);
  document.getElementById("btn-logout")?.addEventListener("click", async () => {
    if (APP_STATE.offlineQueue.length > 0 && !confirm(`⚠️ Vous avez ${APP_STATE.offlineQueue.length} opération(s) en attente de synchronisation. Elles resteront conservées sur cet appareil jusqu'à votre prochaine reconnexion.\n\nSe déconnecter ?`)) {
      return;
    }
    localStorage.removeItem(OFFLINE_ACTIVE_KEY);
    if (realtimeChannel && db) {
      await db.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    if (tuitionRealtimeChannel && db) {
      await db.removeChannel(tuitionRealtimeChannel);
      tuitionRealtimeChannel = null;
    }
    clearTimeout(tuitionRealtimeTimer);
    if (db && navigator.onLine) {
      try { await db.auth.signOut(); } catch (e) {}
    }
    APP_STATE.currentUser = null;
    tuitionSetEmpty("Session fermée.");
    tuitionView.classes = [];
    tuitionView.historyAccountId = null;
    document.getElementById("form-tuition-fee")?.reset();
    document.getElementById("form-tuition-payment")?.reset();
    document.getElementById("modal-tuition-history")?.classList.add("d-none");
    document.getElementById("modal-tuition-edit-payment")?.classList.add("d-none");
    ["print-receipt-number", "print-receipt-date", "print-receipt-from", "print-receipt-class", "print-receipt-matricule", "print-receipt-sum-words", "print-receipt-reason", "print-receipt-method", "print-receipt-ref", "print-receipt-amount", "print-receipt-total", "print-receipt-balance", "print-receipt-receivedby"].forEach(id => {
      const element = document.getElementById(id);
      if (element) element.textContent = "";
    });
    document.getElementById("tuition-receipt-sheet")?.setAttribute("aria-hidden", "true");
    document.getElementById("tuition-history-body")?.replaceChildren();
    ["students", "grades", "attendance", "evaluations", "derogations", "evalRequests", "timetables", "announcements", "notifications"].forEach(key => {
      APP_STATE[key] = [];
    });
    if (APP_STATE._raw) {
      Object.keys(APP_STATE._raw).forEach(k => { APP_STATE._raw[k] = []; });
    }
    Object.keys(localStorage).filter(key => key.startsWith("riviera_cached_")).forEach(key => localStorage.removeItem(key));
    if (passwordInput) passwordInput.value = "";
    resetPasswordInputsVisibility();
    if (errorMsg) errorMsg.textContent = "";
    appLayout?.classList.add("d-none");
    authWrapper?.classList.remove("d-none");
    await loadTeacherDirectory();
    refreshUI();
  });
}

function populateAuthUserSelect() {
  const sel = document.getElementById("login-user-select");
  if (!sel) return;
  const currentVal = sel.value;
  sel.innerHTML = `<option value="Direction">👑 Direction (Administrateur)</option>` +
    APP_STATE.teachers.map(t => `<option value="${Number(t.id)}">👨‍🏫 ${escapeHTML(t.name)}</option>`).join("");
  if (currentVal) sel.value = currentVal;
}

// ==========================================================
// CHARGEMENT & SYNCHRONISATION SUPABASE
// ==========================================================
async function syncAppSettingsFromSupabase() {
  ensureSupabaseClient();
  if (!db || !navigator.onLine) return false;
  try {
    try { localStorage.removeItem("riviera_allow_prof_bulletin"); } catch (e) {}
    const { data, error } = await db.from("app_settings").select("key, value");
    if (error || !Array.isArray(data)) {
      if (error) console.warn("⚠️ Erreur lecture app_settings :", error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("⚠️ Impossible de lire app_settings :", err);
    return false;
  }
}

async function loadAllDataFromSupabase() {
  ensureSupabaseClient();
  if (!APP_STATE.currentUser) return;
  if (!db) {
    console.error("❌ Client Supabase non initialisé.");
    updateNetworkIndicator(false);
    return;
  }
  await syncAppSettingsFromSupabase();
  try {
    const tableNames = [
      "classes", "subjects", "teachers", "students", "grades",
      "evaluations", "eval_requests", "derogations", "timetables",
      "announcements", "notifications", "trimesters_config", "attendance"
    ];

    const results = await Promise.all([
      db.from("classes").select("name").order("id", { ascending: true }),
      db.from("subjects").select("name, default_coef").order("id", { ascending: true }),
      db.from("teachers").select("id, name, subjects, classes").order("id", { ascending: true }),
      db.from("students").select("*").order("matricule", { ascending: true }),
      db.from("grades").select("*"),
      db.from("evaluations").select("*").order("eval_date", { ascending: true }),
      db.from("eval_requests").select("*").order("created_at", { ascending: false }),
      db.from("derogations").select("*").order("created_at", { ascending: false }),
      db.from("timetables").select("*"),
      db.from("announcements").select("*").order("created_at", { ascending: false }),
      db.from("notifications").select("*").eq("is_read", false).order("created_at", { ascending: false }),
      db.from("trimesters_config").select("*"),
      db.from("attendance").select("*").order("date", { ascending: false })
    ]);

    const [
      clsRes, subRes, tchRes, stdRes, grdRes, evRes,
      evReqRes, derRes, ttRes, annRes, notifRes, trimRes, attRes
    ] = results;

    const failedTables = [];
    results.forEach((res, idx) => {
      if (res.error) {
        failedTables.push({
          table: tableNames[idx],
          code: res.error.code || "ERR",
          message: res.error.message
        });
      }
    });

    if (failedTables.length > 0) {
      console.error("❌ Erreurs Supabase détectées au chargement :", failedTables);
    }

    if (failedTables.length === results.length) {
      updateNetworkIndicator(false);
      return;
    }

    if (!clsRes.error && Array.isArray(clsRes.data)) {
      APP_STATE.classes = clsRes.data.map(c => c.name);
      try { localStorage.setItem("riviera_cached_classes", JSON.stringify(APP_STATE.classes)); } catch (e) {}
    }
    if (!subRes.error && Array.isArray(subRes.data)) {
      APP_STATE.subjects = subRes.data.map(s => ({ name: s.name, coef: s.default_coef }));
      try { localStorage.setItem("riviera_cached_subjects", JSON.stringify(APP_STATE.subjects)); } catch (e) {}
    }

    if (!tchRes.error && Array.isArray(tchRes.data)) {
      APP_STATE.teachers = tchRes.data;
      if (APP_STATE.currentUser?.role === "teacher") {
        APP_STATE.currentUser.teacherObj = APP_STATE.teachers.find(t => Number(t.id) === Number(APP_STATE.currentUser.id)) || APP_STATE.currentUser.teacherObj;
      }
      try { localStorage.setItem("riviera_cached_teachers", JSON.stringify(APP_STATE.teachers)); } catch (e) {}
    }

    if (!stdRes.error && Array.isArray(stdRes.data)) {
      APP_STATE._raw.students = stdRes.data.map(s => ({
        id: s.id,
        matricule: s.matricule,
        lastName: s.last_name,
        firstName: s.first_name,
        sex: s.gender,
        dob: s.dob || "12 mars 2014",
        pob: s.pob || "Lomé",
        class: s.class_name || "6e",
        status: s.status || "Passant",
        decision: s.counsel_decision || "Admis(e)",
        school_year: s.school_year || "2026-2027"
      }));
    }

    // Charger aussi student_enrollments si la table existe (Option C)
    try {
      const { data: enrData, error: enrErr } = await db.from("student_enrollments").select("*").order("matricule", { ascending: true });
      if (!enrErr && Array.isArray(enrData)) {
        APP_STATE._raw.enrollments = enrData.map(e => ({
          id: e.id,
          matricule: e.matricule,
          lastName: e.last_name,
          firstName: e.first_name,
          sex: e.gender,
          dob: e.dob || "",
          pob: e.pob || "",
          class: e.class_name,
          status: e.status || "Passant",
          decision: e.counsel_decision || "Admis(e)",
          previous_class: e.previous_class || null,
          is_archived: Boolean(e.is_archived),
          school_year: e.school_year
        }));
        try { localStorage.setItem("riviera_cached_enrollments", JSON.stringify(APP_STATE._raw.enrollments)); } catch (err) {}
      }
    } catch (e) {}

    if (!ttRes.error && Array.isArray(ttRes.data)) {
      APP_STATE._raw.timetables = ttRes.data;
    }

    if (grdRes.data) {
      APP_STATE._raw.grades = grdRes.data;
    }

    if (attRes.data && !attRes.error) {
      APP_STATE._raw.attendance = attRes.data;
    }

    if (evRes.data) {
      APP_STATE._raw.evaluations = evRes.data;
    }

    // FUSION SÉCURISÉE DES DEMANDES D'ÉVALUATION (LES DÉCISIONS ACCEPTÉES/REFUSÉES NE PEUVENT JAMAIS ÊTRE ÉCRASÉES)
    if (evReqRes.data) {
      APP_STATE._raw.evalRequests = evReqRes.data;
    }

    if (derRes.data) {
      APP_STATE._raw.derogations = derRes.data;
    }

    applyAcademicYearFilter();
    try {
      localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students));
      localStorage.setItem("riviera_cached_timetables", JSON.stringify(APP_STATE.timetables));
      localStorage.setItem("riviera_cached_grades", JSON.stringify(APP_STATE.grades));
      localStorage.setItem("riviera_cached_attendance", JSON.stringify(APP_STATE.attendance));
      localStorage.setItem("riviera_cached_evaluations", JSON.stringify(APP_STATE.evaluations));
      localStorage.setItem("riviera_cached_eval_requests", JSON.stringify(APP_STATE.evalRequests));
      localStorage.setItem("riviera_cached_derogations", JSON.stringify(APP_STATE.derogations));
    } catch (e) {}
    if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

    if (annRes.data) {
      APP_STATE.announcements = annRes.data;
      try { localStorage.setItem("riviera_cached_announcements", JSON.stringify(APP_STATE.announcements)); } catch (e) {}
    }
    if (notifRes.data) {
      APP_STATE.notifications = notifRes.data;
      try { localStorage.setItem("riviera_cached_notifications", JSON.stringify(APP_STATE.notifications)); } catch (e) {}
    }

    if (trimRes.data?.length) {
   APP_STATE.trimestersConfig = trimRes.data
     .map(remote => ({ ...remote, closed: Boolean(remote.closed) }))
     .sort((a, b) => Number(a.id) - Number(b.id));
   const lockedNames = APP_STATE.trimestersConfig.filter(t => t.closed).map(t => t.name);
   try {
     localStorage.setItem("riviera_cached_trimesters", JSON.stringify(APP_STATE.trimestersConfig));
     localStorage.setItem("riviera_locked_trimesters", JSON.stringify(lockedNames));
   } catch (e) {}
 }

    detectActiveTrimester();
    refreshUI();
    updateNetworkIndicator(navigator.onLine && failedTables.length < results.length);
  } catch (err) {
    console.warn("Mode local actif :", err);
    updateNetworkIndicator(false);
  }
}

// TEMPS RÉEL SUPABASE COMPLET (AVEC IMPACT IMMÉDIAT SUR EMPLOI DU TEMPS)
let realtimeChannel = null;
let tuitionRealtimeChannel = null;
let tuitionRealtimeTimer = null;

function subscribeToSupabaseRealtime() {
  ensureSupabaseClient();
  if (!db || !APP_STATE.currentUser) return;
  if (realtimeChannel) db.removeChannel(realtimeChannel);
  realtimeChannel = db.channel("school-sync-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "timetables" }, async () => {
      const { data, error } = await db.from("timetables").select("*");
      if (!error && Array.isArray(data)) {
        APP_STATE.timetables = data;
        try { localStorage.setItem("riviera_cached_timetables", JSON.stringify(APP_STATE.timetables)); } catch (e) {}
        renderAdminTimetable();
        renderTeacherTimetable();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "students" }, async () => {
      const { data, error } = await db.from("students").select("*").order("matricule", { ascending: true });
      if (!error && Array.isArray(data)) {
        APP_STATE.students = data.map(s => ({
          id: s.id,
          matricule: s.matricule,
          lastName: s.last_name,
          firstName: s.first_name,
          sex: s.gender,
          dob: s.dob || "12 mars 2014",
          pob: s.pob || "Lomé",
          class: s.class_name || "6e",
          status: s.status || "Passant",
          decision: s.counsel_decision || "Admis(e)",
          school_year: s.school_year || "2026-2027"
        }));
        try { localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students)); } catch (e) {}
        refreshUI();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "teachers" }, async () => {
      const { data, error } = await db.from("teachers").select("id, name, subjects, classes").order("id", { ascending: true });
      if (!error && Array.isArray(data)) {
        APP_STATE.teachers = data;
        try { localStorage.setItem("riviera_cached_teachers", JSON.stringify(APP_STATE.teachers)); } catch (e) {}
        refreshUI();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "classes" }, async () => {
      const { data, error } = await db.from("classes").select("name").order("id", { ascending: true });
      if (!error && Array.isArray(data)) {
        APP_STATE.classes = data.map(c => c.name);
        try { localStorage.setItem("riviera_cached_classes", JSON.stringify(APP_STATE.classes)); } catch (e) {}
        refreshUI();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "subjects" }, async () => {
      const { data, error } = await db.from("subjects").select("name, default_coef").order("id", { ascending: true });
      if (!error && Array.isArray(data)) {
        APP_STATE.subjects = data.map(s => ({ name: s.name, coef: s.default_coef }));
        try { localStorage.setItem("riviera_cached_subjects", JSON.stringify(APP_STATE.subjects)); } catch (e) {}
        refreshUI();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "grades" }, async () => {
      const { data, error } = await db.from("grades").select("*");
      if (!error && Array.isArray(data)) {
        APP_STATE.grades = data;
        try { localStorage.setItem("riviera_cached_grades", JSON.stringify(APP_STATE.grades)); } catch (e) {}
        renderAdminGradesView();
        const curMat = document.getElementById("bulletin-select-student")?.value;
        if (curMat) loadBulletinForStudent(curMat);
        calculateTeacherStats();
        refreshMeritResults();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "attendance" }, async () => {
      const { data, error } = await db.from("attendance").select("*").order("date", { ascending: false });
      if (!error && Array.isArray(data)) {
        APP_STATE.attendance = data;
        try { localStorage.setItem("riviera_cached_attendance", JSON.stringify(data)); } catch (e) {}
        renderAttendanceTable();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "evaluations" }, async () => {
      const { data, error } = await db.from("evaluations").select("*").order("eval_date", { ascending: true });
      if (!error && Array.isArray(data)) {
        APP_STATE.evaluations = data;
        try { localStorage.setItem("riviera_cached_evaluations", JSON.stringify(data)); } catch (e) {}
        renderCalendar();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, async () => {
      const { data, error } = await db.from("announcements").select("*").order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        APP_STATE.announcements = data;
        try { localStorage.setItem("riviera_cached_announcements", JSON.stringify(data)); } catch (e) {}
        renderAnnouncements();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "trimesters_config" }, async () => {
   const { data, error } = await db.from("trimesters_config").select("*");
   if (!error && Array.isArray(data) && data.length > 0) {
     APP_STATE.trimestersConfig = data
       .map(t => ({ ...t, closed: Boolean(t.closed) }))
       .sort((a, b) => Number(a.id) - Number(b.id));
     const lockedNames = APP_STATE.trimestersConfig.filter(t => t.closed).map(t => t.name);
     try {
       localStorage.setItem("riviera_cached_trimesters", JSON.stringify(APP_STATE.trimestersConfig));
       localStorage.setItem("riviera_locked_trimesters", JSON.stringify(lockedNames));
     } catch (e) {}
     detectActiveTrimester();
     filterTeacherGrades();
   }
 })
    .on("postgres_changes", { event: "*", schema: "public", table: "derogations" }, async () => {
      const { data, error } = await db.from("derogations").select("*").order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        APP_STATE.derogations = data;
        try { localStorage.setItem("riviera_cached_derogations", JSON.stringify(data)); } catch (e) {}
        renderAdminPendingRequests();
        renderTeacherDerogations();
        renderDashboardPendingDerogations();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "eval_requests" }, async () => {
      const { data, error } = await db.from("eval_requests").select("*").order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        APP_STATE.evalRequests = data;
        try { localStorage.setItem("riviera_cached_eval_requests", JSON.stringify(data)); } catch (e) {}
        renderAdminPendingRequests();
        renderTeacherEvalRequests();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, async () => {
      const { data, error } = await db.from("notifications").select("*").eq("is_read", false).order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        APP_STATE.notifications = data;
        try { localStorage.setItem("riviera_cached_notifications", JSON.stringify(data)); } catch (e) {}
        renderNotifications();
      }
    })
    .subscribe();

  if (tuitionRealtimeChannel) db.removeChannel(tuitionRealtimeChannel);
  if (APP_STATE.currentUser?.role === "admin") {
    tuitionRealtimeChannel = db.channel("riviera-tuition-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "school_year_fees" }, queueTuitionRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "student_fee_accounts" }, queueTuitionRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "tuition_payments" }, queueTuitionRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "students" }, queueTuitionRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "classes" }, queueTuitionRefresh)
      .subscribe();
  } else {
    tuitionRealtimeChannel = null;
  }
}

// Écoute automatique et instantanée des modifications entre fenêtres et onglets (SANS ACTUALISATION)
try {
  const syncChannel = new BroadcastChannel("riviera_school_sync");
  syncChannel.onmessage = (event) => {
    if (event.data?.type === "NEW_APP_NOTIFICATION") {
      if (event.data.notif) {
        APP_STATE.notifications.unshift(event.data.notif);
        try {
          localStorage.setItem("riviera_cached_notifications", JSON.stringify(APP_STATE.notifications));
        } catch (e) {}
      }
      renderNotifications();
    }
    if (event.data?.type === "TRIMESTER_LOCK_CHANGED") {
      console.log("⚡ Signal de clôture reçu en direct :", event.data);
      const cached = localStorage.getItem("riviera_cached_trimesters");
      if (cached) {
        APP_STATE.trimestersConfig = JSON.parse(cached);
      }
      detectActiveTrimester();
      filterTeacherGrades();
      }
      if (event.data?.type === "NEW_ANNOUNCEMENT" || event.data?.type === "DELETE_ANNOUNCEMENT") {
      const cached = localStorage.getItem("riviera_cached_announcements");
      if (cached) {
        APP_STATE.announcements = JSON.parse(cached);
      }
      renderAnnouncements();
      renderNotifications();
    
    }
  };
} catch (e) {}

window.addEventListener("storage", (event) => {
  if (event.key === "riviera_cached_timetables" && event.newValue) {
    try {
      APP_STATE.timetables = JSON.parse(event.newValue);
      renderAdminTimetable();
      renderTeacherTimetable();
    } catch (e) {}
  }
  // Réaction instantanée si le statut des trimestres change
  if (event.key === "riviera_cached_trimesters" || event.key === "riviera_locked_trimesters") {
    try {
      if (event.key === "riviera_cached_trimesters" && event.newValue) {
        APP_STATE.trimestersConfig = JSON.parse(event.newValue);
      }
      detectActiveTrimester();
      filterTeacherGrades();
    } catch (e) {}
  }
});

// Synchronisation discrète toutes les 4 secondes
setInterval(async () => {
  ensureSupabaseClient();
  if (db && navigator.onLine && APP_STATE.currentUser) {
    try {
      const { data, error } = await db.from("timetables").select("*");
      if (!error && Array.isArray(data)) {
        APP_STATE._raw.timetables = data;
        const yr = APP_STATE.academicYear || "2026-2027";
        const filtered = data.filter(t => (t.school_year || "2026-2027") === yr);
        if (JSON.stringify(filtered) !== JSON.stringify(APP_STATE.timetables)) {
          APP_STATE.timetables = filtered;
          try { localStorage.setItem("riviera_cached_timetables", JSON.stringify(filtered)); } catch (e) {}
          saveScopedOfflineSnapshot(APP_STATE.currentUser);
          renderAdminTimetable();
          renderTeacherTimetable();
        }
      }
    } catch (e) {}
  }
}, 4000);

function updateTeacherViews() {
  const teacher = APP_STATE.currentUser?.teacherObj;
  const classViewSel = document.getElementById("teacher-classes-view-select");
  if (teacher && classViewSel) {
    const teacherClasses = (teacher.classes || "6e").split(",").map(c => c.trim());
    const prev = classViewSel.value;
    classViewSel.innerHTML = teacherClasses.map(c => {
      const count = APP_STATE.students.filter(s => s.class === c).length;
      return `<option value="${escapeHTML(c)}">${escapeHTML(c)} (${count} élève${count > 1 ? "s" : ""})</option>`;
    }).join("");
    if (prev && teacherClasses.includes(prev)) classViewSel.value = prev;
  }
  const curCls = classViewSel?.value || document.getElementById("teacher-select-class")?.value || "6e";
  populateTeacherClassStudentsView(curCls);
  filterTeacherGrades();
  updateTeacherDashboardKPIs();
  calculateTeacherStats();
  renderTeacherTimetable();
}

// ==========================================================
// NAVIGATION & INTERFACE
// ==========================================================
function setupNavigation() {
  document.querySelectorAll(".sidebar-nav .nav-link").forEach(btn => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-target");
      if (!target) return;
      document.querySelectorAll(".sidebar-nav .nav-link").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      switchSection(target);
      if (window.innerWidth <= 900) {
        document.getElementById("app-layout")?.classList.remove("sidebar-mobile-open");
      }
    });
  });
}

function switchSection(sectionId) {
  if (sectionId.startsWith("section-admin-") && APP_STATE.currentUser?.role !== "admin") {
    sectionId = APP_STATE.currentUser?.role === "teacher" ? "section-teacher-dashboard" : "section-admin-dashboard";
  }
  document.querySelectorAll(".content-section").forEach(sec => sec.classList.add("d-none"));
  const target = document.getElementById(sectionId);
  if (target) {
    target.classList.remove("d-none");
    if (sectionId === "section-admin-tuition") refreshTuitionData();
    if (sectionId === "section-admin-grades-view") renderAdminGradesView();
    if (sectionId === "section-admin-timetables") renderAdminTimetable();
    if (sectionId === "section-admin-derogations") renderAdminPendingRequests();
    if (sectionId === "section-admin-stats") renderAdminStats();
    if (sectionId === "section-admin-years") renderSchoolYearsTable();
    if (sectionId === "section-admin-activity-log") renderActivityLog();
    if (sectionId === "section-admin-backups") renderBackupHistory();
    if (sectionId === "section-teacher-timetable") renderTeacherTimetable();
  }
}

function setupSidebarToggle() {
  const layout = document.getElementById("app-layout");
  const toggleBtn = document.getElementById("btn-toggle-sidebar");

  toggleBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!layout) return;
    if (window.innerWidth <= 900) layout.classList.toggle("sidebar-mobile-open");
    else layout.classList.toggle("sidebar-hidden");
  });

  // Fermer le menu mobile si on tape à côté sur l'écran
  document.addEventListener("click", (e) => {
    if (!layout || !layout.classList.contains("sidebar-mobile-open")) return;
    if (!e.target.closest("#app-sidebar") && !e.target.closest("#btn-toggle-sidebar")) {
      layout.classList.remove("sidebar-mobile-open");
    }
  });

  // Fermer aussi avec la touche Échap ou si l'écran redevient grand
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") layout?.classList.remove("sidebar-mobile-open");
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) layout?.classList.remove("sidebar-mobile-open");
  });
}

function setupGlobalModalCloses() {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.add("d-none"));
  });
}

function setupActionMenusGlobalClose() {
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".action-menu-container")) {
      document.querySelectorAll(".action-dropdown-menu").forEach(m => m.classList.remove("show"));
      document.querySelectorAll(".btn-action-dots").forEach(b => b.classList.remove("active"));
    }
  });
}

window.toggleActionMenu = function(menuId, event) {
  event.stopPropagation();
  const menu = document.getElementById(menuId);
  if (!menu) return;
  const isAlreadyOpen = menu.classList.contains("show");
  document.querySelectorAll(".action-dropdown-menu").forEach(m => m.classList.remove("show"));
  document.querySelectorAll(".btn-action-dots").forEach(b => b.classList.remove("active"));
  if (!isAlreadyOpen) {
    menu.classList.add("show");
    event.currentTarget.classList.add("active");
  }
};

// ==========================================================
// SYSTÈME DE L'EMPLOI DU TEMPS (MANIPULATION DIRECTE AU CLIC)
// ==========================================================
function setupTimetableSystem() {
  const modal = document.getElementById("modal-timetable-admin");
  const form = document.getElementById("form-admin-timetable");
  const viewModeSel = document.getElementById("admin-timetable-view-mode");
  const teacherFilterBox = document.getElementById("box-filter-admin-tt-teacher");
  const classFilterBox = document.getElementById("box-filter-admin-tt-class");
  const teacherSel = document.getElementById("admin-timetable-teacher-select");
  const classSel = document.getElementById("admin-timetable-class-select");
  const presetSlotSel = document.getElementById("tt-modal-slot-preset");
  const customHoursRow = document.getElementById("tt-custom-hours-row");

  // Bascule Mode Professeur / Mode Classe pour l'administrateur
  viewModeSel?.addEventListener("change", () => {
    const isTeacherMode = viewModeSel.value === "teacher";
    if (teacherFilterBox) teacherFilterBox.classList.toggle("d-none", !isTeacherMode);
    if (classFilterBox) classFilterBox.classList.toggle("d-none", isTeacherMode);
    renderAdminTimetable();
  });

  teacherSel?.addEventListener("change", renderAdminTimetable);
  classSel?.addEventListener("change", renderAdminTimetable);

  // Gestion des créneaux horaires dans la modale
  presetSlotSel?.addEventListener("change", (e) => {
    if (e.target.value === "custom") {
      if (customHoursRow) customHoursRow.style.display = "flex";
    } else {
      if (customHoursRow) customHoursRow.style.display = "none";
      const [start, end] = e.target.value.split("|");
      const startInp = document.getElementById("tt-modal-start");
      const endInp = document.getElementById("tt-modal-end");
      if (startInp) startInp.value = start;
      if (endInp) endInp.value = end;
    }
  });

  document.getElementById("btn-open-timetable-modal")?.addEventListener("click", () => {
    openTimetableModalForSlot("Lundi", "07:00 - 08:55", null);
  });

  document.getElementById("btn-close-timetable-modal")?.addEventListener("click", () => {
    modal?.classList.add("d-none");
  });

  document.getElementById("btn-delete-course-modal")?.addEventListener("click", async () => {
    const courseId = document.getElementById("tt-modal-id")?.value;
    if (!courseId) return;
    if (confirm("Confirmez-vous le retrait de ce cours de l'emploi du temps ?")) {
      await deleteTimetableCourse(courseId);
      modal?.classList.add("d-none");
    }
  });

  // Enregistrement (Création ou Modification d'un cours)
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (APP_STATE.currentUser?.role !== "admin") {
      return alert("Action réservée à la Direction.");
    }
    if (isCurrentYearClosed()) {
      return alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);
    }

    const courseId = document.getElementById("tt-modal-id")?.value;
    const cls = document.getElementById("tt-modal-class").value;
    const day = document.getElementById("tt-modal-day").value;
    const start = String(document.getElementById("tt-modal-start").value || "").slice(0, 5);
    const end = String(document.getElementById("tt-modal-end").value || "").slice(0, 5);
    const sub = document.getElementById("tt-modal-subject").value;
    const teacher = document.getElementById("tt-modal-teacher").value;
    const warning = document.getElementById("tt-conflict-warning");

    if (!start || !end || end <= start) {
      if (warning) {
        warning.textContent = "⚠️ L'heure de fin doit être strictement postérieure à l'heure de début.";
        warning.classList.remove("d-none");
      }
      return;
    }

    // Détection rigoureuse des conflits d'horaires (incluant chevauchements et créneaux personnalisés)
    const conflict = APP_STATE.timetables.find(t => {
      if (String(t.id) === String(courseId) || t.day !== day) return false;
      const sameTarget = (t.class_name === cls) || (t.teacher_name === teacher);
      if (!sameTarget) return false;
      const tStart = String(t.start_time || "").slice(0, 5);
      const tEnd = String(t.end_time || "").slice(0, 5);
      return start < tEnd && end > tStart;
    });

    if (conflict) {
      const cStart = String(conflict.start_time || "").slice(0, 5);
      const cEnd = String(conflict.end_time || "").slice(0, 5);
      if (warning) {
        warning.textContent = `⚠️ Conflit d'horaire : ${conflict.teacher_name} ou la classe ${conflict.class_name} a déjà cours (${conflict.subject_name} : ${cStart}-${cEnd}) !`;
        warning.classList.remove("d-none");
      }
      return;
    }
    if (warning) warning.classList.add("d-none");

    const payload = {
      class_name: cls,
      day: day,
      start_time: start,
      end_time: end,
      subject_name: sub,
      teacher_name: teacher,
      school_year: APP_STATE.academicYear
    };

    ensureSupabaseClient();
    if (courseId) {
      // Modification d'un cours existant
      const numericId = isNaN(courseId) ? courseId : Number(courseId);
      const idx = APP_STATE.timetables.findIndex(t => String(t.id) === String(courseId));
      if (idx !== -1) {
        APP_STATE.timetables[idx] = { ...APP_STATE.timetables[idx], ...payload };
      }
      const rawIdx = APP_STATE._raw.timetables.findIndex(t => String(t.id) === String(courseId));
      if (rawIdx !== -1) {
        APP_STATE._raw.timetables[rawIdx] = { ...APP_STATE._raw.timetables[rawIdx], ...payload };
      }

      if (db && navigator.onLine) {
        try {
          let { error } = await db.from("timetables").update(payload).eq("id", numericId);
          if (error && /school_year|column/i.test(error.message || "")) {
            const { school_year, ...legacyPayload } = payload;
            ({ error } = await db.from("timetables").update(legacyPayload).eq("id", numericId));
          }
          if (error && /fetch|network|offline|timeout/i.test(error.message || "")) {
            queueOfflineAction("UPDATE_TIMETABLE", { id: numericId, ...payload });
          } else if (error) {
            alert("⚠️ Erreur Supabase (modification cours) : " + error.message);
          }
        } catch (err) {
          queueOfflineAction("UPDATE_TIMETABLE", { id: numericId, ...payload });
        }
      } else {
        queueOfflineAction("UPDATE_TIMETABLE", { id: numericId, ...payload });
      }
    } else {
      // Création d'un nouveau cours
      let tempId = Date.now();
      if (db && navigator.onLine) {
        try {
          let { data, error } = await db.from("timetables").insert([payload]).select();
          if (error && /school_year|column/i.test(error.message || "")) {
            const { school_year, ...legacyPayload } = payload;
            ({ data, error } = await db.from("timetables").insert([legacyPayload]).select());
          }
          if (error) {
            if (/fetch|network|offline|timeout/i.test(error.message || "")) {
              queueOfflineAction("INSERT_TIMETABLE", payload);
            } else {
              const { error: insErr } = await db.from("timetables").insert([payload]);
              if (insErr) {
                if (/fetch|network|offline|timeout/i.test(insErr.message || "")) {
                  queueOfflineAction("INSERT_TIMETABLE", payload);
                } else {
                  alert("⚠️ Erreur Supabase (ajout cours) : " + insErr.message);
                }
              }
            }
          } else if (data && data.length > 0) {
            tempId = data[0].id;
          }
        } catch (err) {
          queueOfflineAction("INSERT_TIMETABLE", payload);
        }
      } else {
        queueOfflineAction("INSERT_TIMETABLE", payload);
      }
      const savedCourse = { id: tempId, ...payload };
      APP_STATE.timetables.push(savedCourse);
      APP_STATE._raw.timetables.push(savedCourse);
    }

    try {
      localStorage.setItem("riviera_cached_timetables", JSON.stringify(APP_STATE.timetables));
    } catch (err) {}
    if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

    // Positionne automatiquement l'affichage sur le professeur concerné pour voir le cours tout de suite
    const viewMode = document.getElementById("admin-timetable-view-mode")?.value;
    const teacherSelect = document.getElementById("admin-timetable-teacher-select");
    const classSelect = document.getElementById("admin-timetable-class-select");

    if (viewMode === "teacher" && teacherSelect) {
      teacherSelect.value = teacher;
    } else if (viewMode === "class" && classSelect) {
      classSelect.value = cls;
    }

    // Rafraîchissement automatique instantané de toutes les grilles
    renderAdminTimetable();
    renderTeacherTimetable();
    logActivity("EDT", courseId ? "Modification emploi du temps" : "Ajout cours emploi du temps", "Emploi du temps", `${cls} — ${sub} (${day} ${start}-${end})`, null, teacher);
    pushNotification("EMPLOI DU TEMPS", `Emploi du temps mis à jour : ${sub} (${cls}) le ${day} de ${start} à ${end} (${teacher}).`, "TEACHER");

    modal?.classList.add("d-none");
    form.reset();
  });
}

// OUVERTURE DE LA MODALE AU CLIC (CRÉATION OU ÉDITION)
window.openTimetableModalForSlot = function(day = "Lundi", timeSlot = "07:00 - 08:55", existingCourseId = null) {
  if (APP_STATE.currentUser?.role !== "admin") return;
  const modal = document.getElementById("modal-timetable-admin");
  const modalTitle = modal?.querySelector(".modal-header h3");
  const idInput = document.getElementById("tt-modal-id");
  const classSel = document.getElementById("tt-modal-class");
  const daySel = document.getElementById("tt-modal-day");
  const startInput = document.getElementById("tt-modal-start");
  const endInput = document.getElementById("tt-modal-end");
  const subSel = document.getElementById("tt-modal-subject");
  const tchSel = document.getElementById("tt-modal-teacher");
  const btnDelete = document.getElementById("btn-delete-course-modal");
  const warning = document.getElementById("tt-conflict-warning");
  const presetSlotSel = document.getElementById("tt-modal-slot-preset");
  const customHoursRow = document.getElementById("tt-custom-hours-row");

  if (warning) warning.classList.add("d-none");

  // Remplissage dynamique des sélecteurs
  if (classSel) classSel.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
  if (subSel) subSel.innerHTML = APP_STATE.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join("");
  if (tchSel) tchSel.innerHTML = APP_STATE.teachers.map(t => `<option value="${t.name}">${t.name}</option>`).join("");

  const viewMode = document.getElementById("admin-timetable-view-mode")?.value || "teacher";
  const selectedTeacher = document.getElementById("admin-timetable-teacher-select")?.value;
  const selectedClass = document.getElementById("admin-timetable-class-select")?.value || "6e";

  if (existingCourseId) {
    // Mode Modification
    const course = APP_STATE.timetables.find(t => String(t.id) === String(existingCourseId));
    if (!course) return;

    if (modalTitle) modalTitle.textContent = "✏️ Modifier le cours";
    if (idInput) idInput.value = course.id;
    if (classSel) classSel.value = course.class_name;
    if (daySel) daySel.value = course.day;
    if (startInput) startInput.value = course.start_time.slice(0, 5);
    if (endInput) endInput.value = course.end_time.slice(0, 5);
    if (subSel) subSel.value = course.subject_name;
    if (tchSel) tchSel.value = course.teacher_name;

    const matchedPreset = `${course.start_time.slice(0, 5)}|${course.end_time.slice(0, 5)}`;
    if (presetSlotSel) {
      const optionExists = Array.from(presetSlotSel.options).some(o => o.value === matchedPreset);
      if (optionExists) {
        presetSlotSel.value = matchedPreset;
        if (customHoursRow) customHoursRow.style.display = "none";
      } else {
        presetSlotSel.value = "custom";
        if (customHoursRow) customHoursRow.style.display = "flex";
      }
    }
    btnDelete?.classList.remove("d-none");
  } else {
    // Mode Ajout sur un créneau
    if (modalTitle) modalTitle.textContent = "➕ Ajouter un cours";
    if (idInput) idInput.value = "";
    if (daySel) daySel.value = day;

    if (viewMode === "teacher" && selectedTeacher && tchSel) {
      tchSel.value = selectedTeacher;
    }
    if (viewMode === "class" && selectedClass && classSel) {
      classSel.value = selectedClass;
    }

    const [s, e] = timeSlot.split(" - ");
    if (startInput) startInput.value = s.trim();
    if (endInput) endInput.value = e.trim();

    const matchedPreset = `${s.trim()}|${e.trim()}`;
    if (presetSlotSel) {
      const optionExists = Array.from(presetSlotSel.options).some(o => o.value === matchedPreset);
      if (optionExists) {
        presetSlotSel.value = matchedPreset;
        if (customHoursRow) customHoursRow.style.display = "none";
      } else {
        presetSlotSel.value = "custom";
        if (customHoursRow) customHoursRow.style.display = "flex";
      }
    }

    btnDelete?.classList.add("d-none");
  }

  modal?.classList.remove("d-none");
};

// SUPPRESSION D'UN COURS PAR L'ADMINISTRATEUR
window.deleteTimetableCourse = async function(courseId, event) {
  if (event) event.stopPropagation();
  if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
  if (isCurrentYearClosed()) return alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);

  const numericId = isNaN(courseId) ? courseId : Number(courseId);
  if (db && navigator.onLine) {
    try {
      const { error } = await db.from("timetables").delete().eq("id", numericId);
      if (error) queueOfflineAction("DELETE_TIMETABLE", { id: numericId });
    } catch (e) {
      queueOfflineAction("DELETE_TIMETABLE", { id: numericId });
    }
  } else {
    queueOfflineAction("DELETE_TIMETABLE", { id: numericId });
  }

  APP_STATE.timetables = APP_STATE.timetables.filter(c => String(c.id) !== String(courseId));
  APP_STATE._raw.timetables = APP_STATE._raw.timetables.filter(c => String(c.id) !== String(courseId));
  try {
    localStorage.setItem("riviera_cached_timetables", JSON.stringify(APP_STATE.timetables));
  } catch (e) {}
  if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

  renderAdminTimetable();
  renderTeacherTimetable();
};

function getOrderedTimetableSlots(courses) {
  const slotSet = new Set(TIMETABLE_SLOTS);
  (courses || []).forEach(c => {
    const cStart = String(c.start_time || "").slice(0, 5);
    const cEnd = String(c.end_time || "").slice(0, 5);
    if (cStart && cEnd) slotSet.add(`${cStart} - ${cEnd}`);
  });
  return Array.from(slotSet).sort((a, b) => {
    const [aS, aE] = a.split(" - ").map(s => s.trim());
    const [bS, bE] = b.split(" - ").map(s => s.trim());
    return aS.localeCompare(bS) || aE.localeCompare(bE);
  });
}

// RENDU DE L'EMPLOI DU TEMPS CÔTÉ ADMINISTRATEUR (VUE PROFESSEUR OU CLASSE)
function renderAdminTimetable() {
  const tbody = document.getElementById("admin-timetable-tbody");
  const teacherSelect = document.getElementById("admin-timetable-teacher-select");
  const classSelect = document.getElementById("admin-timetable-class-select");
  if (!tbody) return;

  // Peuplement dynamique des professeurs (en conservant le choix actuel)
  if (teacherSelect && APP_STATE.teachers.length > 0) {
    const prevTeacher = teacherSelect.value;
    teacherSelect.innerHTML = APP_STATE.teachers.map(t => `<option value="${escapeHTML(t.name)}">${escapeHTML(t.name)} (${escapeHTML(t.subjects || 'Général')})</option>`).join("");
    if (prevTeacher && APP_STATE.teachers.some(t => t.name === prevTeacher)) {
      teacherSelect.value = prevTeacher;
    }
  }

  // Peuplement dynamique des classes (en conservant le choix actuel)
  if (classSelect && APP_STATE.classes.length > 0) {
    const prevClass = classSelect.value;
    classSelect.innerHTML = APP_STATE.classes.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
    if (prevClass && APP_STATE.classes.includes(prevClass)) {
      classSelect.value = prevClass;
    }
  }

  const viewMode = document.getElementById("admin-timetable-view-mode")?.value || "teacher";
  const selectedTeacher = teacherSelect?.value || (APP_STATE.teachers[0] ? APP_STATE.teachers[0].name : "");
  const selectedClass = classSelect?.value || (APP_STATE.classes[0] || "6e");

  const relevantCourses = APP_STATE.timetables.filter(t =>
    viewMode === "teacher" ? t.teacher_name === selectedTeacher : t.class_name === selectedClass
  );
  const allSlots = getOrderedTimetableSlots(relevantCourses);

  tbody.innerHTML = allSlots.map(slot => {
    const [slotStart, slotEnd] = slot.split(" - ").map(s => s.trim());

    const dayCols = TIMETABLE_DAYS.map(day => {
      // Correspondance exacte sur les heures configurées
      const courses = relevantCourses.filter(t => {
        const cStart = String(t.start_time || "").slice(0, 5);
        const cEnd = String(t.end_time || "").slice(0, 5);
        return t.day === day && cStart === slotStart && cEnd === slotEnd;
      });

      if (courses.length > 0) {
        return `
          <td class="timetable-cell-filled">
            ${courses.map(c => {
              const cStart = String(c.start_time || "").slice(0, 5);
              const cEnd = String(c.end_time || "").slice(0, 5);
              return `
              <div class="tt-course-tag editable" onclick="openTimetableModalForSlot('${escapeHTML(day)}', '${escapeHTML(slot)}', '${escapeHTML(String(c.id))}')" title="Cliquer pour modifier ce cours">
                <strong>${escapeHTML(c.subject_name)}</strong>
                <span>${viewMode === 'teacher' ? `🏫 Classe : ${escapeHTML(c.class_name)}` : `👨‍🏫 ${escapeHTML(c.teacher_name)}`}</span>
                <span class="tt-time-pill bold">🕒 ${cStart} - ${cEnd}</span>
                <button type="button" class="btn-del-tt" onclick="deleteTimetableCourse('${escapeHTML(String(c.id))}', event)" title="Supprimer ce cours">✕</button>
              </div>
            `;
            }).join("")}
          </td>
        `;
      } else {
        return `
          <td class="timetable-cell-empty text-center" onclick="openTimetableModalForSlot('${escapeHTML(day)}', '${escapeHTML(slot)}', null)" title="Cliquer pour affecter un cours sur ce créneau (${escapeHTML(slot)})">
            ${viewMode === 'teacher' ? `<span class="badge-slot-libre">LIBRE</span>` : `<span class="tt-empty-action">+ Affecter</span>`}
          </td>
        `;
      }
    }).join("");

    return `<tr><td class="text-center bold" style="background: #f8fafc; color: var(--primary-deep); font-size: 0.86rem;">${escapeHTML(slot)}</td>${dayCols}</tr>`;
  }).join("");
}

// RENDU DE L'EMPLOI DU TEMPS ENSEIGNANT (STRICTEMENT INDIVIDUEL + CRÉNEAUX EXACTS)
function renderTeacherTimetable() {
  const tbody = document.getElementById("teacher-timetable-tbody");
  if (!tbody) return;

  const currentTeacherName = APP_STATE.currentUser?.name;
  if (!currentTeacherName) return;

  const myCourses = APP_STATE.timetables.filter(t => t.teacher_name === currentTeacherName);
  const allSlots = getOrderedTimetableSlots(myCourses);

  tbody.innerHTML = allSlots.map(slot => {
    const [slotStart, slotEnd] = slot.split(" - ").map(s => s.trim());

    const dayCols = TIMETABLE_DAYS.map(day => {
      const courses = myCourses.filter(t => {
        const cStart = String(t.start_time || "").slice(0, 5);
        const cEnd = String(t.end_time || "").slice(0, 5);
        return t.day === day && cStart === slotStart && cEnd === slotEnd;
      });

      if (courses.length > 0) {
        return `
          <td class="timetable-teacher-busy">
            ${courses.map(c => {
              const cStart = String(c.start_time || "").slice(0, 5);
              const cEnd = String(c.end_time || "").slice(0, 5);
              return `
              <div class="tt-course-tag prof-view">
                <strong class="prof-subject-name">${escapeHTML(c.subject_name)}</strong>
                <span class="badge badge-primary prof-class-pill">Classe : ${escapeHTML(c.class_name)}</span>
                <span class="prof-time-span bold">🕒 ${cStart} - ${cEnd}</span>
              </div>
            `;
            }).join("")}
          </td>
        `;
      } else {
        return `
          <td class="timetable-teacher-free">
            <span class="badge-slot-libre">LIBRE</span>
          </td>
        `;
      }
    }).join("");

    return `<tr><td class="text-center bold" style="background: #f8fafc; color: var(--primary-deep); font-size: 0.86rem;">${escapeHTML(slot)}</td>${dayCols}</tr>`;
  }).join("");
}



// ==========================================================
// GESTION DES ÉLÈVES & PROFESSEURS
// ==========================================================
function updateStudentSelectionUI() {
  const allBoxes = Array.from(document.querySelectorAll("#students-table-body .student-row-checkbox"));
  const checkedBoxes = allBoxes.filter(cb => cb.checked);
  const btnBulk = document.getElementById("btn-bulk-delete-students");
  const countEl = document.getElementById("count-selected-students");
  const selectAll = document.getElementById("select-all-students");
  if (countEl) countEl.textContent = String(checkedBoxes.length);
  if (btnBulk) btnBulk.classList.toggle("d-none", checkedBoxes.length === 0);
  if (selectAll) {
    selectAll.checked = allBoxes.length > 0 && checkedBoxes.length === allBoxes.length;
  }
}

async function bulkDeleteSelectedStudents() {
  if (isCurrentYearClosed()) {
    return alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);
  }
  const checkedBoxes = Array.from(document.querySelectorAll("#students-table-body .student-row-checkbox:checked"));
  const matricules = checkedBoxes.map(cb => cb.value).filter(Boolean);
  if (matricules.length === 0) return;

  if (!confirm(`⚠️ Confirmation sensible : Voulez-vous supprimer définitivement ${matricules.length} élève(s) sélectionné(s) ?`)) return;
  if (!confirm(`Dernière confirmation : Supprimer ces ${matricules.length} élève(s) ?`)) return;

  const btnBulk = document.getElementById("btn-bulk-delete-students");
  if (btnBulk) { btnBulk.disabled = true; btnBulk.textContent = "⏳ Suppression..."; }

  ensureSupabaseClient();
  if (db && navigator.onLine) {
    try {
      const { error } = await db.from("students").delete().in("matricule", matricules);
      if (error) {
        if (/fetch|network|offline|timeout/i.test(error.message || "")) {
          matricules.forEach(m => queueOfflineAction("DELETE_STUDENT", { matricule: m }));
        } else {
          if (btnBulk) { btnBulk.disabled = false; }
          updateStudentSelectionUI();
          return alert("❌ Suppression impossible dans Supabase :\n" + error.message);
        }
      }
      try {
        await db.from("student_enrollments").delete().in("matricule", matricules).eq("school_year", APP_STATE.academicYear);
      } catch (enrErr) {}
    } catch (e) {
      matricules.forEach(m => queueOfflineAction("DELETE_STUDENT", { matricule: m }));
    }
  } else {
    matricules.forEach(m => queueOfflineAction("DELETE_STUDENT", { matricule: m }));
  }

  const matSet = new Set(matricules);
  APP_STATE.students = APP_STATE.students.filter(x => !matSet.has(x.matricule));
  APP_STATE._raw.students = APP_STATE._raw.students.filter(x => !matSet.has(x.matricule));
  APP_STATE._raw.enrollments = APP_STATE._raw.enrollments.filter(x => !(matSet.has(x.matricule) && x.school_year === APP_STATE.academicYear));
  try {
    localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students));
    localStorage.setItem("riviera_cached_enrollments", JSON.stringify(APP_STATE._raw.enrollments));
  } catch (e) {}
  if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

  logActivity("ELEVE", "Suppression multiple d'élèves", "Élèves", `${matricules.length} élève(s)`, matricules.join(", "), "Supprimés");
  if (btnBulk) {
    btnBulk.disabled = false;
    btnBulk.innerHTML = `🗑️ Supprimer (<span id="count-selected-students">0</span>)`;
  }
  refreshUI();
  alert(`✅ ${matricules.length} élève(s) supprimé(s) avec succès !`);
}
function setupStudentFilters() {
  document.getElementById("filter-student-search")?.addEventListener("input", renderStudentsTable);
  document.getElementById("filter-student-class")?.addEventListener("change", renderStudentsTable);

  const sortSelect = document.getElementById("filter-student-sort");
  sortSelect?.addEventListener("change", renderStudentsTable);

  // Tri rapide au clic direct sur l'en-tête "Matricule ⬍"
  document.getElementById("th-sort-matricule")?.addEventListener("click", () => {
    if (!sortSelect) return;
    sortSelect.value = sortSelect.value === "mat-asc" ? "mat-desc" : "mat-asc";
    renderStudentsTable();
  });

  // Tri rapide au clic direct sur l'en-tête "Nom ⬍"
  document.getElementById("th-sort-lastname")?.addEventListener("click", () => {
    if (!sortSelect) return;
    sortSelect.value = sortSelect.value === "name-asc" ? "name-desc" : "name-asc";
    renderStudentsTable();
  });
  document.getElementById("select-all-students")?.addEventListener("change", (e) => {
    document.querySelectorAll("#students-table-body .student-row-checkbox").forEach(cb => { cb.checked = e.target.checked; });
    updateStudentSelectionUI();
  });
  document.getElementById("students-table-body")?.addEventListener("change", (e) => {
    if (e.target.classList.contains("student-row-checkbox")) updateStudentSelectionUI();
  });
  document.getElementById("btn-bulk-delete-students")?.addEventListener("click", bulkDeleteSelectedStudents);
}

function generateNextMatricule(additionalOffset = 0, extraExistingSet = null) {
  const yearSource = String(APP_STATE.academicYear || new Date().getFullYear());
  const currentYear = /^\d{4}/.test(yearSource) ? yearSource.slice(0, 4) : String(new Date().getFullYear());
  const prefix = `${currentYear}-`;
  const existingSet = new Set(APP_STATE.students.map(s => String(s.matricule || "").trim()).filter(Boolean));
  if (extraExistingSet) extraExistingSet.forEach(m => existingSet.add(m));

  let maxNum = 0;
  existingSet.forEach(mat => {
    if (mat.startsWith(prefix)) {
      const parsed = parseInt(mat.substring(prefix.length), 10);
      if (!isNaN(parsed) && parsed > maxNum && parsed < 100000) maxNum = parsed;
    } else if (mat.startsWith(`M${currentYear}`)) {
      const parsed = parseInt(mat.substring(`M${currentYear}`.length), 10);
      if (!isNaN(parsed) && parsed > maxNum && parsed < 100000) maxNum = parsed;
    } else {
      const match = mat.match(/(\d{1,4})$/);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (!isNaN(parsed) && parsed > maxNum && parsed < 100000) maxNum = parsed;
      }
    }
  });

  let seq = maxNum + 1 + additionalOffset;
  let candidate = prefix + String(seq).padStart(3, "0");
  while (existingSet.has(candidate)) {
    seq += 1;
    candidate = prefix + String(seq).padStart(3, "0");
  }
  return candidate;
}

function setupInlineRowAdditions() {
  document.getElementById("btn-add-student-inline")?.addEventListener("click", () => {
    const tbody = document.getElementById("students-table-body");
    if (document.getElementById("row-new-student")) return;

    const nextMatricule = generateNextMatricule();
    const tr = document.createElement("tr");
    tr.id = "row-new-student";
    tr.className = "new-row-inline";

    tr.innerHTML = `
      <td></td>
      <td><strong>${nextMatricule}</strong></td>
      <td><input type="text" id="new-std-lastname" placeholder="NOM" required></td>
      <td><input type="text" id="new-std-firstname" placeholder="Prénom" required></td>
      <td>
        <select id="new-std-gender">
          <option value="Féminin">Féminin</option>
          <option value="Masculin">Masculin</option>
        </select>
      </td>
      <td><input type="text" id="new-std-dob" placeholder="Ex: 12 mars 2014"></td>
      <td><input type="text" id="new-std-pob" placeholder="Ex: Lomé"></td>
      <td>
        <select id="new-std-class">
          ${APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("")}
        </select>
      </td>
      <td><span class="badge badge-success">Nouveau</span></td>
      <td class="text-center">
        <button class="btn-inline-action btn-inline-save" id="btn-save-inline-student" title="Enregistrer">✔</button>
        <button class="btn-inline-action btn-inline-cancel" id="btn-cancel-inline-student" title="Annuler">✖</button>
      </td>
    `;

    tbody.prepend(tr);
    document.getElementById("new-std-lastname").focus();

    document.getElementById("btn-save-inline-student").addEventListener("click", async () => {
      if (isCurrentYearClosed()) {
        return alert(`⛔ L'année scolaire ${APP_STATE.academicYear} est clôturée et archivée (lecture seule).`);
      }
      const btnSave = document.getElementById("btn-save-inline-student");
      const lName = document.getElementById("new-std-lastname").value.trim().toUpperCase();
      const fName = document.getElementById("new-std-firstname").value.trim();
      const gender = document.getElementById("new-std-gender").value;
      const dobVal = document.getElementById("new-std-dob").value.trim();
      const pobVal = document.getElementById("new-std-pob").value.trim();
      const cls = document.getElementById("new-std-class").value;

      if (!lName || !fName) return alert("Veuillez renseigner le Nom et le Prénom.");

      btnSave.disabled = true;
      btnSave.textContent = "⏳";

      const newStudentPayload = {
        matricule: nextMatricule,
        last_name: lName,
        first_name: fName,
        gender: gender,
        dob: dobVal,
        pob: pobVal,
        class_name: cls,
        status: "Passant",
        counsel_decision: "Admis(e)",
        school_year: APP_STATE.academicYear
      };

      let insertedId = Date.now();

      if (db && navigator.onLine) {
        try {
          let { data, error } = await db.from("students").insert([newStudentPayload]).select();
          if (error && /school_year/i.test(error.message || "")) {
            const { school_year, ...legacyPayload } = newStudentPayload;
            ({ data, error } = await db.from("students").insert([legacyPayload]).select());
          }
          if (error) {
            console.error("❌ Erreur insertion élève Supabase :", error);
            queueOfflineAction("INSERT_STUDENT", newStudentPayload);
          } else if (data && data.length > 0) {
            insertedId = data[0].id;
          }
          // Enregistrer aussi dans student_enrollments si disponible
          try {
            await db.from("student_enrollments").upsert({
              matricule: nextMatricule,
              last_name: lName,
              first_name: fName,
              gender, dob: dobVal, pob: pobVal,
              class_name: cls,
              school_year: APP_STATE.academicYear,
              status: "Nouveau",
              counsel_decision: "Admis(e)"
            }, { onConflict: "matricule,school_year" });
          } catch (enrErr) {}
        } catch (fetchErr) {
          queueOfflineAction("INSERT_STUDENT", newStudentPayload);
        }
      } else {
        queueOfflineAction("INSERT_STUDENT", newStudentPayload);
      }

      const studentObj = {
        id: insertedId,
        matricule: nextMatricule,
        lastName: lName,
        firstName: fName,
        sex: gender,
        dob: dobVal,
        pob: pobVal,
        class: cls,
        status: "Nouveau",
        decision: "Admis(e)",
        school_year: APP_STATE.academicYear
      };

      if (!APP_STATE.students.some(s => s.matricule === nextMatricule)) {
        APP_STATE.students.push(studentObj);
      }
      APP_STATE._raw.students.push(studentObj);
      APP_STATE._raw.enrollments.push(studentObj);
      logActivity("ELEVE", "Nouvelle inscription", "Élève", `${lName} ${fName} (${nextMatricule})`, null, `Classe ${cls} (${APP_STATE.academicYear})`);

      try { localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students)); } catch (e) {}

      tr.remove();
      refreshUI();
    });

    document.getElementById("btn-cancel-inline-student").addEventListener("click", () => tr.remove());
  });

  document.getElementById("btn-add-teacher-inline")?.addEventListener("click", () => {
    const tbody = document.getElementById("teachers-table-body");
    if (document.getElementById("row-new-teacher")) return;

    const tr = document.createElement("tr");
    tr.id = "row-new-teacher";
    tr.className = "new-row-inline";

    tr.innerHTML = `
      <td></td>
      <td><input type="text" id="new-tch-name" placeholder="Nom du Professeur (ex: M. Koffi)" required></td>
      <td><input type="text" id="new-tch-subjects" placeholder="Matières (ex: Mathématiques)"></td>
      <td><input type="text" id="new-tch-classes" placeholder="Classes (ex: 6e, 5e)"></td>
      <td><input type="password" id="new-tch-code" placeholder="Code initial (6 caractères min.)" minlength="6" autocomplete="new-password" required></td>
      <td class="text-center">
        <button class="btn-inline-action btn-inline-save" id="btn-save-inline-teacher" title="Enregistrer">✔</button>
        <button class="btn-inline-action btn-inline-cancel" id="btn-cancel-inline-teacher" title="Annuler">✖</button>
      </td>
    `;

    tbody.prepend(tr);
    document.getElementById("new-tch-name").focus();

    document.getElementById("btn-save-inline-teacher").addEventListener("click", async () => {
      const btnSave = document.getElementById("btn-save-inline-teacher");
      const name = document.getElementById("new-tch-name").value.trim();
      const subs = document.getElementById("new-tch-subjects").value.trim() || "Général";
      const cls = document.getElementById("new-tch-classes").value.trim() || "6e";
      const initialCodeInput = document.getElementById("new-tch-code");
      const initialCode = initialCodeInput?.value || "";

      if (!name) return alert("Veuillez renseigner le nom du professeur.");
      if (initialCode.length < 6) return alert("Le code initial doit contenir au moins 6 caractères.");
      if (!APP_STATE.currentUser || APP_STATE.currentUser.role !== "admin") return alert("Action réservée à la Direction.");
      if (!db || !navigator.onLine) return alert("La création d’un compte professeur requiert une connexion Internet.");

      btnSave.disabled = true;
      btnSave.textContent = "⏳";
      try {
        const { data, error } = await db.functions.invoke("create-teacher-account", {
          body: { name, subjects: subs, classes: cls, access_code: initialCode },
        });
        initialCodeInput.value = "";
        if (error || !data?.teacher) {
          btnSave.disabled = false;
          btnSave.textContent = "✔";
          return alert("Création du compte impossible : " + (error?.message || data?.error || "erreur serveur"));
        }
        APP_STATE.teachers.push(data.teacher);
      } catch (error) {
        initialCodeInput.value = "";
        btnSave.disabled = false;
        btnSave.textContent = "✔";
        return alert("Création du compte impossible. Réessayez lorsque le réseau sera disponible.");
      }
      try { localStorage.setItem("riviera_cached_teachers", JSON.stringify(APP_STATE.teachers)); } catch (e) {}

      tr.remove();
      refreshUI();
    });

    document.getElementById("btn-cancel-inline-teacher").addEventListener("click", () => tr.remove());
  });
}

function renderStudentsTable() {
  const tbody = document.getElementById("students-table-body");
  if (!tbody) return;

  const search = (document.getElementById("filter-student-search")?.value || "").toLowerCase().trim();
  const cls = document.getElementById("filter-student-class")?.value || "";
  const sortOption = document.getElementById("filter-student-sort")?.value || "mat-asc";

  let list = APP_STATE.students.filter(s => {
    const matchCls = !cls || s.class === cls;
    const lName = (s.lastName || "").toLowerCase();
    const fName = (s.firstName || "").toLowerCase();
    const mat = (s.matricule || "").toLowerCase();
    const matchTxt = !search || lName.includes(search) || fName.includes(search) || mat.includes(search);
    return matchCls && matchTxt;
  });

  // Tri intelligent et sécurisé
  list.sort((a, b) => {
    if (sortOption === "mat-asc") {
      return (a.matricule || "").localeCompare(b.matricule || "", undefined, { numeric: true, sensitivity: "base" });
    } else if (sortOption === "mat-desc") {
      return (b.matricule || "").localeCompare(a.matricule || "", undefined, { numeric: true, sensitivity: "base" });
    } else if (sortOption === "name-desc") {
      return (b.lastName || "").localeCompare(a.lastName || "");
    } else {
      return (a.lastName || "").localeCompare(b.lastName || "");
    }
  });

  tbody.innerHTML = list.map((s, idx) => `
    <tr>
      <td class="text-center"><input type="checkbox" class="student-row-checkbox" value="${escapeHTML(s.matricule)}"></td>
      <td><strong>${escapeHTML(s.matricule)}</strong></td>
      <td><strong>${escapeHTML(s.lastName)}</strong></td>
      <td>${escapeHTML(s.firstName)}</td>
      <td>${escapeHTML(s.sex || '-')}</td>
      <td>${escapeHTML(s.dob || '-')}</td>
      <td>${escapeHTML(s.pob || '-')}</td>
      <td><span class="badge badge-secondary">${escapeHTML(s.class)}</span></td>
      <td><span class="badge ${s.status === 'Parti' ? 'badge-danger' : s.status === 'Redoublant' ? 'badge-warning' : 'badge-success'}">${escapeHTML(s.status)}</span></td>
      <td class="text-center">
        <div class="action-menu-container">
          <button class="btn-action-dots" onclick="toggleActionMenu('std-m-${idx}', event)">⋮</button>
          <div id="std-m-${idx}" class="action-dropdown-menu">
            <button class="action-dropdown-item" onclick="openEditStudentModal('${escapeHTML(s.matricule)}')">✏️ Modifier</button>
            <button class="action-dropdown-item" onclick="openStudentHistoryModal('${escapeHTML(s.matricule)}')">📚 Historique scolaire</button>
            <button class="action-dropdown-item" onclick="openStudentBulletin('${escapeHTML(s.matricule)}')">📄 Voir Bulletin</button>
            <button class="action-dropdown-item danger" onclick="deleteStudentConfirmed('${escapeHTML(s.matricule)}')">🗑️ Supprimer</button>
          </div>
        </div>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="10" class="text-center text-muted">Aucun élève trouvé.</td></tr>`;
  updateStudentSelectionUI();
}

window.openEditStudentModal = function(matricule) {
  const student = APP_STATE.students.find(s => s.matricule === matricule);
  if (!student) return;

  const modal = document.getElementById("modal-edit-student");
  const origMatInput = document.getElementById("edit-std-matricule-original");
  const matInput = document.getElementById("edit-std-matricule");
  const classSel = document.getElementById("edit-std-class");
  const lNameInput = document.getElementById("edit-std-lastname");
  const fNameInput = document.getElementById("edit-std-firstname");
  const genderSel = document.getElementById("edit-std-gender");
  const statusSel = document.getElementById("edit-std-status");
  const dobInput = document.getElementById("edit-std-dob");
  const pobInput = document.getElementById("edit-std-pob");

  if (origMatInput) origMatInput.value = student.matricule;
  if (matInput) matInput.value = student.matricule;
  if (classSel) {
    classSel.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
    classSel.value = student.class;
  }
  if (lNameInput) lNameInput.value = student.lastName;
  if (fNameInput) fNameInput.value = student.firstName;
  if (genderSel) genderSel.value = student.sex || "Féminin";
  if (statusSel) statusSel.value = student.status || "Passant";
  if (dobInput) dobInput.value = student.dob || "";
  if (pobInput) pobInput.value = student.pob || "";

  modal?.classList.remove("d-none");
};

function setupEditStudentModal() {
  const modal = document.getElementById("modal-edit-student");
  const form = document.getElementById("form-edit-student");
  const btnClose = document.getElementById("btn-close-edit-student-modal");
  const btnCancel = document.getElementById("btn-cancel-edit-student");

  const closeModal = () => modal?.classList.add("d-none");
  btnClose?.addEventListener("click", closeModal);
  btnCancel?.addEventListener("click", closeModal);

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isCurrentYearClosed()) {
      return alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);
    }
    const btnSubmit = document.getElementById("btn-submit-edit-student");
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "⏳ Enregistrement...";
    }

    const origMat = document.getElementById("edit-std-matricule-original").value;
    const newMat = document.getElementById("edit-std-matricule").value.trim();
    const cls = document.getElementById("edit-std-class").value;
    const lName = document.getElementById("edit-std-lastname").value.trim().toUpperCase();
    const fName = document.getElementById("edit-std-firstname").value.trim();
    const gender = document.getElementById("edit-std-gender").value;
    const status = document.getElementById("edit-std-status").value;
    const dob = document.getElementById("edit-std-dob").value.trim();
    const pob = document.getElementById("edit-std-pob").value.trim();

    if (!newMat || !lName || !fName) {
      alert("Le matricule, le nom et le prénom sont obligatoires.");
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "💾 Enregistrer les modifications";
      }
      return;
    }

    const payload = {
      matricule: newMat,
      last_name: lName,
      first_name: fName,
      gender: gender,
      class_name: cls,
      status: status,
      dob: dob,
      pob: pob
    };

    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    ensureSupabaseClient();

    if (db && navigator.onLine) {
      try {
        const { data, error } = await db
          .from("students")
          .update(payload)
          .eq("matricule", origMat)
          .select();

        if (error) {
          console.error("❌ Erreur mise à jour élève Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            isOfflineQueued = true;
            queueOfflineAction("UPDATE_STUDENT", { originalMatricule: origMat, ...payload });
          } else {
            supabaseErrorMsg = error.message || "Erreur Supabase";
          }
        } else if (!data || data.length === 0) {
          supabaseErrorMsg = `Élève introuvable dans Supabase (${origMat}) ou bloqué par RLS.`;
        } else {
          saveSuccess = true;
        }
      } catch (err) {
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_STUDENT", { originalMatricule: origMat, ...payload });
      }
    } else {
      // Support hors-ligne garanti
      isOfflineQueued = true;
      queueOfflineAction("UPDATE_STUDENT", { originalMatricule: origMat, ...payload });
    }

    if (!saveSuccess && !isOfflineQueued) {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "💾 Enregistrer les modifications";
      }
      alert("❌ Échec de modification dans Supabase :\n" + supabaseErrorMsg);
      return;
    }

    // Mise à jour immédiate de la mémoire locale
    const idx = APP_STATE.students.findIndex(s => s.matricule === origMat);
    if (idx !== -1) {
      const updatedObj = {
        ...APP_STATE.students[idx],
        matricule: newMat,
        lastName: lName,
        firstName: fName,
        sex: gender,
        class: cls,
        status: status,
        dob: dob,
        pob: pob
      };
      APP_STATE.students[idx] = updatedObj;
      const rawIdx = APP_STATE._raw.students.findIndex(s => s.matricule === origMat);
      if (rawIdx !== -1) APP_STATE._raw.students[rawIdx] = { ...APP_STATE._raw.students[rawIdx], ...updatedObj };
      const enrIdx = APP_STATE._raw.enrollments.findIndex(e => e.matricule === origMat && e.school_year === APP_STATE.academicYear);
      if (enrIdx !== -1) APP_STATE._raw.enrollments[enrIdx] = { ...APP_STATE._raw.enrollments[enrIdx], ...updatedObj };
      if (saveSuccess && db && navigator.onLine) {
        try {
          await db.from("student_enrollments").update(payload).eq("matricule", origMat).eq("school_year", APP_STATE.academicYear);
        } catch (enrErr) {}
      }
      try {
        localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students));
        localStorage.setItem("riviera_cached_enrollments", JSON.stringify(APP_STATE._raw.enrollments));
      } catch (e) {}
    }
    if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

    // Si le matricule a été modifié, mettre à jour les liaisons locales et Supabase
    if (origMat !== newMat) {
      APP_STATE.grades.forEach(g => {
        if (g.student_matricule === origMat) g.student_matricule = newMat;
      });
      APP_STATE.attendance.forEach(a => {
        if (a.student_matricule === origMat) {
          a.student_matricule = newMat;
          a.student_name = `${lName} ${fName}`;
        }
      });

      if (saveSuccess && db && navigator.onLine) {
        try {
          await db.from("grades").update({ student_matricule: newMat }).eq("student_matricule", origMat);
          await db.from("attendance").update({ student_matricule: newMat, student_name: `${lName} ${fName}` }).eq("student_matricule", origMat);
        } catch (err) {
          console.warn("⚠️ Changement de matricule non propagé sur grades/attendance :", err);
        }
      }

      try {
        localStorage.setItem("riviera_cached_grades", JSON.stringify(APP_STATE.grades));
        localStorage.setItem("riviera_cached_attendance", JSON.stringify(APP_STATE.attendance));
      } catch (e) {}
    }

    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "💾 Enregistrer les modifications";
    }

    closeModal();
    refreshUI();

    if (saveSuccess) {
      alert("✅ Fiche élève modifiée et confirmée dans Supabase !");
    } else {
      alert("ℹ️ Fiche élève modifiée localement (hors-ligne). Synchronisation dès que la connexion est rétablie.");
    }
  });
}

// Initialisation immédiate des écouteurs de la modale
setupEditStudentModal();

window.openStudentBulletin = function(matricule) {
  document.querySelector('[data-target="section-admin-bulletins"]')?.click();
  const sel = document.getElementById("bulletin-select-student");
  if (sel) sel.value = matricule;
  loadBulletinForStudent(matricule);
};

window.deleteStudentConfirmed = async function(matricule) {
  if (isCurrentYearClosed()) return alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);
  const std = APP_STATE.students.find(x => x.matricule === matricule);
  const label = std ? `${std.lastName} ${std.firstName} (${matricule})` : matricule;
  if (!confirm(`⚠️ Confirmation sensible : Voulez-vous vraiment supprimer définitivement l'élève ${label} ?`)) return;
  if (!confirm(`Dernière confirmation : Supprimer ${label} ainsi que son inscription actuelle ?`)) return;
  ensureSupabaseClient();
  if (db && navigator.onLine) {
    try {
      const { error } = await db.from("students").delete().eq("matricule", matricule);
      if (error) {
        console.error("❌ Erreur suppression élève Supabase :", error);
        if (/fetch|network|offline|timeout/i.test(error.message || "")) {
          queueOfflineAction("DELETE_STUDENT", { matricule });
        } else {
          alert("❌ Suppression impossible dans Supabase :\n" + error.message);
          return;
        }
      }
      try {
        await db.from("student_enrollments").delete().eq("matricule", matricule).eq("school_year", APP_STATE.academicYear);
      } catch (enrErr) {}
    } catch (e) {
      queueOfflineAction("DELETE_STUDENT", { matricule });
    }
  } else {
    queueOfflineAction("DELETE_STUDENT", { matricule });
  }
  APP_STATE.students = APP_STATE.students.filter(x => x.matricule !== matricule);
  APP_STATE._raw.students = APP_STATE._raw.students.filter(x => x.matricule !== matricule);
  APP_STATE._raw.enrollments = APP_STATE._raw.enrollments.filter(x => !(x.matricule === matricule && x.school_year === APP_STATE.academicYear));
  try {
    localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students));
    localStorage.setItem("riviera_cached_enrollments", JSON.stringify(APP_STATE._raw.enrollments));
  } catch (e) {}
  if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);
  logActivity("ELEVE", "Suppression élève", "Élève", label, std ? `Classe ${std.class}` : null, "Supprimé");
  refreshUI();
};

window.deleteTeacherConfirmed = async function(teacherId) {
  const tch = APP_STATE.teachers.find(x => Number(x.id) === Number(teacherId));
  const label = tch ? `${tch.name} (Classes : ${tch.classes || "—"})` : `ID ${teacherId}`;
  if (!confirm(`⚠️ Confirmation sensible : Voulez-vous vraiment supprimer le professeur ${label} et désactiver son accès ?`)) return;
  ensureSupabaseClient();
  if (db && navigator.onLine) {
    try {
      const { error: fnErr } = await db.functions.invoke("create-teacher-account", {
        body: { action: "delete", teacher_id: Number(teacherId) }
      });
      if (fnErr) {
        const { error } = await db.from("teachers").delete().eq("id", teacherId);
        if (error) {
          console.error("❌ Erreur suppression professeur Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            queueOfflineAction("DELETE_TEACHER", { id: teacherId });
          } else {
            alert("❌ Suppression impossible dans Supabase :\n" + error.message);
            return;
          }
        }
      }
    } catch (e) {
      queueOfflineAction("DELETE_TEACHER", { id: teacherId });
    }
  } else {
    queueOfflineAction("DELETE_TEACHER", { id: teacherId });
  }
  APP_STATE.teachers = APP_STATE.teachers.filter(x => Number(x.id) !== Number(teacherId));
  try { localStorage.setItem("riviera_cached_teachers", JSON.stringify(APP_STATE.teachers)); } catch (e) {}
  logActivity("PROF", "Suppression professeur", "Professeur", tch?.name || String(teacherId), label, "Supprimé");
  refreshUI();
};

async function refreshTeacherAuthStatuses() {
  if (APP_STATE.currentUser?.role !== "admin" || !db || !navigator.onLine) return;
  try {
    const { data, error } = await db.functions.invoke("create-teacher-account", {
      body: { action: "audit_status" }
    });
    if (!error && data?.statuses) {
      APP_STATE.teacherAuthStatuses = data.statuses;
      renderTeachersTable();
    }
  } catch (e) {}
}

function updateTeacherSelectionUI() {
  const allBoxes = Array.from(document.querySelectorAll("#teachers-table-body .teacher-row-checkbox"));
  const checkedBoxes = allBoxes.filter(cb => cb.checked);
  const btnBulk = document.getElementById("btn-bulk-delete-teachers");
  const countEl = document.getElementById("count-selected-teachers");
  const selectAll = document.getElementById("select-all-teachers");
  if (countEl) countEl.textContent = String(checkedBoxes.length);
  if (btnBulk) btnBulk.classList.toggle("d-none", checkedBoxes.length === 0);
  if (selectAll) selectAll.checked = allBoxes.length > 0 && checkedBoxes.length === allBoxes.length;
}

async function bulkDeleteSelectedTeachers() {
  if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
  const ids = Array.from(document.querySelectorAll("#teachers-table-body .teacher-row-checkbox:checked"))
    .map(cb => Number(cb.value))
    .filter(id => Number.isInteger(id) && id > 0);
  if (ids.length === 0) return;

  if (!confirm(`⚠️ Confirmation sensible : Voulez-vous supprimer définitivement ${ids.length} professeur(s) sélectionné(s) et désactiver leurs accès ?`)) return;
  if (!confirm(`Dernière confirmation : Supprimer ces ${ids.length} professeur(s) ?`)) return;

  const btnBulk = document.getElementById("btn-bulk-delete-teachers");
  if (btnBulk) { btnBulk.disabled = true; btnBulk.textContent = "⏳ Suppression..."; }

  ensureSupabaseClient();
  const deletedIds = [];
  for (const teacherId of ids) {
    if (db && navigator.onLine) {
      try {
        const { error: fnErr } = await db.functions.invoke("create-teacher-account", {
          body: { action: "delete", teacher_id: teacherId }
        });
        if (fnErr) {
          const { error } = await db.from("teachers").delete().eq("id", teacherId);
          if (error) {
            if (/fetch|network|offline|timeout/i.test(error.message || "")) {
              queueOfflineAction("DELETE_TEACHER", { id: teacherId });
            } else {
              alert(`❌ Erreur suppression professeur ID ${teacherId} : ${error.message}`);
              continue;
            }
          }
        }
      } catch (e) {
        queueOfflineAction("DELETE_TEACHER", { id: teacherId });
      }
    } else {
      queueOfflineAction("DELETE_TEACHER", { id: teacherId });
    }
    deletedIds.push(teacherId);
  }

  const delSet = new Set(deletedIds);
  APP_STATE.teachers = APP_STATE.teachers.filter(x => !delSet.has(Number(x.id)));
  try { localStorage.setItem("riviera_cached_teachers", JSON.stringify(APP_STATE.teachers)); } catch (e) {}
  logActivity("PROF", "Suppression multiple de professeurs", "Professeurs", `${deletedIds.length} professeur(s)`, deletedIds.join(", "), "Supprimés");

  if (btnBulk) {
    btnBulk.disabled = false;
    btnBulk.innerHTML = `🗑️ Supprimer (<span id="count-selected-teachers">0</span>)`;
  }
  refreshUI();
  alert(`✅ ${deletedIds.length} professeur(s) supprimé(s) avec succès !`);
}
function renderTeachersTable() {
  const tbody = document.getElementById("teachers-table-body");
  if (!tbody) return;

  tbody.innerHTML = APP_STATE.teachers.map((t, idx) => {
    const authInfo = APP_STATE.teacherAuthStatuses?.[String(t.id)];
    const authBadge = !navigator.onLine
      ? `<span class="badge badge-secondary">Hors ligne</span>`
      : !authInfo
        ? `<span class="badge badge-secondary">⏳ Vérif…</span>`
        : authInfo.hasAuth && authInfo.roleMatch
          ? `<span class="badge badge-success">✅ Compte actif</span>`
          : `<span class="badge badge-danger">⚠️ À activer</span>`;
    return `
    <tr>
      <td class="text-center"><input type="checkbox" class="teacher-row-checkbox" value="${Number(t.id)}"></td>
      <td><strong>${escapeHTML(t.name)}</strong></td>
      <td><span class="badge badge-secondary">${escapeHTML(t.subjects || 'Général')}</span></td>
      <td><span class="badge badge-primary">${escapeHTML(t.classes || 'Toutes')}</span></td>
      <td class="text-center">${authBadge}</td>
      <td class="text-center">
        <button class="btn btn-sm btn-secondary" onclick="openTeacherAssignModal(${Number(t.id)})">✏️ Modifier / Accès</button>
      </td>
      <td class="text-center">
        <div class="action-menu-container">
          <button class="btn-action-dots" onclick="toggleActionMenu('teacher-menu-${idx}', event)">⋮</button>
          <div id="teacher-menu-${idx}" class="action-dropdown-menu">
            <button class="action-dropdown-item" onclick="openTeacherAssignModal(${Number(t.id)})">✏️ Modifier & Compte Auth</button>
            <button class="action-dropdown-item danger" onclick="deleteTeacherConfirmed(${Number(t.id)})">🗑️ Supprimer</button>
          </div>
        </div>
      </td>
    </tr>
  `;
  }).join("");
  updateTeacherSelectionUI();
}

function renderClassesAndSubjectsTables() {
  const cBody = document.getElementById("classes-table-body");
  const sBody = document.getElementById("subjects-table-body");

  // Rendu du tableau des Classes avec boutons Modifier et Supprimer
  if (cBody) {
    cBody.innerHTML = APP_STATE.classes.map(c => `
      <tr>
        <td><strong>${c}</strong></td>
        <td class="text-center" style="white-space: nowrap;">
          <button class="btn btn-sm btn-secondary" onclick="openClassModal('${c}')" title="Modifier la classe">✏️</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteClassConfirmed('${c}')" title="Supprimer la classe">🗑️</button>
        </td>
      </tr>
    `).join("") || `<tr><td colspan="2" class="text-center text-muted">Aucune classe enregistrée.</td></tr>`;
  }

  // Rendu du tableau des Matières & Coefficients avec boutons Modifier et Supprimer
  if (sBody) {
    sBody.innerHTML = APP_STATE.subjects.map(s => `
      <tr>
        <td><strong>${s.name}</strong></td>
        <td><span class="badge badge-primary bold">Coef ${s.coef}</span></td>
        <td class="text-center" style="white-space: nowrap;">
          <button class="btn btn-sm btn-secondary" onclick="openSubjectModal('${s.name}')" title="Modifier la matière et son coefficient">✏️</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteSubjectConfirmed('${s.name}')" title="Supprimer la matière">🗑️</button>
        </td>
      </tr>
    `).join("") || `<tr><td colspan="3" class="text-center text-muted">Aucune matière enregistrée.</td></tr>`;
  }
}

// -------------------------------------------------------------
// GESTION DES CLASSES (AJOUT / MODIFICATION / SUPPRESSION)
// -------------------------------------------------------------
window.openClassModal = function(className = null) {
  const modal = document.getElementById("modal-manage-class");
  const title = document.getElementById("modal-class-title");
  const nameInput = document.getElementById("manage-class-name");
  const oldNameInput = document.getElementById("manage-class-old-name");

  if (className) {
    if (title) title.textContent = "✏️ Modifier la Classe";
    if (nameInput) nameInput.value = className;
    if (oldNameInput) oldNameInput.value = className;
  } else {
    if (title) title.textContent = "➕ Ajouter une Classe";
    if (nameInput) nameInput.value = "";
    if (oldNameInput) oldNameInput.value = "";
  }

  modal?.classList.remove("d-none");
  nameInput?.focus();
};

window.deleteClassConfirmed = async function(className) {
  const enrolledCount = APP_STATE.students.filter(s => s.class === className).length;
  const warningText = enrolledCount > 0
    ? `⚠️ Attention : La classe "${className}" contient actuellement ${enrolledCount} élève(s) inscrit(s).\n\nConfirmez-vous malgré tout la suppression de la classe "${className}" ?`
    : `⚠️ Confirmation sensible : Confirmez-vous la suppression de la classe "${className}" ?`;
  if (!confirm(warningText)) return;
  if (enrolledCount > 0 && !confirm(`Dernière confirmation : supprimer la classe "${className}" (${enrolledCount} élève(s) rattaché(s)) ?`)) return;

  ensureSupabaseClient();
  if (db && navigator.onLine) {
    try {
      const { error } = await db.from("classes").delete().eq("name", className);
      if (error) {
        console.error("❌ Erreur suppression classe Supabase :", error);
        if (/fetch|network|offline|timeout/i.test(error.message || "")) {
          queueOfflineAction("DELETE_CLASS", { name: className });
        } else {
          alert("❌ Suppression de la classe impossible dans Supabase :\n" + error.message);
          return;
        }
      }
    } catch (e) {
      queueOfflineAction("DELETE_CLASS", { name: className });
    }
  } else {
    queueOfflineAction("DELETE_CLASS", { name: className });
  }

  APP_STATE.classes = APP_STATE.classes.filter(c => c !== className);
  try { localStorage.setItem("riviera_cached_classes", JSON.stringify(APP_STATE.classes)); } catch (e) {}
  logActivity("PROF", "Suppression classe", "Classe", className, `${enrolledCount} élève(s)`, "Supprimée");
  refreshUI();
};

// -------------------------------------------------------------
// GESTION DES MATIÈRES & COEFFICIENTS
// -------------------------------------------------------------
window.openSubjectModal = function(subjectName = null) {
  const modal = document.getElementById("modal-manage-subject");
  const title = document.getElementById("modal-subject-title");
  const nameInput = document.getElementById("manage-subject-name");
  const coefInput = document.getElementById("manage-subject-coef");
  const oldNameInput = document.getElementById("manage-subject-old-name");

  if (subjectName) {
    const existing = APP_STATE.subjects.find(s => s.name === subjectName);
    if (title) title.textContent = "✏️ Modifier la Matière & Coef";
    if (nameInput) nameInput.value = subjectName;
    if (coefInput) coefInput.value = existing ? existing.coef : 2;
    if (oldNameInput) oldNameInput.value = subjectName;
  } else {
    if (title) title.textContent = "➕ Ajouter une Matière";
    if (nameInput) nameInput.value = "";
    if (coefInput) coefInput.value = 2;
    if (oldNameInput) oldNameInput.value = "";
  }

  modal?.classList.remove("d-none");
  nameInput?.focus();
};

window.deleteSubjectConfirmed = async function(subjectName) {
  if (confirm(`Confirmez-vous la suppression de la matière "${subjectName}" ?`)) {
    ensureSupabaseClient();
    if (db && navigator.onLine) {
      try {
        const { error } = await db.from("subjects").delete().eq("name", subjectName);
        if (error) {
          console.error("❌ Erreur suppression matière Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            queueOfflineAction("DELETE_SUBJECT", { name: subjectName });
          } else {
            alert("❌ Suppression de la matière impossible dans Supabase :\n" + error.message);
            return;
          }
        }
      } catch (e) {
        queueOfflineAction("DELETE_SUBJECT", { name: subjectName });
      }
    } else {
      queueOfflineAction("DELETE_SUBJECT", { name: subjectName });
    }

    APP_STATE.subjects = APP_STATE.subjects.filter(s => s.name !== subjectName);
    try { localStorage.setItem("riviera_cached_subjects", JSON.stringify(APP_STATE.subjects)); } catch (e) {}
    refreshUI();
  }
};

// -------------------------------------------------------------
// INITIALISATION DES ÉCOUTEURS POUR CLASSES ET MATIÈRES
// -------------------------------------------------------------
function setupClassAndSubjectManagement() {
  // Boutons d'ouverture depuis la page
  document.getElementById("btn-add-class-item")?.addEventListener("click", () => openClassModal());
  document.getElementById("btn-add-subject-item")?.addEventListener("click", () => openSubjectModal());

  // Fermetures modale classe
  const classModal = document.getElementById("modal-manage-class");
  const closeClass = () => classModal?.classList.add("d-none");
  document.getElementById("btn-close-class-modal")?.addEventListener("click", closeClass);
  document.getElementById("btn-cancel-class-modal")?.addEventListener("click", closeClass);

  // Soumission modale classe
  document.getElementById("form-manage-class")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("manage-class-name");
    const oldNameInput = document.getElementById("manage-class-old-name");
    const newName = nameInput ? nameInput.value.trim() : "";
    const oldName = oldNameInput ? oldNameInput.value.trim() : "";

    if (!newName) return;

    if (!oldName && APP_STATE.classes.includes(newName)) {
      return alert(`La classe "${newName}" existe déjà.`);
    }

    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    ensureSupabaseClient();

    if (oldName) {
      if (db && navigator.onLine) {
        try {
          const { data, error } = await db
            .from("classes")
            .update({ name: newName })
            .eq("name", oldName)
            .select();

          if (error) {
            if (/fetch|network|offline|timeout/i.test(error.message || "")) {
              isOfflineQueued = true;
              queueOfflineAction("UPDATE_CLASS", { oldName, newName });
            } else {
              supabaseErrorMsg = error.message;
            }
          } else if (!data || data.length === 0) {
            supabaseErrorMsg = `Classe "${oldName}" introuvable dans Supabase.`;
          } else {
            saveSuccess = true;
          }
        } catch (err) {
          isOfflineQueued = true;
          queueOfflineAction("UPDATE_CLASS", { oldName, newName });
        }
      } else {
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_CLASS", { oldName, newName });
      }
    } else {
      if (db && navigator.onLine) {
        try {
          const { error } = await db.from("classes").insert([{ name: newName }]);
          if (error) {
            if (/fetch|network|offline|timeout/i.test(error.message || "")) {
              isOfflineQueued = true;
              queueOfflineAction("INSERT_CLASS", { name: newName });
            } else {
              supabaseErrorMsg = error.message;
            }
          } else {
            saveSuccess = true;
          }
        } catch (err) {
          isOfflineQueued = true;
          queueOfflineAction("INSERT_CLASS", { name: newName });
        }
      } else {
        isOfflineQueued = true;
        queueOfflineAction("INSERT_CLASS", { name: newName });
      }
    }

    if (!saveSuccess && !isOfflineQueued) {
      return alert("❌ Erreur Supabase (Classe) :\n" + supabaseErrorMsg);
    }

    if (oldName) {
      const idx = APP_STATE.classes.indexOf(oldName);
      if (idx !== -1) APP_STATE.classes[idx] = newName;

      APP_STATE.students.forEach(s => {
        if (s.class === oldName) s.class = newName;
      });

      if (saveSuccess && oldName !== newName && db && navigator.onLine) {
        try {
          await db.from("students").update({ class_name: newName }).eq("class_name", oldName);
        } catch (err) {
          console.warn("⚠️ Renommage classe non propagé sur students :", err);
        }
      }
    } else {
      APP_STATE.classes.push(newName);
    }

    try {
      localStorage.setItem("riviera_cached_classes", JSON.stringify(APP_STATE.classes));
      localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students));
    } catch (err) {}

    closeClass();
    refreshUI();
    alert(
      saveSuccess
        ? "✅ Classe enregistrée et confirmée dans Supabase !"
        : "ℹ️ Classe enregistrée localement (hors-ligne). Synchronisation dès le retour d'Internet."
    );
  });

  // Fermetures modale matière
  const subjectModal = document.getElementById("modal-manage-subject");
  const closeSubject = () => subjectModal?.classList.add("d-none");
  document.getElementById("btn-close-subject-modal")?.addEventListener("click", closeSubject);
  document.getElementById("btn-cancel-subject-modal")?.addEventListener("click", closeSubject);

  // Soumission modale matière
  document.getElementById("form-manage-subject")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("manage-subject-name");
    const coefInput = document.getElementById("manage-subject-coef");
    const oldNameInput = document.getElementById("manage-subject-old-name");

    const newName = nameInput ? nameInput.value.trim() : "";
    const newCoef = coefInput ? parseInt(coefInput.value, 10) || 1 : 1;
    const oldName = oldNameInput ? oldNameInput.value.trim() : "";

    if (!newName) return;

    if (!oldName && APP_STATE.subjects.some(s => s.name === newName)) {
      return alert(`La matière "${newName}" existe déjà.`);
    }

    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    ensureSupabaseClient();

    if (oldName) {
      if (db && navigator.onLine) {
        try {
          const { data, error } = await db
            .from("subjects")
            .update({ name: newName, default_coef: newCoef })
            .eq("name", oldName)
            .select();

          if (error) {
            if (/fetch|network|offline|timeout/i.test(error.message || "")) {
              isOfflineQueued = true;
              queueOfflineAction("UPDATE_SUBJECT", { oldName, newName, default_coef: newCoef });
            } else {
              supabaseErrorMsg = error.message;
            }
          } else if (!data || data.length === 0) {
            supabaseErrorMsg = `Matière "${oldName}" introuvable dans Supabase.`;
          } else {
            saveSuccess = true;
          }
        } catch (err) {
          isOfflineQueued = true;
          queueOfflineAction("UPDATE_SUBJECT", { oldName, newName, default_coef: newCoef });
        }
      } else {
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_SUBJECT", { oldName, newName, default_coef: newCoef });
      }
    } else {
      if (db && navigator.onLine) {
        try {
          const { error } = await db.from("subjects").insert([{ name: newName, default_coef: newCoef }]);
          if (error) {
            if (/fetch|network|offline|timeout/i.test(error.message || "")) {
              isOfflineQueued = true;
              queueOfflineAction("INSERT_SUBJECT", { name: newName, default_coef: newCoef });
            } else {
              supabaseErrorMsg = error.message;
            }
          } else {
            saveSuccess = true;
          }
        } catch (err) {
          isOfflineQueued = true;
          queueOfflineAction("INSERT_SUBJECT", { name: newName, default_coef: newCoef });
        }
      } else {
        isOfflineQueued = true;
        queueOfflineAction("INSERT_SUBJECT", { name: newName, default_coef: newCoef });
      }
    }

    if (!saveSuccess && !isOfflineQueued) {
      return alert("❌ Erreur Supabase (Matière) :\n" + supabaseErrorMsg);
    }

    if (oldName) {
      const sub = APP_STATE.subjects.find(s => s.name === oldName);
      if (sub) {
        sub.name = newName;
        sub.coef = newCoef;
      }
      if (saveSuccess && oldName !== newName && db && navigator.onLine) {
        try {
          await db.from("grades").update({ subject_name: newName }).eq("subject_name", oldName);
        } catch (err) {
          console.warn("⚠️ Renommage matière non propagé sur grades :", err);
        }
      }
    } else {
      APP_STATE.subjects.push({ name: newName, coef: newCoef });
    }

    try { localStorage.setItem("riviera_cached_subjects", JSON.stringify(APP_STATE.subjects)); } catch (err) {}

    closeSubject();
    refreshUI();
    alert(
      saveSuccess
        ? "✅ Matière et coefficient confirmés dans Supabase !"
        : "ℹ️ Matière enregistrée localement (hors-ligne). Synchronisation dès le retour d'Internet."
    );
  });
}

// Lancement immédiat des écouteurs
setupClassAndSubjectManagement();

function setupTeacherAssignmentsModal() {
  const modal = document.getElementById("modal-teacher-assignment");
  document.getElementById("select-all-teachers")?.addEventListener("change", (e) => {
    document.querySelectorAll("#teachers-table-body .teacher-row-checkbox").forEach(cb => { cb.checked = e.target.checked; });
    updateTeacherSelectionUI();
  });
  document.getElementById("teachers-table-body")?.addEventListener("change", (e) => {
    if (e.target.classList.contains("teacher-row-checkbox")) updateTeacherSelectionUI();
  });
  document.getElementById("btn-bulk-delete-teachers")?.addEventListener("click", bulkDeleteSelectedTeachers);
  document.getElementById("btn-close-assign-modal")?.addEventListener("click", () => modal.classList.add("d-none"));
  document.getElementById("btn-cancel-assign")?.addEventListener("click", () => modal.classList.add("d-none"));

  document.getElementById("btn-reset-teacher-auth")?.addEventListener("click", async () => {
    const teacherId = Number(APP_STATE.currentTeacherAssignId);
    const codeInput = document.getElementById("assign-teacher-reset-code");
    const statusEl = document.getElementById("assign-teacher-auth-status");
    const btn = document.getElementById("btn-reset-teacher-auth");
    const code = codeInput?.value || "";
    if (!teacherId) return;
    if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
    if (!db || !navigator.onLine) return alert("Une connexion Internet est requise pour activer ou réinitialiser un compte professeur.");
    if (code.length < 6) return alert("Le code d'accès doit contenir au moins 6 caractères.");

    if (btn) btn.disabled = true;
    if (statusEl) statusEl.textContent = "Mise à jour sécurisée du compte Auth…";
    try {
      const { data, error } = await db.functions.invoke("create-teacher-account", {
        body: { action: "ensure_or_reset", teacher_id: teacherId, access_code: code }
      });
      if (codeInput) codeInput.value = "";
      if (error || data?.error) {
        if (statusEl) statusEl.textContent = `❌ ${error?.message || data?.error || "Échec"}`;
        return alert("Impossible d'activer ou réinitialiser le compte : " + (error?.message || data?.error || "Vérifiez le déploiement de la fonction Edge create-teacher-account."));
      }
      APP_STATE.teacherAuthStatuses[String(teacherId)] = { hasAuth: true, roleMatch: true };
      renderTeachersTable();
      if (statusEl) statusEl.textContent = data?.mode === "created" ? "✅ Compte Auth créé et activé." : "✅ Code d'accès réinitialisé dans Supabase Auth.";
      logActivity("PROF", "Mise à jour accès Auth", "Professeur", String(teacherId), null, data?.mode === "created" ? "Compte créé" : "Code réinitialisé");
    } catch (err) {
      if (codeInput) codeInput.value = "";
      if (statusEl) statusEl.textContent = "❌ Erreur réseau lors de l'opération.";
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  document.getElementById("btn-save-assign")?.addEventListener("click", async () => {
    if (!APP_STATE.currentTeacherAssignId) return;

    const btnSave = document.getElementById("btn-save-assign");
    if (btnSave) {
      btnSave.disabled = true;
      btnSave.textContent = "⏳ Enregistrement...";
    }

    const nameInput = document.getElementById("assign-teacher-name-input");
    const newName = nameInput ? nameInput.value.trim() : "";

    if (!newName) {
      alert("Le nom du professeur ne peut pas être vide.");
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.textContent = "💾 Enregistrer les modifications";
      }
      return;
    }

    const checkedClasses = Array.from(document.querySelectorAll("#assign-classes-checkboxes input:checked")).map(cb => cb.value).join(", ") || "Aucune";
    const checkedSubjects = Array.from(document.querySelectorAll("#assign-subjects-checkboxes input:checked")).map(cb => cb.value).join(", ") || "Aucune";

    const teacher = APP_STATE.teachers.find(x => x.id === APP_STATE.currentTeacherAssignId);
    const oldName = teacher ? teacher.name : "";

    const payload = {
      name: newName,
      classes: checkedClasses,
      subjects: checkedSubjects
    };

    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    ensureSupabaseClient();

    if (db && navigator.onLine) {
      try {
        const { data, error } = await db
          .from("teachers")
          .update(payload)
          .eq("id", APP_STATE.currentTeacherAssignId)
          .select();

        if (error) {
          console.error("❌ Erreur modification professeur Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            isOfflineQueued = true;
            queueOfflineAction("UPDATE_TEACHER", { id: APP_STATE.currentTeacherAssignId, ...payload });
          } else {
            supabaseErrorMsg = error.message || "Erreur inconnue Supabase";
          }
        } else if (!data || data.length === 0) {
          console.warn("⚠️ 0 ligne mise à jour dans teachers pour id =", APP_STATE.currentTeacherAssignId);
          supabaseErrorMsg = "Professeur introuvable dans Supabase (ID non synchronisé ou bloqué par les règles RLS).";
        } else {
          saveSuccess = true;
        }
      } catch (e) {
        console.warn("⚠️ Erreur réseau modification professeur :", e);
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_TEACHER", { id: APP_STATE.currentTeacherAssignId, ...payload });
      }
    } else {
      // Support hors-ligne garanti
      isOfflineQueued = true;
      queueOfflineAction("UPDATE_TEACHER", { id: APP_STATE.currentTeacherAssignId, ...payload });
    }

    // Si Supabase en ligne a refusé ou n'a trouvé aucune ligne, on bloque le faux succès
    if (!saveSuccess && !isOfflineQueued) {
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.textContent = "💾 Enregistrer les modifications";
      }
      alert("❌ Échec de l'enregistrement dans Supabase :\n" + supabaseErrorMsg);
      return;
    }

    // Mise à jour de l'état local
    if (teacher) {
      teacher.name = newName;
      teacher.classes = checkedClasses;
      teacher.subjects = checkedSubjects;
    }

    // Si le nom du professeur a changé, mettre à jour ses cours et ses notes associées
    if (oldName && oldName !== newName) {
      APP_STATE.timetables.forEach(t => {
        if (t.teacher_name === oldName) t.teacher_name = newName;
      });
      APP_STATE.grades.forEach(g => {
        if (g.teacher_name === oldName) g.teacher_name = newName;
      });

      if (saveSuccess && db && navigator.onLine) {
        try {
          const { error: rpcErr } = await db.rpc("rename_teacher_safely", {
            p_teacher_id: APP_STATE.currentTeacherAssignId,
            p_new_name: newName
          });
          if (rpcErr) {
            const { error: ttErr } = await db.from("timetables").update({ teacher_name: newName }).eq("teacher_name", oldName);
            if (ttErr) console.warn("⚠️ Erreur propagation nom sur timetables :", ttErr);
            const { error: grdErr } = await db.from("grades").update({ teacher_name: newName }).eq("teacher_name", oldName);
            if (grdErr) console.warn("⚠️ Erreur propagation nom sur grades :", grdErr);
          }
        } catch (err) {
          console.warn("⚠️ Renommage non propagé sur timetables/grades :", err);
        }
      }

      try {
        localStorage.setItem("riviera_cached_timetables", JSON.stringify(APP_STATE.timetables));
        localStorage.setItem("riviera_cached_grades", JSON.stringify(APP_STATE.grades));
      } catch (e) {}
    }

    try {
      localStorage.setItem("riviera_cached_teachers", JSON.stringify(APP_STATE.teachers));
    } catch (e) {}

    if (btnSave) {
      btnSave.disabled = false;
      btnSave.textContent = "💾 Enregistrer les modifications";
    }

    modal.classList.add("d-none");
    refreshUI();

    if (saveSuccess) {
      alert("✅ Informations du professeur mises à jour et confirmées dans Supabase !");
    } else {
      alert("ℹ️ Modifications enregistrées localement (mode hors-ligne actif). Synchronisation automatique dès que la connexion est rétablie.");
    }
  });
}

window.openTeacherAssignModal = function(teacherId) {
  const teacher = APP_STATE.teachers.find(t => t.id === teacherId);
  if (!teacher) return;
  APP_STATE.currentTeacherAssignId = teacherId;

  // Remplissage du champ Nom & Prénoms
  const nameInput = document.getElementById("assign-teacher-name-input");
  if (nameInput) nameInput.value = teacher.name;

  const currentClasses = (teacher.classes || "").split(",").map(c => c.trim());
  const currentSubjects = (teacher.subjects || "").split(",").map(s => s.trim());

  document.getElementById("assign-classes-checkboxes").innerHTML = APP_STATE.classes.map(c => `
    <label class="checkbox-item"><input type="checkbox" value="${c}" ${currentClasses.includes(c) ? "checked" : ""}> ${c}</label>
  `).join("");

  document.getElementById("assign-subjects-checkboxes").innerHTML = APP_STATE.subjects.map(s => `
    <label class="checkbox-item"><input type="checkbox" value="${s.name}" ${currentSubjects.includes(s.name) ? "checked" : ""}> ${s.name}</label>
  `).join("");

  const resetInput = document.getElementById("assign-teacher-reset-code");
  if (resetInput) resetInput.value = "";
  const authStatusEl = document.getElementById("assign-teacher-auth-status");
  if (authStatusEl) {
    const info = APP_STATE.teacherAuthStatuses?.[String(teacherId)];
    authStatusEl.textContent = info?.hasAuth && info?.roleMatch
      ? `✅ Compte actif (teacher-${teacherId}@riviera2.example). Saisissez un nouveau code pour le réinitialiser.`
      : `⚠️ Compte Auth à activer pour ce professeur. Saisissez un code initial (6 car. min.) puis cliquez sur Activer.`;
  }

  document.getElementById("modal-teacher-assignment")?.classList.remove("d-none");
};

function normalizeImportedClass(rawClass) {
  const raw = String(rawClass || "").trim();
  if (!raw) return "";
  const canonical = (val) => val
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/ème|eme/g, "e")
    .replace(/\s+/g, "");
  const normRaw = canonical(raw);
  const match = (APP_STATE.classes || []).find(c => canonical(c) === normRaw);
  return match || raw;
}

function validateExcelStudentRow(student, idx, allRows) {
  const issues = [];
  if (!student.lastName) issues.push("Nom manquant");
  if (!student.firstName) issues.push("Prénom manquant");
  if (!student.class) issues.push("Classe manquante");

  const mat = String(student.matricule || "").trim();
  if (mat) {
    const existsInDb = APP_STATE.students.some(s => String(s.matricule || "").trim().toLowerCase() === mat.toLowerCase());
    const dupInFile = allRows.some((other, otherIdx) => otherIdx !== idx && other.include !== false && String(other.matricule || "").trim().toLowerCase() === mat.toLowerCase());
    if (existsInDb) issues.push("Matricule déjà inscrit");
    else if (dupInFile) issues.push("Matricule en doublon dans le fichier");
  }

  const identityKey = (s) => `${(s.lastName || "").trim().toUpperCase()}|${(s.firstName || "").trim().toLowerCase()}|${(s.class || "").trim().toLowerCase()}`;
  const myKey = identityKey(student);
  if (student.lastName && student.firstName) {
    const sameInDb = APP_STATE.students.some(s => identityKey(s) === myKey);
    const sameInFile = allRows.some((other, otherIdx) => otherIdx !== idx && other.include !== false && identityKey(other) === myKey);
    if (sameInDb) issues.push("Élève déjà inscrit dans cette classe");
    else if (sameInFile) issues.push("Doublon d'élève dans le fichier");
  }

  return issues;
}

function renderExcelPreviewRows() {
  const tbody = document.getElementById("excel-preview-tbody");
  const badge = document.getElementById("excel-validation-badge");
  const summary = document.getElementById("excel-validation-summary");
  const confirmBtn = document.getElementById("btn-confirm-excel-import");
  if (!tbody) return;

  const rows = APP_STATE.parsedExcelStudents || [];
  const includedRows = rows.filter(r => r.include !== false);
  let blockingCount = 0;

  const baseClasses = APP_STATE.classes.length ? APP_STATE.classes : ["6e", "5e", "4e", "3e"];

  tbody.innerHTML = rows.map((s, idx) => {
    const isIncluded = s.include !== false;
    const issues = isIncluded ? validateExcelStudentRow(s, idx, rows) : [];
    if (isIncluded && issues.length > 0) blockingCount += 1;
    const classOptions = baseClasses.includes(s.class) || !s.class ? baseClasses : [...baseClasses, s.class];

    const statusBadge = !isIncluded
      ? `<span class="badge badge-secondary">Exclue</span>`
      : issues.length > 0
        ? `<span class="badge badge-danger" title="${escapeHTML(issues.join(' • '))}">⚠️ ${escapeHTML(issues[0])}</span>`
        : `<span class="badge badge-success">✔ Valide</span>`;

    return `
      <tr class="${!isIncluded ? 'text-muted' : issues.length > 0 ? 'table-row-warning' : ''}">
        <td class="text-center"><input type="checkbox" ${isIncluded ? "checked" : ""} onchange="toggleParsedExcelStudent(${idx}, this.checked)"></td>
        <td><input type="text" class="input-inline-table" value="${escapeHTML(s.matricule || '')}" placeholder="Auto (2026-...)" onchange="updateParsedExcelStudent(${idx}, 'matricule', this.value)"></td>
        <td><input type="text" class="input-inline-table" value="${escapeHTML(s.lastName || '')}" onchange="updateParsedExcelStudent(${idx}, 'lastName', this.value.toUpperCase())"></td>
        <td><input type="text" class="input-inline-table" value="${escapeHTML(s.firstName || '')}" onchange="updateParsedExcelStudent(${idx}, 'firstName', this.value)"></td>
        <td>
          <select class="input-inline-table" onchange="updateParsedExcelStudent(${idx}, 'sex', this.value)">
            <option value="Féminin" ${s.sex === 'Féminin' ? 'selected' : ''}>Féminin</option>
            <option value="Masculin" ${s.sex === 'Masculin' ? 'selected' : ''}>Masculin</option>
            <option value="" ${!s.sex ? 'selected' : ''}>-</option>
          </select>
        </td>
        <td><input type="text" class="input-inline-table" value="${escapeHTML(s.dob || '')}" placeholder="12 mars 2014" onchange="updateParsedExcelStudent(${idx}, 'dob', this.value)"></td>
        <td><input type="text" class="input-inline-table" value="${escapeHTML(s.pob || '')}" placeholder="Lomé" onchange="updateParsedExcelStudent(${idx}, 'pob', this.value)"></td>
        <td>
          <select class="input-inline-table" onchange="updateParsedExcelStudent(${idx}, 'class', this.value)">
            <option value="" ${!s.class ? 'selected' : ''}>-- Choisir --</option>
            ${classOptions.map(c => `<option value="${escapeHTML(c)}" ${s.class === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join("")}
          </select>
        </td>
        <td>${statusBadge}</td>
        <td class="text-center">
          <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeParsedExcelStudent(${idx})" title="Retirer">✕</button>
        </td>
      </tr>
    `;
  }).join("");

  const countEl = document.getElementById("excel-rows-count");
  if (countEl) countEl.textContent = String(includedRows.length);

  if (badge) {
    if (includedRows.length === 0) {
      badge.className = "badge badge-secondary";
      badge.textContent = "Aucune ligne incluse";
    } else if (blockingCount > 0) {
      badge.className = "badge badge-danger";
      badge.textContent = `${blockingCount} anomalie(s) à corriger ou exclure`;
    } else {
      badge.className = "badge badge-success";
      badge.textContent = "Prêt pour import";
    }
  }
  if (summary) {
    summary.textContent = blockingCount > 0
      ? `⚠️ ${blockingCount} ligne(s) incluse(s) comportent des doublons ou des données manquantes. Corrigez-les ou décochez « Inclure » pour les exclure.`
      : "💡 Vérifiez chaque élève et sa classe, puis confirmez l'importation.";
  }
  if (confirmBtn) {
    confirmBtn.disabled = includedRows.length === 0 || blockingCount > 0;
  }
}

window.toggleParsedExcelStudent = function(idx, checked) {
  if (APP_STATE.parsedExcelStudents[idx]) {
    APP_STATE.parsedExcelStudents[idx].include = Boolean(checked);
    renderExcelPreviewRows();
  }
};

window.updateParsedExcelStudent = function(idx, field, value) {
  if (APP_STATE.parsedExcelStudents[idx]) {
    APP_STATE.parsedExcelStudents[idx][field] = String(value || "").trim();
    renderExcelPreviewRows();
  }
};

window.removeParsedExcelStudent = function(idx) {
  APP_STATE.parsedExcelStudents.splice(idx, 1);
  renderExcelPreviewRows();
};

// ==========================================================
// IMPORT & EXPORT EXCEL
// ==========================================================
function setupExcelImport() {
  const modal = document.getElementById("modal-excel-import");
  document.getElementById("btn-open-excel-modal")?.addEventListener("click", () => modal.classList.remove("d-none"));
  document.getElementById("btn-close-excel-modal")?.addEventListener("click", () => modal.classList.add("d-none"));
  document.getElementById("btn-cancel-excel")?.addEventListener("click", () => modal.classList.add("d-none"));

  // EXPORT EXCEL DES ÉLÈVES
  document.getElementById("btn-export-students-excel")?.addEventListener("click", () => {
    if (!APP_STATE.students || APP_STATE.students.length === 0) {
      return alert("Aucun élève à exporter.");
    }
    try {
      const exportData = APP_STATE.students.map(s => ({
        "Matricule": s.matricule || "",
        "Nom": s.lastName || "",
        "Prénom": s.firstName || "",
        "Sexe": s.sex || "",
        "Date de Naissance": s.dob || "",
        "Lieu de Naissance": s.pob || "",
        "Classe": s.class || "",
        "Statut": s.status || "Passant"
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Élèves");
      const dateStr = new Date().toISOString().split("T")[0];
      XLSX.writeFile(wb, `RIVIERA_II_Eleves_${dateStr}.xlsx`);
    } catch (err) {
      console.error("Erreur export Excel :", err);
      alert("Erreur lors de l'export Excel : " + err.message);
    }
  });

  const fileInput = document.getElementById("excel-file-input");
  fileInput?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawJson = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

        if (!rawJson || rawJson.length < 2) return alert("Fichier vide ou invalide.");

        // Détection précise des colonnes d'après les en-têtes
        const headers = rawJson[0].map(h => String(h || "").trim().toLowerCase());
        const colMat = headers.findIndex(h => h.includes("mat") || h.includes("num"));
        const colPrenom = headers.findIndex(h => h.includes("prénom") || h.includes("prenom") || h.includes("first"));
        const colNom = headers.findIndex((h, i) => i !== colPrenom && (h.includes("nom") || h.includes("last")));
        const colSexe = headers.findIndex(h => h.includes("sexe") || h.includes("sex") || h.includes("genre"));
        const colDob = headers.findIndex(h => h.includes("date") || h.includes("dob") || h.includes("né"));
        const colPob = headers.findIndex(h => h.includes("lieu") || h.includes("pob") || h.includes("ville"));
        const colClass = headers.findIndex(h => h.includes("class") || h.includes("niveau") || h.includes("série") || h.includes("serie"));

        APP_STATE.parsedExcelStudents = [];
        for (let i = 1; i < rawJson.length; i++) {
          const row = rawJson[i];
          if (!row || !row.some(cell => String(cell ?? "").trim() !== "")) continue;

          const lName = String(row[colNom >= 0 ? colNom : 0] ?? "").trim().toUpperCase();
          const fName = String(row[colPrenom >= 0 ? colPrenom : 1] ?? "").trim();
          const rawSex = colSexe >= 0 && row[colSexe] ? String(row[colSexe]).trim() : "";
          let sexVal = "";
          if (rawSex) sexVal = rawSex.toUpperCase().startsWith("F") ? "Féminin" : "Masculin";

          const dobVal = colDob >= 0 && row[colDob] !== undefined && row[colDob] !== null ? String(row[colDob]).trim() : "";
          const pobVal = colPob >= 0 && row[colPob] !== undefined && row[colPob] !== null ? String(row[colPob]).trim() : "";
          const rawClass = colClass >= 0 && row[colClass] !== undefined && row[colClass] !== null ? String(row[colClass]).trim() : "";
          const classVal = normalizeImportedClass(rawClass);
          const matVal = colMat >= 0 && row[colMat] !== undefined && row[colMat] !== null ? String(row[colMat]).trim() : "";

          if (lName || fName || matVal) {
            APP_STATE.parsedExcelStudents.push({
              include: true,
              matricule: matVal,
              lastName: lName,
              firstName: fName,
              sex: sexVal,
              dob: dobVal,
              pob: pobVal,
              class: classVal
            });
          }
        }

        if (APP_STATE.parsedExcelStudents.length === 0) {
          return alert("Aucune ligne d'élève détectée dans le fichier.");
        }

        document.getElementById("excel-preview-container")?.classList.remove("d-none");
        renderExcelPreviewRows();
      } catch (err) {
        alert("Erreur de lecture du fichier Excel : " + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  });

  document.getElementById("btn-confirm-excel-import")?.addEventListener("click", async () => {
    if (isCurrentYearClosed()) return alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);
    const selectedRows = (APP_STATE.parsedExcelStudents || []).filter(r => r.include !== false);
    if (selectedRows.length === 0) return alert("Aucune ligne sélectionnée pour l'importation.");

    for (let i = 0; i < APP_STATE.parsedExcelStudents.length; i++) {
      const row = APP_STATE.parsedExcelStudents[i];
      if (row.include === false) continue;
      const issues = validateExcelStudentRow(row, i, APP_STATE.parsedExcelStudents);
      if (issues.length > 0) {
        return alert("Veuillez corriger ou exclure les lignes en anomalie avant d'importer.");
      }
    }

    const btnConfirm = document.getElementById("btn-confirm-excel-import");
    btnConfirm.disabled = true;
    btnConfirm.textContent = "⏳ Importation en cours...";

    const existingMatricules = new Set(APP_STATE.students.map(s => String(s.matricule || "").trim()).filter(Boolean));
    const toInsert = selectedRows.map(s => {
      let finalMatricule = (s.matricule || "").trim();
      if (!finalMatricule || existingMatricules.has(finalMatricule)) {
        finalMatricule = generateNextMatricule(0, existingMatricules);
      }
      existingMatricules.add(finalMatricule);

      return {
        matricule: finalMatricule,
        last_name: s.lastName,
        first_name: s.firstName,
        gender: s.sex || "",
        dob: s.dob || "",
        pob: s.pob || "",
        class_name: s.class,
        status: "Passant",
        counsel_decision: "Admis(e)",
        school_year: APP_STATE.academicYear
      };
    });

    let saveSuccess = true;
    if (db && navigator.onLine) {
      try {
        const missingClasses = [...new Set(toInsert.map(s => s.class_name).filter(c => c && !APP_STATE.classes.includes(c)))];
        if (missingClasses.length > 0) {
          await db.from("classes").insert(missingClasses.map(name => ({ name })));
          APP_STATE.classes.push(...missingClasses);
          try { localStorage.setItem("riviera_cached_classes", JSON.stringify(APP_STATE.classes)); } catch (e) {}
        }
        let { data, error } = await db.from("students").insert(toInsert).select();
        if (error && /school_year|column/i.test(error.message || "")) {
          const legacyInsert = toInsert.map(({ school_year, ...rest }) => rest);
          ({ data, error } = await db.from("students").insert(legacyInsert).select());
        }
        if (error) {
          saveSuccess = false;
          console.error("❌ Erreur Supabase lors de l'import :", error);
          if (!error.message?.includes("students_matricule_key")) {
            toInsert.forEach(s => queueOfflineAction("INSERT_STUDENT", s));
          }
        } else if (Array.isArray(data) && data.length > 0) {
          data.forEach(row => {
            const mapped = {
              id: row.id,
              matricule: row.matricule,
              lastName: row.last_name,
              firstName: row.first_name,
              sex: row.gender,
              dob: row.dob || "",
              pob: row.pob || "",
              class: row.class_name,
              status: row.status || "Passant",
              decision: row.counsel_decision || "Admis(e)",
              school_year: row.school_year || APP_STATE.academicYear
            };
            APP_STATE.students.push(mapped);
            APP_STATE._raw.students.push(mapped);
            APP_STATE._raw.enrollments.push(mapped);
          });
          try {
            await db.from("student_enrollments").upsert(toInsert, { onConflict: "matricule,school_year" });
          } catch (enrErr) {}
        }
      } catch (err) {
        saveSuccess = false;
        toInsert.forEach(s => queueOfflineAction("INSERT_STUDENT", s));
      }
    } else {
      saveSuccess = false;
      toInsert.forEach(s => queueOfflineAction("INSERT_STUDENT", s));
    }

    if (!saveSuccess) {
      toInsert.forEach(s => {
        if (!APP_STATE.students.some(st => st.matricule === s.matricule)) {
          const mapped = {
            id: Date.now() + Math.random(),
            matricule: s.matricule,
            lastName: s.last_name,
            firstName: s.first_name,
            sex: s.gender,
            dob: s.dob,
            pob: s.pob,
            class: s.class_name,
            status: s.status,
            decision: s.counsel_decision,
            school_year: APP_STATE.academicYear
          };
          APP_STATE.students.push(mapped);
          APP_STATE._raw.students.push(mapped);
          APP_STATE._raw.enrollments.push(mapped);
        }
      });
    }

    try {
      localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students));
      localStorage.setItem("riviera_cached_enrollments", JSON.stringify(APP_STATE._raw.enrollments));
    } catch (e) {}
    if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

    btnConfirm.disabled = false;
    btnConfirm.textContent = "Confirmer l'importation dans Supabase";
    modal.classList.add("d-none");
    if (fileInput) fileInput.value = "";
    refreshUI();

    if (saveSuccess) {
      alert(`✅ ${toInsert.length} élève(s) importé(s) et synchronisé(s) avec succès !`);
    } else {
      alert(`ℹ️ ${toInsert.length} élève(s) importé(s) localement (mode hors-ligne actif). Synchronisation automatique dès que le réseau est disponible.`);
    }
  });
}

// ==========================================================
// BULLETINS OFFICIELS
// ==========================================================
async function loadBulletinForStudent(matricule) {
  const student = APP_STATE.students.find(s => s.matricule === matricule);
  if (!student) return;

  const currentTrimester = document.getElementById("bulletin-filter-trimester")?.value || APP_STATE.currentTrimester;
  const classStudents = APP_STATE.students.filter(s => s.class === student.class);

  // 1. MÉTADONNÉES DE L'ÉLÈVE
  const setEl = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || "-";
  };
  
  setEl("b-meta-year", APP_STATE.academicYear || "2026-2027");
  setEl("b-meta-matricule", student.matricule);
  setEl("b-meta-class", student.class);
  setEl("b-meta-dob", student.dob);
  setEl("b-meta-pob", student.pob);
  setEl("b-meta-gender", student.sex);
  setEl("b-meta-total-eff", classStudents.length);
  setEl("b-meta-trimester", currentTrimester);
  setEl("b-student-name", `${student.lastName} ${student.firstName}`);
  setEl("b-meta-status", student.status || "Passant");

  const dateBottom = document.getElementById("bulletin-date-bottom");
  if (dateBottom) {
    const today = new Date();
    dateBottom.textContent = today.toLocaleDateString("fr-FR");
  }

  // Enseignant titulaire de la classe
  const titulaire = APP_STATE.teachers.find(t => (t.classes || "").split(",").map(c => c.trim()).includes(student.class));
  setEl("bulletin-titulaire-name", titulaire ? titulaire.name : "Le Professeur Principal");

  // 2. NOTES DE L'ÉLÈVE POUR LE TRIMESTRE SÉLECTIONNÉ
  let studentGrades = APP_STATE.grades.filter(g => g.student_matricule === matricule && g.trimester === currentTrimester);

  let totalPoints = 0;
  let totalCoef = 0;

  // Calcul des rangs par matière par rapport à tous les élèves de la classe
  const tbody = document.getElementById("b-grades-tbody");
  if (tbody) {
    tbody.innerHTML = APP_STATE.subjects.map(sub => {
      const g = studentGrades.find(x => x.subject_name === sub.name);
      const interro = g ? Number(g.interro) || 0 : 0;
      const devoir = g ? Number(g.devoir) || 0 : 0;
      const compo = g ? Number(g.compo) || 0 : 0;
      const moyClasse = g ? (interro + devoir) / 2 : 0;
      const moyGene = g ? (moyClasse + compo) / 2 : 0;
      const coef = sub.coef || 1;
      const points = moyGene * coef;

      if (g) {
        totalPoints += points;
        totalCoef += coef;
      }

      // Calcul du vrai rang pour cette matière parmi tous les élèves de la même classe
      const classMoyList = classStudents.map(st => {
        const sg = APP_STATE.grades.find(x => x.student_matricule === st.matricule && x.subject_name === sub.name && x.trimester === currentTrimester);
        if (!sg) return { mat: st.matricule, moy: -1 };
        const mCls = ((Number(sg.interro) || 0) + (Number(sg.devoir) || 0)) / 2;
        const mGen = (mCls + (Number(sg.compo) || 0)) / 2;
        return { mat: st.matricule, moy: mGen };
      }).filter(item => item.moy >= 0);

      classMoyList.sort((a, b) => b.moy - a.moy);
      const mySubjectMoy = classMoyList.find(item => item.mat === matricule)?.moy;
      const subjectRank = mySubjectMoy !== undefined && mySubjectMoy >= 0 ? computeSchoolRank(mySubjectMoy, classMoyList) : "-";

      // Professeur enseignant cette discipline
      const teacher = APP_STATE.teachers.find(t =>
        (t.subjects || "").includes(sub.name) &&
        (t.classes || "").split(",").map(c => c.trim()).includes(student.class)
      ) || APP_STATE.teachers.find(t => (t.subjects || "").includes(sub.name));

      const hasNotes = g !== undefined;

      return `
        <tr>
          <td class="col-matiere">${sub.name}</td>
          <td>${hasNotes ? interro.toFixed(2).replace('.', ',') : '-'}</td>
          <td>${hasNotes ? devoir.toFixed(2).replace('.', ',') : '-'}</td>
          <td><strong>${hasNotes ? moyClasse.toFixed(2).replace('.', ',') : '-'}</strong></td>
          <td>${hasNotes ? compo.toFixed(2).replace('.', ',') : '-'}</td>
          <td><strong>${hasNotes ? moyGene.toFixed(2).replace('.', ',') : '-'}</strong></td>
          <td>${coef}</td>
          <td><strong>${hasNotes ? points.toFixed(2).replace('.', ',') : '-'}</strong></td>
          <td>${hasNotes ? subjectRank : '-'}</td>
          <td class="col-apprec">${hasNotes ? suggestAppreciation(moyGene) : '-'}</td>
          <td class="col-prof">${teacher ? teacher.name : 'Le Professeur'}</td>
        </tr>
      `;
    }).join("");
  }

  // 3. MOYENNE DU TRIMESTRE ET RANG GÉNÉRAL
  const trimAverage = totalCoef > 0 ? (totalPoints / totalCoef) : 0;
  setEl("b-total-points", totalPoints > 0 ? totalPoints.toFixed(2).replace('.', ',') : "-");
  setEl("b-total-coef", totalCoef > 0 ? totalCoef.toString() : "-");
  setEl("b-trim-average", totalCoef > 0 ? trimAverage.toFixed(2).replace('.', ',') : "-");

  // Calcul du classement général de la classe pour ce trimestre
  const computeClassAveragesForTrimester = (trimName) => {
    return classStudents.map(st => {
      const sGrades = APP_STATE.grades.filter(g => g.student_matricule === st.matricule && g.trimester === trimName);
      if (sGrades.length === 0) return { matricule: st.matricule, avg: -1 };
      let pts = 0, cfs = 0;
      APP_STATE.subjects.forEach(sb => {
        const sg = sGrades.find(x => x.subject_name === sb.name);
        if (sg) {
          const mg = (((Number(sg.interro) || 0) + (Number(sg.devoir) || 0)) / 2 + (Number(sg.compo) || 0)) / 2;
          pts += mg * sb.coef;
          cfs += sb.coef;
        }
      });
      return { matricule: st.matricule, avg: cfs > 0 ? pts / cfs : -1 };
    }).filter(x => x.avg >= 0);
  };

  const rankedStudentsCurrentTrim = computeClassAveragesForTrimester(currentTrimester);
  rankedStudentsCurrentTrim.sort((a, b) => b.avg - a.avg);
  setEl("b-meta-ranked-eff", rankedStudentsCurrentTrim.length);

  const myTrimScore = rankedStudentsCurrentTrim.find(x => x.matricule === matricule)?.avg;
  const myRank = myTrimScore !== undefined && myTrimScore >= 0 ? computeSchoolRank(myTrimScore, rankedStudentsCurrentTrim) : "-";
  setEl("b-trim-rank", myRank);

  // 4. RÉCAPITULATION DES 3 TRIMESTRES & ANNUEL
  const trimesters = [
    { num: 1, name: "1er Trimestre" },
    { num: 2, name: "2ème Trimestre" },
    { num: 3, name: "3ème Trimestre" }
  ];

  let sumAnnualAverages = 0;
  let countTrimestersWithGrades = 0;

  // Calcul du total réel d'absences de l'élève sur toute l'année scolaire
  const totalAnnualAbsences = (APP_STATE.attendance || [])
    .filter(a => a.student_matricule === matricule)
    .reduce((sum, a) => sum + (Number(a.hours) || 0), 0);

  trimesters.forEach(t => {
    const rankedList = computeClassAveragesForTrimester(t.name);
    rankedList.sort((a, b) => b.avg - a.avg);

    const studentScore = rankedList.find(x => x.matricule === matricule);
    const hasData = studentScore !== undefined;

    // Calcul précis des heures d'absence réelles pour ce trimestre précis
    const trimConfig = (APP_STATE.trimestersConfig || []).find(tc => tc.name === t.name || tc.id === t.num);
    const trimAbsences = (APP_STATE.attendance || [])
      .filter(a => {
        if (a.student_matricule !== matricule) return false;
        if (!a.date) return false;
        if (trimConfig && trimConfig.start && trimConfig.end) {
          return a.date >= trimConfig.start && a.date <= trimConfig.end;
        }
        return false;
      })
      .reduce((sum, a) => sum + (Number(a.hours) || 0), 0);

    if (hasData) {
      const avg = studentScore.avg;
      const rankStr = computeSchoolRank(avg, rankedList);
      const max = rankedList[0]?.avg || 0;
      const min = rankedList[rankedList.length - 1]?.avg || 0;
      const classMean = rankedList.reduce((acc, c) => acc + c.avg, 0) / (rankedList.length || 1);

      sumAnnualAverages += avg;
      countTrimestersWithGrades++;

      setEl(`recap-t${t.num}-moy`, avg.toFixed(2).replace('.', ','));
      setEl(`recap-t${t.num}-rang`, `${rankStr} / ${classStudents.length}`);
      setEl(`recap-t${t.num}-app`, suggestAppreciation(avg));
      setEl(`recap-t${t.num}-abs`, trimAbsences);
      setEl(`recap-t${t.num}-min`, min.toFixed(2).replace('.', ','));
      setEl(`recap-t${t.num}-avg`, classMean.toFixed(2).replace('.', ','));
      setEl(`recap-t${t.num}-max`, max.toFixed(2).replace('.', ','));
    } else {
      setEl(`recap-t${t.num}-moy`, "-");
      setEl(`recap-t${t.num}-rang`, "-");
      setEl(`recap-t${t.num}-app`, "-");
      setEl(`recap-t${t.num}-abs`, trimAbsences > 0 ? trimAbsences : "0");
      setEl(`recap-t${t.num}-min`, "-");
      setEl(`recap-t${t.num}-avg`, "-");
      setEl(`recap-t${t.num}-max`, "-");
    }
  });

  // Calcul Annuel
  if (countTrimestersWithGrades > 0) {
    const annualAvg = sumAnnualAverages / countTrimestersWithGrades;
    setEl("recap-an-moy", annualAvg.toFixed(2).replace('.', ','));
    setEl("recap-an-app", suggestAppreciation(annualAvg));
    setEl("recap-an-abs", totalAnnualAbsences);
    setEl("bulletin-th-cell", annualAvg >= 12 ? "OUI" : "NON");
  } else {
    setEl("recap-an-moy", "-");
    setEl("recap-an-app", "-");
    setEl("recap-an-abs", totalAnnualAbsences > 0 ? totalAnnualAbsences : "0");
    setEl("bulletin-th-cell", "-");
  }
}

// Calcule le rang scolaire officiel avec gestion rigoureuse des ex-aequo
// Règle universelle : 1 + nombre d'élèves ayant une moyenne strictement supérieure
function computeSchoolRank(studentScore, allScoresList) {
  if (studentScore === null || studentScore === undefined || studentScore < 0) return "-";
  const myScore = Math.round(Number(studentScore) * 100);
  let strictlyBetter = 0;
  for (const item of (allScoresList || [])) {
    const rawVal = typeof item === "number" ? item : (item.avg !== undefined ? item.avg : (item.moy !== undefined ? item.moy : null));
    if (rawVal !== null && rawVal !== undefined && rawVal >= 0) {
      if (Math.round(Number(rawVal) * 100) > myScore) {
        strictlyBetter++;
      }
    }
  }
  const rankNum = strictlyBetter + 1;
  return rankNum === 1 ? "1er" : `${rankNum}e`;
}

function suggestAppreciation(note20) {
  if (note20 >= 18) return "Excellent travail";
  if (note20 >= 16) return "Très bien";
  if (note20 >= 14) return "Bien";
  if (note20 >= 12) return "Assez bien";
  if (note20 >= 10) return "Passable";
  if (note20 >= 8)  return "Insuffisant";
  if (note20 > 0)   return "Faible";
  return "-";
}

// Résultats de classe : chaque affichage est recalculé depuis des lectures Supabase réussies.
let meritRefreshId = 0;
function setupMeritResults() {
  const classSelect = document.getElementById("merit-filter-class");
  const trimesterSelect = document.getElementById("merit-filter-trimester");
  const thresholdInput = document.getElementById("merit-pass-threshold");
  const printButton = document.getElementById("btn-print-merit-results");
  const saveButton = document.getElementById("btn-save-merit-threshold");
  if (!classSelect || !trimesterSelect) return;

  classSelect.addEventListener("change", refreshMeritResults);
  trimesterSelect.addEventListener("change", refreshMeritResults);
  printButton?.addEventListener("click", () => {
    document.body.classList.add("printing-merit-results");
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("printing-merit-results");
    }, { once: true });
    window.print();
  });
  saveButton?.addEventListener("click", async () => {
    const threshold = Number(thresholdInput?.value);
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 20) {
      return alert("Le seuil doit être compris entre 0 et 20.");
    }
    ensureSupabaseClient();
    if (!db || !navigator.onLine) return alert("Une connexion à Supabase est nécessaire pour enregistrer le seuil.");
    saveButton.disabled = true;
    try {
      const { error } = await db.from("app_settings").upsert({
        key: "merit_pass_threshold", value: String(threshold), updated_at: new Date().toISOString()
      }, { onConflict: "key" });
      if (error) throw error;
      refreshMeritResults();
    } catch (error) {
      console.error("Erreur enregistrement seuil des résultats :", error);
      alert("Le seuil n'a pas pu être enregistré dans Supabase.");
    } finally {
      saveButton.disabled = false;
    }
  });
  refreshMeritResults();
}

async function refreshMeritResults() {
  const classSelect = document.getElementById("merit-filter-class");
  const trimester = document.getElementById("merit-filter-trimester")?.value;
  const status = document.getElementById("merit-results-status");
  if (!classSelect || !trimester || !status) return;
  const refreshId = ++meritRefreshId;
  const yr = APP_STATE.academicYear || "2026-2027";
  ensureSupabaseClient();
  if (!db || !navigator.onLine) {
    if (APP_STATE.currentUser && (APP_STATE.students.length > 0 || APP_STATE.grades.length > 0)) {
      const classes = APP_STATE.classes || [];
      const previousClass = classSelect.value;
      classSelect.innerHTML = classes.map(name => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join("");
      if (classes.includes(previousClass)) classSelect.value = previousClass;
      else if (classes.length) classSelect.value = classes[0];
      const className = classSelect.value;
      const students = APP_STATE.students.filter(s => s.class === className).map(s => ({
        matricule: s.matricule, last_name: s.lastName, first_name: s.firstName, class_name: s.class
      }));
      const subjects = APP_STATE.subjects.map(s => ({ name: s.name, default_coef: s.coef }));
      const grades = APP_STATE.grades.filter(g => g.trimester === trimester && (g.school_year || "2026-2027") === yr);
      const threshold = Number(document.getElementById("merit-pass-threshold")?.value) || 10;
      renderMeritResults(students, subjects, grades, className, trimester, threshold);
      status.textContent = `Mode hors-ligne : résultats calculés depuis les données synchronisées (${yr} — ${trimester}).`;
    } else {
      status.textContent = "Aucune donnée synchronisée disponible hors-ligne.";
      renderMeritResults([], [], [], null, null);
    }
    return;
  }
  status.textContent = `Lecture des résultats enregistrés dans Supabase (${yr})…`;
  try {
    const [classesRes, studentsRes, subjectsRes, gradesRes, settingsRes, enrRes] = await Promise.all([
      db.from("classes").select("name").order("id", { ascending: true }),
      db.from("students").select("matricule, last_name, first_name, class_name, status, school_year").order("matricule", { ascending: true }),
      db.from("subjects").select("name, default_coef").order("id", { ascending: true }),
      db.from("grades").select("student_matricule, subject_name, trimester, moy_gene, coef, school_year").eq("trimester", trimester),
      db.from("app_settings").select("value").eq("key", "merit_pass_threshold").maybeSingle(),
      db.from("student_enrollments").select("matricule, last_name, first_name, class_name, status, school_year").eq("school_year", yr).order("matricule", { ascending: true })
    ]);
    if (refreshId !== meritRefreshId) return;
    const required = [classesRes, studentsRes, subjectsRes, gradesRes];
    const failed = required.find(result => result.error);
    if (failed) throw failed.error;

    const classes = (classesRes.data || []).map(row => row.name).filter(Boolean);
    const previousClass = classSelect.value;
    classSelect.innerHTML = classes.map(name => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join("");
    if (classes.includes(previousClass)) classSelect.value = previousClass;
    else if (classes.length) classSelect.value = classes[0];
    const className = classSelect.value;
    const yearEnrollments = (!enrRes.error && Array.isArray(enrRes.data) && enrRes.data.length > 0)
      ? enrRes.data.filter(e => e.status !== "Parti")
      : (studentsRes.data || []).filter(s => (s.school_year || "2026-2027") === yr && s.status !== "Parti");
    const students = yearEnrollments.filter(student => student.class_name === className);
    const subjects = subjectsRes.data || [];
    const grades = (gradesRes.data || []).filter(grade => grade.trimester === trimester && (grade.school_year || "2026-2027") === yr);
    const storedThreshold = !settingsRes.error ? Number(settingsRes.data?.value) : NaN;
    const threshold = Number.isFinite(storedThreshold) && storedThreshold >= 0 && storedThreshold <= 20 ? storedThreshold : 10;
    const thresholdInput = document.getElementById("merit-pass-threshold");
    if (thresholdInput && document.activeElement !== thresholdInput) thresholdInput.value = String(threshold);
    renderMeritResults(students, subjects, grades, className, trimester, threshold);
    status.textContent = grades.length
      ? `${grades.length} note(s) lue(s) dans Supabase pour ${trimester} (${yr}).`
      : `Aucune note enregistrée dans Supabase pour ${trimester} (${yr}).`;
  } catch (error) {
    if (refreshId !== meritRefreshId) return;
    console.error("Lecture des résultats par mérite impossible :", error);
    status.textContent = "Impossible de lire les résultats Supabase. Les données en cache ne sont pas utilisées.";
    renderMeritResults([], [], [], null, null);
  }
}

function renderMeritResults(students, subjects, grades, className, trimester, threshold = 10) {
  const head = document.getElementById("merit-results-thead");
  const body = document.getElementById("merit-results-tbody");
  if (!head || !body) return;
  document.getElementById("merit-meta-class").textContent = className || "—";
  document.getElementById("merit-meta-trimester").textContent = trimester || "—";
  document.getElementById("merit-meta-print-date").textContent = new Intl.DateTimeFormat("fr-FR").format(new Date());
  if (!className || !trimester) {
    head.innerHTML = "";
    body.innerHTML = '<tr><td colspan="6">Résultats indisponibles.</td></tr>';
    return;
  }
  const coefficients = new Map(subjects.map(subject => [subject.name, Number(subject.default_coef)]));
  head.innerHTML = `<tr><th>Rang</th><th>Nom et prénom</th>${subjects.map(subject => `<th>${escapeHTML(subject.name)}</th>`).join("")}<th>Total des points</th><th>Moyenne générale</th><th>Appréciation</th><th>Décision</th></tr>`;
  const rows = students.map(student => {
    const studentGrades = grades.filter(grade => grade.student_matricule === student.matricule);
    const marks = new Map();
    let totalPoints = 0;
    let totalCoef = 0;
    studentGrades.forEach(grade => {
      const mark = grade.moy_gene === null || grade.moy_gene === undefined || grade.moy_gene === "" ? NaN : Number(grade.moy_gene);
      if (!Number.isFinite(mark) || !coefficients.has(grade.subject_name)) return;
      const gradeCoef = Number(grade.coef);
      const coef = Number.isFinite(gradeCoef) && gradeCoef > 0 ? gradeCoef : coefficients.get(grade.subject_name);
      if (!Number.isFinite(coef) || coef <= 0) return;
      const points = mark * coef;
      marks.set(grade.subject_name, (marks.get(grade.subject_name) || 0) + points);
      totalPoints += points;
      totalCoef += coef;
    });
    const hasGrade = totalCoef > 0;
    return { student, marks, totalPoints, moy: hasGrade ? totalPoints / totalCoef : null };
  });
  const ranked = rows.filter(row => row.moy !== null).sort((a, b) => b.moy - a.moy);
  if (!ranked.length || !grades.length) {
    body.innerHTML = `<tr><td colspan="${subjects.length + 6}" class="text-center text-muted">Aucune note enregistrée pour cette classe et ce trimestre.</td></tr>`;
    return;
  }
  body.innerHTML = ranked.map(row => {
    const rank = computeSchoolRank(row.moy, ranked.map(item => item.moy));
    const subjectCells = subjects.map(subject => `<td>${row.marks.has(subject.name) ? row.marks.get(subject.name).toFixed(2) : "—"}</td>`).join("");
    const name = `${row.student.last_name || ""} ${row.student.first_name || ""}`.trim();
    return `<tr><td>${rank}</td><td>${escapeHTML(name)}</td>${subjectCells}<td>${row.totalPoints.toFixed(2)}</td><td>${row.moy.toFixed(2)}</td><td>${escapeHTML(suggestAppreciation(row.moy))}</td><td>${row.moy >= threshold ? "ADMIS" : "ÉCHOUÉ"}</td></tr>`;
  }).join("");
}

// ==========================================================
// GESTION DES FRAIS DE SCOLARITÉ (DIRECTION UNIQUEMENT)
// Les montants et versements sont lus exclusivement dans Supabase.
// ==========================================================
const TUITION_PAGE_SIZE = 500;
let tuitionRefreshToken = 0;
function queueTuitionRefresh() {
  clearTimeout(tuitionRealtimeTimer);
  tuitionRealtimeTimer = setTimeout(refreshTuitionData, 250);
}

function tuitionCurrentYear() {
  return document.getElementById("tuition-filter-year")?.value || APP_STATE.academicYear;
}

let tuitionView = {
  fees: [], accounts: [], payments: [], classes: [], students: [], lastReceipt: null,
  audit: [], hasLoaded: false, editingPaymentId: null, historyAccountId: null,
  receiptDraft: null
};

function setupTuitionManagement() {
  const section = document.getElementById("section-admin-tuition");
  if (!section) return;
  tuitionCreateEditModal();

  document.getElementById("tuition-filter-year")?.addEventListener("change", refreshTuitionData);
  document.getElementById("tuition-filter-class")?.addEventListener("change", renderTuitionTracking);
  document.getElementById("tuition-filter-status")?.addEventListener("change", renderTuitionTracking);
  document.getElementById("tuition-search-student")?.addEventListener("input", renderTuitionTracking);
  document.getElementById("tuition-fee-class")?.addEventListener("change", tuitionFillFeeAmount);
  document.getElementById("tuition-student-select")?.addEventListener("change", tuitionFillPaymentStudent);
  document.getElementById("tuition-payment-filter-class")?.addEventListener("change", () => {
    tuitionPopulateStudentSelect();
    tuitionFillPaymentStudent();
  });
  document.getElementById("tuition-payment-search-student")?.addEventListener("input", () => {
    tuitionPopulateStudentSelect();
    tuitionFillPaymentStudent();
  });
  document.getElementById("form-tuition-payment")?.addEventListener("reset", () => {
    setTimeout(() => {
      tuitionPopulateStudentSelect();
      tuitionFillPaymentStudent();
    }, 0);
  });
  document.getElementById("tuition-payment-method")?.addEventListener("change", () => {
    const isOther = document.getElementById("tuition-payment-method")?.value === "Autre";
    document.getElementById("tuition-other-method-group")?.classList.toggle("d-none", !isOther);
    const otherMethod = document.getElementById("tuition-payment-other-method");
    if (otherMethod) otherMethod.required = isOther;
  });

  document.getElementById("form-tuition-fee")?.addEventListener("submit", tuitionSaveFee);
  document.getElementById("form-tuition-payment")?.addEventListener("submit", tuitionSavePayment);
  document.getElementById("btn-preview-tuition-receipt")?.addEventListener("click", tuitionOpenDraftReceipt);
  document.getElementById("btn-print-tuition-report")?.addEventListener("click", tuitionPrintClassReport);
  document.getElementById("btn-close-tuition-history")?.addEventListener("click", () => {
    document.getElementById("modal-tuition-history")?.classList.add("d-none");
  });
  document.getElementById("modal-tuition-history")?.addEventListener("click", event => {
    if (event.target.id === "modal-tuition-history") event.currentTarget.classList.add("d-none");
  });
  document.getElementById("tuition-tracking-body")?.addEventListener("click", tuitionHandleHistoryAction);
  document.getElementById("tuition-history-body")?.addEventListener("click", tuitionHandleHistoryAction);
  const receiptActions = document.querySelector("#form-tuition-payment .action-buttons");
  if (receiptActions && !document.getElementById("btn-print-tuition-receipt")) {
    const receiptButton = document.createElement("button");
    receiptButton.type = "button";
    receiptButton.id = "btn-print-tuition-receipt";
    receiptButton.className = "btn btn-secondary d-none";
    receiptButton.textContent = "🖨️ Imprimer";
    receiptButton.addEventListener("click", () => tuitionPrintReceipt(tuitionView.lastReceipt));
    receiptActions.appendChild(receiptButton);
  }

  const dateInput = document.getElementById("tuition-payment-date");
  if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().slice(0, 10);
}

function tuitionCreateEditModal() {
  if (document.getElementById("modal-tuition-edit-payment")) return;
  const section = document.getElementById("section-admin-tuition");
  if (!section) return;
  const modal = document.createElement("div");
  modal.id = "modal-tuition-edit-payment";
  modal.className = "modal-backdrop d-none";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "tuition-edit-title");
  modal.innerHTML = `
    <div class="modal-box modal-lg">
      <div class="modal-header flex-between">
        <h3 id="tuition-edit-title">Corriger un versement</h3>
        <button type="button" class="btn-close-modal" id="btn-close-tuition-edit" aria-label="Fermer">✕</button>
      </div>
      <div class="modal-body">
        <form id="form-tuition-edit-payment">
          <div class="form-row">
            <div class="form-group flex-1">
              <label for="tuition-edit-amount">Montant versé</label>
              <input type="number" id="tuition-edit-amount" class="input-select" min="0.01" step="0.01" required>
            </div>
            <div class="form-group flex-1">
              <label for="tuition-edit-date">Date</label>
              <input type="date" id="tuition-edit-date" class="input-select" required>
            </div>
            <div class="form-group flex-1">
              <label for="tuition-edit-method">Mode de paiement</label>
              <select id="tuition-edit-method" class="input-select" required>
                <option value="Espèces">Espèces</option>
                <option value="TMoney">TMoney</option>
                <option value="Flooz">Flooz</option>
                <option value="Autre">Autre</option>
              </select>
            </div>
          </div>
          <div class="form-group d-none" id="tuition-edit-other-method-group">
            <label for="tuition-edit-other-method">Préciser le mode</label>
            <input type="text" id="tuition-edit-other-method" class="input-select" maxlength="80">
          </div>
          <div class="form-group">
            <label for="tuition-edit-observations">Observations (facultatif)</label>
            <textarea id="tuition-edit-observations" class="input-select" rows="2" maxlength="500"></textarea>
          </div>
          <div class="action-buttons">
            <button type="submit" class="btn btn-primary" id="btn-submit-tuition-edit">Enregistrer la correction</button>
            <button type="button" class="btn btn-secondary" id="btn-cancel-tuition-edit">Annuler</button>
          </div>
          <p id="tuition-edit-status" class="text-muted" role="status" aria-live="polite"></p>
        </form>
      </div>
    </div>`;
  section.appendChild(modal);

  const close = () => modal.classList.add("d-none");
  document.getElementById("btn-close-tuition-edit")?.addEventListener("click", close);
  document.getElementById("btn-cancel-tuition-edit")?.addEventListener("click", close);
  modal.addEventListener("click", event => { if (event.target === modal) close(); });
  document.getElementById("tuition-edit-method")?.addEventListener("change", tuitionToggleEditOtherMethod);
  document.getElementById("form-tuition-edit-payment")?.addEventListener("submit", tuitionSubmitPaymentEdit);
}

function tuitionToggleEditOtherMethod() {
  const isOther = document.getElementById("tuition-edit-method")?.value === "Autre";
  document.getElementById("tuition-edit-other-method-group")?.classList.toggle("d-none", !isOther);
  const otherMethod = document.getElementById("tuition-edit-other-method");
  if (otherMethod) otherMethod.required = isOther;
}

async function tuitionFetchAll(table, columns = "*", configure = null) {
  const rows = [];
  for (let offset = 0; ; offset += TUITION_PAGE_SIZE) {
    let query = db.from(table).select(columns);
    if (typeof configure === "function") query = configure(query);
    const { data, error } = await query.order("id", { ascending: true }).range(offset, offset + TUITION_PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < TUITION_PAGE_SIZE) break;
  }
  return rows;
}

function tuitionFormatMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(amount)} FCFA`;
}

function tuitionFormatDate(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("fr-FR");
}

function tuitionGetAccountTotals(account, payments = tuitionView.payments) {
  const active = payments.filter(payment => Number(payment.account_id) === Number(account.id) && !payment.voided_at);
  const paid = active.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const total = Number(account.total_fee || 0);
  const remaining = Math.max(0, total - paid);
  const status = remaining <= 0 ? "paid" : paid > 0 ? "partial" : "unpaid";
  return { total, paid, remaining, status, active };
}

async function refreshTuitionData() {
  const section = document.getElementById("section-admin-tuition");
  if (!section || section.classList.contains("d-none")) return;
  const token = ++tuitionRefreshToken;
  const status = document.getElementById("tuition-payment-status");
  ensureSupabaseClient();
  if (APP_STATE.currentUser?.role !== "admin") {
    tuitionSetEmpty("Cette rubrique est réservée à la Direction.");
    return;
  }
  if (!db || !navigator.onLine) {
    tuitionSetEmpty("Une connexion à Supabase est nécessaire. Aucun montant fictif ou en cache n’est affiché.");
    return;
  }
  if (status) status.textContent = "Lecture des frais et versements enregistrés dans Supabase…";
  try {
    let [fees, accounts] = await Promise.all([
      tuitionFetchAll("school_year_fees"),
      tuitionFetchAll("student_fee_accounts")
    ]);

    const yearOptions = [...new Set([APP_STATE.academicYear, ...fees.map(row => row.school_year), ...accounts.map(row => row.school_year)].filter(Boolean))]
      .sort((a, b) => Number(b.slice(0, 4)) - Number(a.slice(0, 4)) || b.localeCompare(a));
    const yearSelect = document.getElementById("tuition-filter-year");
    const wantedYear = yearSelect?.value || APP_STATE.academicYear;
    if (yearSelect) {
      yearSelect.innerHTML = yearOptions.map(year => `<option value="${escapeHTML(year)}">${escapeHTML(year)}</option>`).join("");
      yearSelect.value = yearOptions.includes(wantedYear) ? wantedYear : APP_STATE.academicYear;
    }
    const year = yearSelect?.value || APP_STATE.academicYear;

    let currentStudents = [];
    if (year === APP_STATE.academicYear) {
      const { error: syncError } = await db.rpc("sync_tuition_accounts", { p_school_year: year });
      if (syncError) throw syncError;
      accounts = await tuitionFetchAll("student_fee_accounts");
      currentStudents = await tuitionFetchAll("students", "id,matricule,last_name,first_name,class_name");
    }

    const classResult = await db.from("classes").select("name").order("id", { ascending: true });
    if (classResult.error) throw classResult.error;
    const currentClasses = (classResult.data || []).map(row => row.name).filter(Boolean);
    const yearFees = fees.filter(row => row.school_year === year);
    const yearAccounts = accounts.filter(row => row.school_year === year);
    const classNames = [...new Set([...currentClasses, ...yearFees.map(row => row.class_name), ...yearAccounts.map(row => row.class_name)].filter(Boolean))];

    for (const id of ["tuition-filter-class", "tuition-fee-class", "tuition-payment-filter-class"]) {
      const select = document.getElementById(id);
      if (!select) continue;
      const previous = select.value;
      const prompt = id === "tuition-fee-class" ? `<option value="">Sélectionner une classe</option>` : `<option value="">Toutes les classes</option>`;
      select.innerHTML = prompt + classNames.map(name => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join("");
      if (classNames.includes(previous)) select.value = previous;
      else if (id === "tuition-fee-class" && classNames.length) select.value = classNames[0];
    }

    const accountIds = yearAccounts.map(account => account.id);
    let payments = [];
    let audit = [];
    for (let i = 0; i < accountIds.length; i += 100) {
      const idChunk = accountIds.slice(i, i + 100);
      payments.push(...await tuitionFetchAll("tuition_payments", "*", query => query.in("account_id", idChunk)));
    }
    const paymentIds = payments.map(payment => payment.id);
    for (let i = 0; i < paymentIds.length; i += 100) {
      const idChunk = paymentIds.slice(i, i + 100);
      try {
        audit.push(...await tuitionFetchAll("tuition_audit_log", "*", query =>
          query.eq("entity_table", "tuition_payments").in("entity_id", idChunk)));
      } catch (auditErr) {
        console.warn("Table tuition_audit_log non disponible ou optionnelle :", auditErr);
      }
    }
    if (token !== tuitionRefreshToken) return;

    tuitionView.fees = yearFees;
    tuitionView.accounts = yearAccounts;
    tuitionView.payments = payments;
    tuitionView.audit = audit;
    tuitionView.classes = classNames;
    tuitionView.students = currentStudents;
    tuitionView.hasLoaded = true;
    tuitionPopulateStudentSelect();
    tuitionFillFeeAmount();
    tuitionFillPaymentStudent();
    renderTuitionTracking();
    tuitionRenderHistory();
    if (status) {
      const classesWithoutFee = currentClasses.filter(name => !yearFees.some(fee => fee.class_name === name));
      status.textContent = !yearFees.length
        ? `Aucun tarif n’est encore défini pour ${year}.`
        : classesWithoutFee.length
          ? `Données réelles chargées pour ${year}. Tarif non défini pour : ${classesWithoutFee.join(", ")}.`
          : `Données réelles chargées pour ${year}. Les versements annulés restent dans l’historique.`;
    }
  } catch (error) {
    if (token !== tuitionRefreshToken) return;
    console.error("Lecture ou synchronisation des frais Supabase impossible :", error);
    tuitionSetEmpty(error?.message?.includes("school_year_fees")
      ? "Les tables des frais ne sont pas encore installées dans Supabase. La migration de cette fonctionnalité doit être appliquée avant son utilisation."
      : `Chargement impossible depuis Supabase : ${error?.message || "erreur inconnue"}`);
  }
}

function tuitionSetEmpty(message) {
  tuitionView.fees = [];
  tuitionView.accounts = [];
  tuitionView.payments = [];
  tuitionView.audit = [];
  tuitionView.students = [];
  tuitionView.hasLoaded = false;
  tuitionView.lastReceipt = null;
  document.getElementById("btn-print-tuition-receipt")?.classList.add("d-none");
  renderTuitionTracking();
  const status = document.getElementById("tuition-payment-status");
  if (status) status.textContent = message;
  const feeStatus = document.getElementById("tuition-fee-status");
  if (feeStatus) feeStatus.textContent = message;
}

function tuitionPopulateStudentSelect() {
  const select = document.getElementById("tuition-student-select");
  if (!select) return;
  const previous = select.value;
  const classFilter = document.getElementById("tuition-payment-filter-class")?.value || "";
  const searchFilter = (document.getElementById("tuition-payment-search-student")?.value || "").trim().toLocaleLowerCase("fr");

  let entries = tuitionView.students.length
    ? tuitionView.students.map(student => {
        const account = tuitionView.accounts.find(row => Number(row.student_id) === Number(student.id));
        const studentName = `${student.last_name || ""} ${student.first_name || ""}`.trim();
        const cls = student.class_name || account?.class_name || "";
        const mat = student.matricule || account?.student_matricule || "";
        return {
          value: account ? `account:${Number(account.id)}` : `student:${Number(student.id)}`,
          label: cls ? `${studentName} — ${cls}${mat ? ` (${mat})` : ""}` : studentName,
          className: cls,
          searchText: `${studentName} ${cls} ${mat}`.toLocaleLowerCase("fr")
        };
      })
    : tuitionView.accounts.map(account => ({
        value: `account:${Number(account.id)}`,
        label: account.class_name ? `${account.student_name} — ${account.class_name}${account.student_matricule ? ` (${account.student_matricule})` : ""}` : account.student_name,
        className: account.class_name || "",
        searchText: `${account.student_name} ${account.class_name || ""} ${account.student_matricule || ""}`.toLocaleLowerCase("fr")
      }));

  if (classFilter) entries = entries.filter(item => item.className === classFilter);
  if (searchFilter) entries = entries.filter(item => item.searchText.includes(searchFilter));

  entries.sort((a, b) => a.label.localeCompare(b.label, "fr"));
  select.innerHTML = `<option value="">Sélectionner un élève (${entries.length})</option>` +
    entries.map(item => `<option value="${item.value}">${escapeHTML(item.label)}</option>`).join("");

  if ([...select.options].some(option => option.value === previous)) {
    select.value = previous;
  } else if (entries.length === 1 && (classFilter || searchFilter)) {
    select.value = entries[0].value;
  }
}

function tuitionFillFeeAmount() {
  const className = document.getElementById("tuition-fee-class")?.value;
  const year = document.getElementById("tuition-filter-year")?.value || APP_STATE.academicYear;
  const fee = tuitionView.fees.find(row => row.class_name === className && row.school_year === year);
  const amount = document.getElementById("tuition-fee-amount");
  if (amount) amount.value = fee ? String(fee.amount) : "";
}

function tuitionFillPaymentStudent() {
  const selected = document.getElementById("tuition-student-select")?.value || "";
  const accountId = selected.startsWith("account:") ? selected.slice(8) : "";
  const account = tuitionView.accounts.find(row => String(row.id) === String(accountId));
  const classInput = document.getElementById("tuition-payment-class");
  const totalInput = document.getElementById("tuition-payment-total");
  const paymentInput = document.getElementById("tuition-payment-amount");
  const saveButton = document.getElementById("btn-save-tuition-payment");
  if (!account) {
    const studentId = selected.startsWith("student:") ? Number(selected.slice(8)) : null;
    const student = tuitionView.students.find(row => Number(row.id) === studentId);
    if (classInput) classInput.value = student?.class_name || "";
    if (totalInput) totalInput.value = student ? "Tarif non défini" : "";
    if (paymentInput) { paymentInput.value = ""; paymentInput.removeAttribute("max"); }
    if (saveButton) saveButton.disabled = true;
    return;
  }
  const totals = tuitionGetAccountTotals(account);
  if (classInput) classInput.value = account.class_name || "";
  if (totalInput) totalInput.value = tuitionFormatMoney(totals.total);
  if (paymentInput) { paymentInput.value = ""; paymentInput.max = String(totals.remaining); }
  if (saveButton) saveButton.disabled = totals.remaining <= 0;
}

async function tuitionSaveFee(event) {
  event.preventDefault();
  if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
  if (!db || !navigator.onLine) return alert("Une connexion à Supabase est nécessaire pour enregistrer un tarif.");
  const className = document.getElementById("tuition-fee-class")?.value;
  const schoolYear = document.getElementById("tuition-filter-year")?.value || APP_STATE.academicYear;
  const amount = Number(document.getElementById("tuition-fee-amount")?.value);
  const button = document.getElementById("btn-save-tuition-fee");
  const status = document.getElementById("tuition-fee-status");
  if (!className || !schoolYear || !Number.isFinite(amount) || amount < 0) return alert("Sélectionnez une classe et saisissez un montant valide.");
  if (button) button.disabled = true;
  if (status) status.textContent = "Enregistrement du tarif dans Supabase…";
  try {
    const { error } = await db.rpc("set_school_year_fee", {
      p_class_name: className,
      p_school_year: schoolYear,
      p_amount: amount,
      p_initialize_roster: schoolYear === APP_STATE.academicYear
    });
    if (error) throw error;
    if (status) status.textContent = "Tarif enregistré. Les élèves ayant déjà un versement conservent leur total; les autres sont actualisés.";
    await refreshTuitionData();
  } catch (error) {
    console.error("Enregistrement du tarif impossible :", error);
    if (status) status.textContent = `Le tarif n’a pas été enregistré : ${error?.message || "erreur Supabase"}`;
  } finally {
    if (button) button.disabled = false;
  }
}

async function tuitionSavePayment(event) {
  event.preventDefault();
  if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
  if (!db || !navigator.onLine) return alert("Une connexion à Supabase est nécessaire. Aucun paiement ne sera enregistré hors ligne.");
  const selectedStudent = document.getElementById("tuition-student-select")?.value || "";
  const accountId = selectedStudent.startsWith("account:") ? Number(selectedStudent.slice(8)) : NaN;
  const account = tuitionView.accounts.find(row => Number(row.id) === accountId);
  const amount = Number(document.getElementById("tuition-payment-amount")?.value);
  const date = document.getElementById("tuition-payment-date")?.value;
  const method = document.getElementById("tuition-payment-method")?.value;
  const otherMethod = document.getElementById("tuition-payment-other-method")?.value.trim() || null;
  const observations = document.getElementById("tuition-payment-observations")?.value.trim() || null;
  const totals = account ? tuitionGetAccountTotals(account) : null;
  const button = document.getElementById("btn-save-tuition-payment");
  const status = document.getElementById("tuition-payment-status");
  if (!account || !Number.isFinite(amount) || amount <= 0 || !date || !method || (method === "Autre" && !otherMethod)) {
    return alert("Renseignez l’élève, le montant, la date et le mode de paiement.");
  }
  if (amount > totals.remaining) return alert("Le montant dépasse le reste à payer.");
  if (button) button.disabled = true;
  if (status) status.textContent = "Enregistrement sécurisé du versement dans Supabase…";
  let paymentSaved = false;
  try {
    const { data, error } = await db.rpc("record_tuition_payment", {
      p_account_id: accountId, p_amount: amount, p_paid_on: date,
      p_payment_method: method, p_other_method: otherMethod, p_observations: observations
    });
    if (error) throw error;
    paymentSaved = true;
    let payment = Array.isArray(data) ? data[0] : data;
    if (!payment?.id) {
      const { data: latestPayment, error: paymentReadError } = await db.from("tuition_payments")
        .select("*").eq("account_id", accountId).order("id", { ascending: false }).limit(1).maybeSingle();
      if (paymentReadError) throw paymentReadError;
      payment = latestPayment;
    }
    if (!payment?.id) throw new Error("Le versement a été accepté, mais le reçu retourné est introuvable.");
    await refreshTuitionData();
    const updatedAccount = tuitionView.accounts.find(row => Number(row.id) === accountId) || account;
    tuitionView.lastReceipt = { account: updatedAccount, payment };
    tuitionView.receiptDraft = null;
    tuitionShowReceiptButton(payment?.receipt_number);
    document.getElementById("form-tuition-payment")?.reset();
    const dateInput = document.getElementById("tuition-payment-date");
    if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
    document.getElementById("tuition-other-method-group")?.classList.add("d-none");
    tuitionFillPaymentStudent();
    if (status) status.textContent = `Versement enregistré dans Supabase (${payment?.receipt_number || "reçu créé"}). Cliquez sur « Imprimer » pour ouvrir l'aperçu du reçu.`;
    logActivity("FRAIS", "Enregistrement versement", "Paiement", `${updatedAccount.student_name} (${payment?.receipt_number || ""})`, null, `${tuitionFormatMoney(amount)} (${method})`);
    pushNotification("PAIEMENT", `Versement enregistré pour ${updatedAccount.student_name} : ${tuitionFormatMoney(amount)} (${payment?.receipt_number || ""}).`, "ADMIN");
  } catch (error) {
    console.error("Enregistrement du versement impossible :", error);
    if (status) status.textContent = paymentSaved
      ? `Le versement est bien enregistré dans Supabase, mais son reçu n’a pas pu être chargé : ${error?.message || "erreur Supabase"}. Ne ressaisissez pas le paiement.`
      : `Le versement n’a pas été enregistré : ${error?.message || "erreur Supabase"}`;
  } finally {
    if (button) button.disabled = false;
  }
}

function tuitionShowReceiptButton(receiptNumber) {
  const button = document.getElementById("btn-print-tuition-receipt");
  if (!button) return;
  button.textContent = receiptNumber ? `🖨️ Imprimer (${receiptNumber})` : "🖨️ Imprimer le reçu";
  button.classList.remove("d-none");
}

function tuitionResolveReceiptMethodChoice(paymentMethod, otherMethod = "") {
  if (paymentMethod === "Autre") {
    const raw = String(otherMethod || "").trim();
    const normalized = raw.toLowerCase();
    if (normalized === "virement" || normalized.startsWith("virement ")) {
      return { radio: "Virement", other: raw.slice(8).trim() };
    }
    if (normalized === "chèque" || normalized === "cheque" || normalized.startsWith("chèque ") || normalized.startsWith("cheque ")) {
      return { radio: "Chèque", other: raw.replace(/^ch[eè]que\s*/i, "").trim() };
    }
    return { radio: "Autre", other: raw };
  }
  return { radio: paymentMethod || "Espèces", other: "" };
}

function tuitionReadReceiptMethodForDb() {
  const checkedRadio = document.querySelector("input[name='receipt_method_radio']:checked")?.value || "Espèces";
  const customText = document.getElementById("receipt-input-other-method")?.value.trim() || "";
  if (checkedRadio === "Espèces" || checkedRadio === "TMoney" || checkedRadio === "Flooz") {
    return { payment_method: checkedRadio, other_method: null, display: checkedRadio };
  }
  if (checkedRadio === "Virement" || checkedRadio === "Chèque") {
    return {
      payment_method: "Autre",
      other_method: customText ? `${checkedRadio} ${customText}` : checkedRadio,
      display: checkedRadio
    };
  }
  return { payment_method: "Autre", other_method: customText || null, display: customText || "Autre" };
}

function tuitionAmountToFrenchWords(value) {
  const num = Math.floor(Number(value));
  if (!Number.isFinite(num) || num <= 0) return "";
  const units = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
  const tens = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"];
  const under100 = (n) => {
    if (n < 20) return units[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (t === 7 || t === 9) return `${tens[t]}-${units[10 + u]}`;
    if (u === 0) return t === 8 ? "quatre-vingts" : tens[t];
    if (u === 1 && t !== 8) return `${tens[t]} et un`;
    return `${tens[t]}-${units[u]}`;
  };
  const under1000 = (n) => {
    if (n < 100) return under100(n);
    const c = Math.floor(n / 100);
    const r = n % 100;
    const prefix = c === 1 ? "cent" : `${units[c]} cent${r === 0 ? "s" : ""}`;
    return r === 0 ? prefix : `${prefix} ${under100(r)}`;
  };
  const parts = [];
  const millions = Math.floor(num / 1000000);
  const thousands = Math.floor((num % 1000000) / 1000);
  const rest = num % 1000;
  if (millions > 0) parts.push(`${under1000(millions)} million${millions > 1 ? "s" : ""}`);
  if (thousands > 0) parts.push(thousands === 1 ? "mille" : `${under1000(thousands)} mille`);
  if (rest > 0) parts.push(under1000(rest));
  const text = parts.join(" ").trim();
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} francs CFA`;
}

function tuitionUpdateReceiptDraftBalance() {
  const draft = tuitionView.receiptDraft;
  const amountVal = Number(document.getElementById("receipt-input-amount")?.value);
  const wordsEl = document.getElementById("receipt-input-sum-words");
  if (wordsEl && Number.isFinite(amountVal) && amountVal > 0) {
    wordsEl.value = tuitionAmountToFrenchWords(amountVal);
  }
  if (!draft) return;
  const balEl = document.getElementById("receipt-input-balance");
  if (!balEl) return;
  if (!Number.isFinite(amountVal) || amountVal < 0) {
    balEl.value = tuitionFormatMoney(draft.remainingBefore);
    return;
  }
  const remainingAfter = Math.max(0, draft.remainingBefore - amountVal);
  balEl.value = tuitionFormatMoney(remainingAfter);
}

function tuitionSyncReceiptOtherVisibility() {
  const checked = document.querySelector("input[name='receipt_method_radio']:checked")?.value;
  const refInput = document.getElementById("receipt-input-other-method");
  if (refInput) refInput.required = checked === "Autre";
}

function tuitionFillReceipt(account, payment, isDraft = false) {
  if (!account || !payment || payment.voided_at) return false;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val ?? "";
  };

  setVal("receipt-input-number", isDraft ? "BROUILLON (non enregistré)" : (payment.receipt_number || "RII-00000001"));
  setVal("receipt-input-date", String(payment.paid_on || new Date().toISOString()).slice(0, 10));
  setVal("receipt-input-from", `${account.student_name || ""} (Parent d'élève)`);
  setVal("receipt-input-class", account.class_name || "");
  setVal("receipt-input-matricule", account.student_matricule || "");
  const numericAmount = payment.amount !== undefined && payment.amount !== "" ? Number(payment.amount) : 0;
  setVal("receipt-input-amount", numericAmount > 0 ? String(numericAmount) : "");
  setVal("receipt-input-sum-words", numericAmount > 0 ? tuitionAmountToFrenchWords(numericAmount) : "");
  setVal("receipt-input-total", tuitionFormatMoney(account.total_fee || 0));
  setVal("receipt-input-balance", tuitionFormatMoney(payment.balance_after ?? 0));
  setVal("receipt-input-reason", `Frais de scolarité annuelle - ${tuitionCurrentYear()}`);
  setVal("receipt-input-observations", payment.observations || "");

  const resolved = tuitionResolveReceiptMethodChoice(payment.payment_method, payment.other_method);
  const radios = document.querySelectorAll("input[name='receipt_method_radio']");
  radios.forEach(r => { r.checked = (r.value === resolved.radio); });
  setVal("receipt-input-other-method", resolved.other);
  tuitionSyncReceiptOtherVisibility();

  const saveModalBtn = document.getElementById("btn-save-from-receipt-modal");
  const statusEl = document.getElementById("receipt-modal-status");
  if (saveModalBtn) saveModalBtn.classList.toggle("d-none", !isDraft);
  const amountEl = document.getElementById("receipt-input-amount");
  const dateEl = document.getElementById("receipt-input-date");
  const obsEl = document.getElementById("receipt-input-observations");
  const otherEl = document.getElementById("receipt-input-other-method");
  if (amountEl) amountEl.readOnly = !isDraft;
  if (dateEl) dateEl.disabled = !isDraft;
  if (obsEl) obsEl.readOnly = !isDraft;
  if (otherEl) otherEl.readOnly = !isDraft;
  radios.forEach(r => { r.disabled = !isDraft; });
  if (statusEl) {
    statusEl.textContent = isDraft
      ? "Modifiez le formulaire ci-dessus si besoin puis cliquez sur « Enregistrer » avant d'imprimer le reçu officiel."
      : `Reçu officiel ${payment.receipt_number || ""} prêt pour impression.`;
  }
  return true;
}

function tuitionOpenDraftReceipt() {
  if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
  const selectedStudent = document.getElementById("tuition-student-select")?.value || "";
  const accountId = selectedStudent.startsWith("account:") ? Number(selectedStudent.slice(8)) : NaN;
  const account = tuitionView.accounts.find(row => Number(row.id) === accountId);
  if (!account) return alert("Veuillez d'abord sélectionner un élève ayant un tarif configuré.");

  const totals = tuitionGetAccountTotals(account);
  if (totals.remaining <= 0) return alert("Cet élève a déjà soldé ses frais de scolarité.");

  const amount = Number(document.getElementById("tuition-payment-amount")?.value) || totals.remaining;
  const paidOn = document.getElementById("tuition-payment-date")?.value || new Date().toISOString().slice(0, 10);
  const method = document.getElementById("tuition-payment-method")?.value || "Espèces";
  const otherMethod = document.getElementById("tuition-payment-other-method")?.value.trim() || "";
  const observations = document.getElementById("tuition-payment-observations")?.value.trim() || "";

  tuitionView.receiptDraft = {
    accountId: Number(account.id),
    remainingBefore: totals.remaining
  };
  tuitionFillReceipt(account, {
    amount,
    paid_on: paidOn,
    payment_method: method,
    other_method: otherMethod,
    observations,
    balance_after: Math.max(0, totals.remaining - amount)
  }, true);
  document.getElementById("modal-tuition-receipt-preview")?.classList.remove("d-none");
}

function tuitionPrintReceipt(receipt) {
  if (APP_STATE.currentUser?.role !== "admin") return alert("L’impression des reçus est réservée à la Direction.");
  if (!receipt || !receipt.account || !receipt.payment || receipt.payment.voided_at) {
    return alert("Aucun reçu enregistré valide n’est sélectionné.");
  }
  tuitionView.receiptDraft = null;
  if (!tuitionFillReceipt(receipt.account, receipt.payment, false)) {
    return alert("Aucun reçu valide n’est sélectionné.");
  }
  document.getElementById("modal-tuition-receipt-preview")?.classList.remove("d-none");
}

function setupReceiptModalHandlers() {
  document.getElementById("btn-close-receipt-modal")?.addEventListener("click", () => {
    tuitionView.receiptDraft = null;
    document.getElementById("modal-tuition-receipt-preview")?.classList.add("d-none");
  });
  document.getElementById("btn-cancel-receipt-modal")?.addEventListener("click", () => {
    tuitionView.receiptDraft = null;
    document.getElementById("modal-tuition-receipt-preview")?.classList.add("d-none");
  });
  document.querySelectorAll("input[name='receipt_method_radio']").forEach(radio => {
    radio.addEventListener("change", tuitionSyncReceiptOtherVisibility);
  });
  document.getElementById("receipt-input-amount")?.addEventListener("input", tuitionUpdateReceiptDraftBalance);

  document.getElementById("btn-save-from-receipt-modal")?.addEventListener("click", async () => {
    const draft = tuitionView.receiptDraft;
    if (!draft) return;
    if (!db || !navigator.onLine) return alert("Une connexion à Supabase est nécessaire pour enregistrer le versement.");
    const amount = Number(document.getElementById("receipt-input-amount")?.value);
    const paidOn = document.getElementById("receipt-input-date")?.value;
    const observations = document.getElementById("receipt-input-observations")?.value.trim() || null;
    const methodInfo = tuitionReadReceiptMethodForDb();
    const statusEl = document.getElementById("receipt-modal-status");
    const saveBtn = document.getElementById("btn-save-from-receipt-modal");

    if (!Number.isFinite(amount) || amount <= 0 || !paidOn) {
      return alert("Veuillez saisir un montant valide et une date.");
    }
    if (amount > draft.remainingBefore) {
      return alert("Le montant saisi dépasse le reste à payer.");
    }
    if (methodInfo.payment_method === "Autre" && !methodInfo.other_method) {
      return alert("Veuillez préciser le mode de paiement.");
    }

    if (saveBtn) saveBtn.disabled = true;
    if (statusEl) statusEl.textContent = "Enregistrement du versement dans Supabase…";
    try {
      const { data, error } = await db.rpc("record_tuition_payment", {
        p_account_id: draft.accountId,
        p_amount: amount,
        p_paid_on: paidOn,
        p_payment_method: methodInfo.payment_method,
        p_other_method: methodInfo.other_method,
        p_observations: observations
      });
      if (error) throw error;
      let payment = Array.isArray(data) ? data[0] : data;
      if (!payment?.id) {
        const { data: latestPayment, error: readErr } = await db.from("tuition_payments")
          .select("*").eq("account_id", draft.accountId).order("id", { ascending: false }).limit(1).maybeSingle();
        if (readErr) throw readErr;
        payment = latestPayment;
      }
      await refreshTuitionData();
      const updatedAccount = tuitionView.accounts.find(row => Number(row.id) === draft.accountId);
      tuitionView.lastReceipt = { account: updatedAccount, payment };
      tuitionView.receiptDraft = null;
      tuitionShowReceiptButton(payment?.receipt_number);
      tuitionFillReceipt(updatedAccount, payment, false);
      document.getElementById("form-tuition-payment")?.reset();
      const dateInput = document.getElementById("tuition-payment-date");
      if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
      tuitionFillPaymentStudent();
    } catch (error) {
      console.error("Enregistrement depuis le reçu impossible :", error);
      if (statusEl) statusEl.textContent = `Erreur : ${error?.message || "enregistrement impossible"}`;
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  });

  document.getElementById("btn-trigger-print-receipt")?.addEventListener("click", () => {
    if (tuitionView.receiptDraft) {
      alert("Veuillez d'abord cliquer sur « Enregistrer » pour attribuer un numéro officiel au reçu avant impression.");
      return;
    }
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val || "—";
    };

    const rawAmount = Number(document.getElementById("receipt-input-amount")?.value);
    const formattedAmount = Number.isFinite(rawAmount) ? tuitionFormatMoney(rawAmount) : document.getElementById("receipt-input-amount")?.value;
    const methodInfo = tuitionReadReceiptMethodForDb();

    setText("print-receipt-number", document.getElementById("receipt-input-number")?.value);
    setText("print-receipt-date", tuitionFormatDate(document.getElementById("receipt-input-date")?.value));
    setText("print-receipt-from", document.getElementById("receipt-input-from")?.value);
    setText("print-receipt-class", document.getElementById("receipt-input-class")?.value);
    setText("print-receipt-matricule", document.getElementById("receipt-input-matricule")?.value);
    setText("print-receipt-sum-words", document.getElementById("receipt-input-sum-words")?.value);
    setText("print-receipt-amount", formattedAmount);
    setText("print-receipt-total", document.getElementById("receipt-input-total")?.value);
    setText("print-receipt-balance", document.getElementById("receipt-input-balance")?.value);
    setText("print-receipt-reason", document.getElementById("receipt-input-reason")?.value);
    setText("print-receipt-receivedby", document.getElementById("receipt-input-receivedby")?.value);
    setText("print-receipt-method", methodInfo.display);
    setText("print-receipt-ref", document.getElementById("receipt-input-other-method")?.value.trim() || "—");

    document.getElementById("modal-tuition-receipt-preview")?.classList.add("d-none");
    document.getElementById("tuition-receipt-sheet")?.setAttribute("aria-hidden", "false");
    document.body.classList.add("printing-tuition-receipt");

    window.addEventListener("afterprint", () => {
      document.body.classList.remove("printing-tuition-receipt");
      document.getElementById("tuition-receipt-sheet")?.setAttribute("aria-hidden", "true");
    }, { once: true });

    window.print();
  });
}

function getFilteredTuitionAccounts() {
  const className = document.getElementById("tuition-filter-class")?.value || "";
  const statusFilter = document.getElementById("tuition-filter-status")?.value || "";
  const search = (document.getElementById("tuition-search-student")?.value || "").trim().toLocaleLowerCase("fr");
  return tuitionView.accounts.filter(account => {
    if (className && account.class_name !== className) return false;
    const totals = tuitionGetAccountTotals(account);
    if (statusFilter && totals.status !== statusFilter) return false;
    const haystack = `${account.student_name} ${account.student_matricule}`.toLocaleLowerCase("fr");
    return !search || haystack.includes(search);
  }).sort((a, b) => `${a.student_name}`.localeCompare(`${b.student_name}`, "fr"));
}

function tuitionPrintClassReport() {
  if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
  if (!tuitionView.hasLoaded) return alert("Veuillez attendre le chargement des données depuis Supabase.");
  const visible = getFilteredTuitionAccounts();
  const year = tuitionCurrentYear();
  const className = document.getElementById("tuition-filter-class")?.value || "Toutes les classes";
  const statusEl = document.getElementById("tuition-filter-status");
  const statusLabel = statusEl?.options[statusEl.selectedIndex]?.text || "Tous les statuts";
  const statusLabels = { paid: "Payé", partial: "Partiellement payé", unpaid: "Non payé" };

  document.getElementById("tuition-report-year").textContent = year;
  document.getElementById("tuition-report-class").textContent = className;
  document.getElementById("tuition-report-status").textContent = statusLabel;
  document.getElementById("tuition-report-count").textContent = String(visible.length);
  document.getElementById("tuition-report-date").textContent = new Date().toLocaleDateString("fr-FR");

  const totalsSum = visible.reduce((acc, account) => {
    const t = tuitionGetAccountTotals(account);
    acc.total += t.total;
    acc.paid += t.paid;
    acc.remaining += t.remaining;
    return acc;
  }, { total: 0, paid: 0, remaining: 0 });

  const totalsBox = document.getElementById("tuition-report-totals");
  if (totalsBox) {
    totalsBox.innerHTML = `
      <span><strong>Total attendu :</strong> ${tuitionFormatMoney(totalsSum.total)}</span>
      <span><strong>Total encaissé :</strong> ${tuitionFormatMoney(totalsSum.paid)}</span>
      <span><strong>Reste à percevoir :</strong> ${tuitionFormatMoney(totalsSum.remaining)}</span>
    `;
  }

  const tbody = document.getElementById("tuition-report-tbody");
  if (tbody) {
    tbody.innerHTML = visible.map((account, idx) => {
      const t = tuitionGetAccountTotals(account);
      return `<tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHTML(account.student_name)}</strong></td>
        <td>${escapeHTML(account.class_name)}</td>
        <td>${tuitionFormatMoney(t.total)}</td>
        <td>${tuitionFormatMoney(t.paid)}</td>
        <td>${tuitionFormatMoney(t.remaining)}</td>
        <td>${statusLabels[t.status] || "—"}</td>
      </tr>`;
    }).join("") || `<tr><td colspan="7" class="text-center">Aucun élève ne correspond à la sélection.</td></tr>`;
  }

  document.getElementById("tuition-report-sheet")?.setAttribute("aria-hidden", "false");
  document.body.classList.add("printing-tuition-report");
  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing-tuition-report");
    document.getElementById("tuition-report-sheet")?.setAttribute("aria-hidden", "true");
  }, { once: true });
  window.print();
}

function renderTuitionTracking() {
  const body = document.getElementById("tuition-tracking-body");
  if (!body) return;
  const className = document.getElementById("tuition-filter-class")?.value || "";
  const accountsForStats = tuitionView.accounts.filter(account => !className || account.class_name === className);
  const aggregate = accountsForStats.reduce((totals, account) => {
    const row = tuitionGetAccountTotals(account);
    totals.expected += row.total;
    totals.collected += row.paid;
    totals.remaining += row.remaining;
    totals[row.status] += 1;
    return totals;
  }, { expected: 0, collected: 0, remaining: 0, paid: 0, partial: 0, unpaid: 0 });
  const values = {
    "tuition-total-expected": tuitionView.hasLoaded ? tuitionFormatMoney(aggregate.expected) : "—",
    "tuition-total-collected": tuitionView.hasLoaded ? tuitionFormatMoney(aggregate.collected) : "—",
    "tuition-total-outstanding": tuitionView.hasLoaded ? tuitionFormatMoney(aggregate.remaining) : "—",
    "tuition-count-paid": tuitionView.hasLoaded ? aggregate.paid : "—",
    "tuition-count-partial": tuitionView.hasLoaded ? aggregate.partial : "—",
    "tuition-count-unpaid": tuitionView.hasLoaded ? aggregate.unpaid : "—"
  };
  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  const statusLabels = { paid: "PAYÉ", partial: "PARTIELLEMENT PAYÉ", unpaid: "NON PAYÉ" };
  const statusClasses = { paid: "badge-success", partial: "badge-warning", unpaid: "badge-danger" };
  const visible = getFilteredTuitionAccounts();
  const countEl = document.getElementById("tuition-selection-count");
  if (countEl) countEl.textContent = tuitionView.hasLoaded ? String(visible.length) : "0";

  if (!tuitionView.fees.length) {
    body.innerHTML = `<tr><td colspan="7" class="text-center text-muted">Aucun tarif configuré pour cette année scolaire.</td></tr>`;
    return;
  }
  body.innerHTML = visible.map(account => {
    const totals = tuitionGetAccountTotals(account);
    return `<tr>
      <td><strong>${escapeHTML(account.student_name)}</strong></td>
      <td>${escapeHTML(account.class_name)}</td>
      <td>${tuitionFormatMoney(totals.total)}</td>
      <td>${tuitionFormatMoney(totals.paid)}</td>
      <td>${tuitionFormatMoney(totals.remaining)}</td>
      <td><span class="badge ${statusClasses[totals.status]}">${statusLabels[totals.status]}</span></td>
      <td><button type="button" class="btn btn-sm btn-secondary" data-tuition-action="history" data-account-id="${Number(account.id)}">Voir l’historique</button></td>
    </tr>`;
  }).join("") || `<tr><td colspan="7" class="text-center text-muted">Aucun élève ne correspond aux filtres.</td></tr>`;
}

function tuitionRenderHistory() {
  const body = document.getElementById("tuition-history-body");
  const account = tuitionView.accounts.find(row => Number(row.id) === Number(tuitionView.historyAccountId));
  if (!body || !account) return;
  const payments = tuitionView.payments.filter(payment => Number(payment.account_id) === Number(account.id))
    .sort((a, b) => `${b.paid_on}`.localeCompare(`${a.paid_on}`) || Number(b.id) - Number(a.id));
  body.innerHTML = payments.map(payment => {
    const cancelled = Boolean(payment.voided_at);
    const changes = tuitionView.audit.filter(event =>
      event.entity_table === "tuition_payments" && Number(event.entity_id) === Number(payment.id) && event.action !== "INSERT"
    ).sort((a, b) => `${a.performed_at}`.localeCompare(`${b.performed_at}`));
    const trace = changes.length ? `<details class="tuition-audit-details"><summary>${changes.length} correction(s) tracée(s)</summary><ul>${changes.map(change => {
      const before = change.old_values || {};
      const after = change.new_values || {};
      const details = [];
      if (before.amount !== after.amount) details.push(`Montant : ${tuitionFormatMoney(before.amount)} → ${tuitionFormatMoney(after.amount)}`);
      if (before.paid_on !== after.paid_on) details.push(`Date : ${tuitionFormatDate(before.paid_on)} → ${tuitionFormatDate(after.paid_on)}`);
      if (before.payment_method !== after.payment_method || before.other_method !== after.other_method) {
        const oldMethod = before.payment_method === "Autre" ? (before.other_method || "Autre") : before.payment_method;
        const newMethod = after.payment_method === "Autre" ? (after.other_method || "Autre") : after.payment_method;
        details.push(`Mode : ${escapeHTML(oldMethod || "—")} → ${escapeHTML(newMethod || "—")}`);
      }
      if (before.observations !== after.observations) details.push("Observations corrigées");
      if (!before.voided_at && after.voided_at) details.push(`Annulé : ${escapeHTML(after.void_reason || "motif enregistré")}`);
      return `<li>${tuitionFormatDate(change.performed_at)} — ${details.join("; ") || "Solde du reçu recalculé après une correction."}</li>`;
    }).join("")}</ul></details>` : "";
    return `<tr class="${cancelled ? "tuition-payment-voided" : ""}">
      <td><strong>${escapeHTML(payment.receipt_number || "—")}</strong>${cancelled ? `<small class="tuition-payment-void-label">ANNULÉ</small>` : ""}</td>
      <td>${tuitionFormatDate(payment.paid_on)}</td>
      <td>${tuitionFormatMoney(payment.amount)}</td>
      <td>${escapeHTML(payment.payment_method === "Autre" ? (payment.other_method || "Autre") : payment.payment_method)}</td>
      <td>${escapeHTML(payment.observations || (cancelled ? `Annulation : ${payment.void_reason || "raison non précisée"}` : "—"))}${trace}</td>
      <td class="tuition-payment-actions">
        <button type="button" class="btn btn-sm btn-secondary" data-tuition-action="print" data-payment-id="${Number(payment.id)}" ${cancelled ? "disabled" : ""}>Reçu</button>
        <button type="button" class="btn btn-sm btn-primary" data-tuition-action="edit" data-payment-id="${Number(payment.id)}" ${cancelled ? "disabled" : ""}>Corriger</button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-tuition-action="void" data-payment-id="${Number(payment.id)}" ${cancelled ? "disabled" : ""}>Annuler</button>
      </td>
    </tr>`;
  }).join("") || `<tr><td colspan="6" class="text-center text-muted">Aucun versement enregistré pour cet élève et cette année.</td></tr>`;
}

async function tuitionHandleHistoryAction(event) {
  const button = event.target.closest("button[data-tuition-action]");
  if (!button) return;
  if (APP_STATE.currentUser?.role !== "admin") return;
  const action = button.dataset.tuitionAction;
  if (action === "history") {
    tuitionView.historyAccountId = Number(button.dataset.accountId);
    tuitionRenderHistory();
    document.getElementById("modal-tuition-history")?.classList.remove("d-none");
    return;
  }
  const payment = tuitionView.payments.find(row => Number(row.id) === Number(button.dataset.paymentId));
  if (!payment || payment.voided_at) return;
  if (action === "print") {
    const account = tuitionView.accounts.find(row => Number(row.id) === Number(payment.account_id));
    tuitionPrintReceipt({ account, payment });
    return;
  }
  if (action === "edit") {
    tuitionOpenPaymentEdit(payment);
    return;
  }
  if (action === "void") {
    if (!window.confirm(`Confirmez-vous l’annulation du reçu ${payment.receipt_number} ? Le versement restera visible dans l’historique.`)) return;
    const reason = window.prompt("Motif obligatoire de l’annulation :", "Correction d’une erreur de saisie");
    if (!reason || !reason.trim()) return;
    button.disabled = true;
    try {
      const { error } = await db.rpc("void_tuition_payment", { p_payment_id: Number(payment.id), p_reason: reason.trim() });
      if (error) throw error;
      logActivity("FRAIS", "Annulation versement", "Reçu", payment.receipt_number || String(payment.id), tuitionFormatMoney(payment.amount), `Annulé (${reason.trim()})`);
      pushNotification("PAIEMENT", `Reçu ${payment.receipt_number || ""} annulé (${reason.trim()}).`, "ADMIN");
      await refreshTuitionData();
      tuitionRenderHistory();
    } catch (error) {
      console.error("Annulation du versement impossible :", error);
      alert(`Le versement n’a pas été annulé : ${error?.message || "erreur Supabase"}`);
    } finally {
      button.disabled = false;
    }
  }
}

function tuitionOpenPaymentEdit(payment) {
  tuitionView.editingPaymentId = Number(payment.id);
  document.getElementById("tuition-edit-amount").value = String(payment.amount);
  document.getElementById("tuition-edit-date").value = String(payment.paid_on).slice(0, 10);
  document.getElementById("tuition-edit-method").value = payment.payment_method;
  document.getElementById("tuition-edit-other-method").value = payment.other_method || "";
  document.getElementById("tuition-edit-observations").value = payment.observations || "";
  tuitionToggleEditOtherMethod();
  document.getElementById("tuition-edit-status").textContent = "La correction sera ajoutée à la traçabilité du compte.";
  document.getElementById("modal-tuition-edit-payment")?.classList.remove("d-none");
}

async function tuitionSubmitPaymentEdit(event) {
  event.preventDefault();
  if (APP_STATE.currentUser?.role !== "admin" || !db || !navigator.onLine) return alert("Une connexion Direction à Supabase est nécessaire.");
  const paymentId = Number(tuitionView.editingPaymentId);
  const amount = Number(document.getElementById("tuition-edit-amount")?.value);
  const date = document.getElementById("tuition-edit-date")?.value;
  const method = document.getElementById("tuition-edit-method")?.value;
  const otherMethod = document.getElementById("tuition-edit-other-method")?.value.trim() || null;
  const observations = document.getElementById("tuition-edit-observations")?.value.trim() || null;
  const status = document.getElementById("tuition-edit-status");
  const button = document.getElementById("btn-submit-tuition-edit");
  if (!Number.isFinite(amount) || amount <= 0 || !date || !method || (method === "Autre" && !otherMethod)) return alert("Vérifiez le montant, la date et le mode de paiement.");
  if (button) button.disabled = true;
  try {
    const { data, error } = await db.rpc("update_tuition_payment", {
      p_payment_id: paymentId, p_amount: amount, p_paid_on: date,
      p_payment_method: method, p_other_method: otherMethod, p_observations: observations
    });
    if (error) throw error;
    const correctedPayment = Array.isArray(data) ? data[0] : data;
    document.getElementById("modal-tuition-edit-payment")?.classList.add("d-none");
    await refreshTuitionData();
    if (Number(tuitionView.lastReceipt?.payment?.id) === paymentId && correctedPayment) {
      const account = tuitionView.accounts.find(row => Number(row.id) === Number(correctedPayment.account_id));
      if (account) tuitionView.lastReceipt = { account, payment: correctedPayment };
    }
    tuitionRenderHistory();
  } catch (error) {
    console.error("Correction du versement impossible :", error);
    if (status) status.textContent = `Correction non enregistrée : ${error?.message || "erreur Supabase"}`;
  } finally {
    if (button) button.disabled = false;
  }
}

function setupBulletinFilters() {
  // Synchroniser la liste des classes avec les classes réelles existantes
  const classFilter = document.getElementById("bulletin-filter-class");
  if (classFilter) {
    const currentCls = classFilter.value;
    classFilter.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
    if (currentCls && APP_STATE.classes.includes(currentCls)) {
      classFilter.value = currentCls;
    }
  }

  document.getElementById("bulletin-filter-class")?.addEventListener("change", () => {
    populateBulletinStudentDropdown();
  });

  document.getElementById("bulletin-filter-trimester")?.addEventListener("change", () => {
    const sel = document.getElementById("bulletin-select-student");
    if (sel?.value) loadBulletinForStudent(sel.value);
  });
}

function populateBulletinStudentDropdown() {
  const sel = document.getElementById("bulletin-select-student");
  const classFilter = document.getElementById("bulletin-filter-class");
  if (!sel) return;

  // Mise à jour des options de classe si besoin
  if (classFilter && classFilter.children.length === 0) {
    classFilter.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
  }

  const currentCls = classFilter?.value || (APP_STATE.classes[0] || "6e");
  const classStudents = APP_STATE.students.filter(s => s.class === currentCls);

  sel.innerHTML = classStudents.map(s => 
    `<option value="${s.matricule}">${s.lastName} ${s.firstName} (${s.matricule})</option>`
  ).join("") || `<option value="">Aucun élève dans cette classe</option>`;

  sel.onchange = () => loadBulletinForStudent(sel.value);

  if (classStudents.length > 0) {
    loadBulletinForStudent(classStudents[0].matricule);
  }
}

// ==========================================================
// GESTION DES NOTES ENSEIGNANT
// ==========================================================
function setupTeacherGradeSection() {
  const btnSave = document.getElementById("btn-save-teacher-grades");
  const btnPrintSheet = document.getElementById("btn-print-teacher-gradesheet");
  const classSel = document.getElementById("teacher-select-class");
  const subjSel = document.getElementById("teacher-select-subject");
  const trimSel = document.getElementById("teacher-select-trimester");
  const searchInput = document.getElementById("teacher-search-student");

  [classSel, subjSel, trimSel].forEach(s => s?.addEventListener("change", filterTeacherGrades));
  searchInput?.addEventListener("input", filterTeacherGrades);

  btnSave?.addEventListener("click", async () => {
    if (isCurrentYearClosed()) {
      alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);
      return;
    }
    const trimester = trimSel?.value || APP_STATE.currentTrimester;
    const trimConfig = (APP_STATE.trimestersConfig || []).find(t => t.name === trimester);
    if (trimConfig && trimConfig.closed) {
      alert(`⛔ Action impossible : le ${trimester} est officiellement clôturé par la Direction.`);
      return;
    }

    btnSave.disabled = true;
    btnSave.textContent = "💾 Enregistrement en cours...";

    const inputs = document.querySelectorAll(".teacher-grade-row-input");
    const updates = [];
    const modifiedValidated = [];

    inputs.forEach(row => {
      const mat = row.getAttribute("data-student");
      const interro = parseFloat(row.querySelector(".input-interro")?.value) || 0;
      const devoir = parseFloat(row.querySelector(".input-devoir")?.value) || 0;
      const compo = parseFloat(row.querySelector(".input-compo")?.value) || 0;
      const subName = subjSel.value || "Mathématiques";
      const moyClasse = (interro + devoir) / 2;
      const moyGene = (moyClasse + compo) / 2;
      const subObj = APP_STATE.subjects.find(s => s.name === subName) || { coef: 2 };
      const points = moyGene * subObj.coef;

      const existing = APP_STATE.grades.find(g =>
        g.student_matricule === mat && g.subject_name === subName && g.trimester === trimester
      );
      if (existing) {
        const changed =
          Math.abs(Number(existing.interro || 0) - interro) > 0.001 ||
          Math.abs(Number(existing.devoir || 0) - devoir) > 0.001 ||
          Math.abs(Number(existing.compo || 0) - compo) > 0.001;
        if (changed) {
          modifiedValidated.push({
            matricule: mat,
            oldMoy: Number(existing.moy_gene || 0).toFixed(2),
            newMoy: moyGene.toFixed(2)
          });
        }
      }

      updates.push({
        student_matricule: mat,
        subject_name: subName,
        trimester: trimester,
        interro: interro,
        devoir: devoir,
        moy_classe: moyClasse,
        compo: compo,
        moy_gene: moyGene,
        coef: subObj.coef,
        points: points,
        appreciation: suggestAppreciation(moyGene),
        teacher_name: APP_STATE.currentUser?.name || "Enseignant"
      });
    });

    if (modifiedValidated.length > 0) {
      const ok = confirm(
        `⚠️ Confirmation requise : Vous êtes sur le point de modifier des notes déjà validées pour ${modifiedValidated.length} élève(s) en ${subjSel.value} (${trimester}).\n\nConfirmez-vous cette modification ?`
      );
      if (!ok) {
        btnSave.disabled = false;
        btnSave.textContent = "💾 Enregistrer les notes";
        return;
      }
    }

    if (updates.length === 0) {
      btnSave.disabled = false;
      btnSave.textContent = "💾 Enregistrer les notes";
      alert("Aucune note à enregistrer.");
      return;
    }

    let saveSuccess = true;
    let errorMessage = "";

    if (db && navigator.onLine) {
      // Enregistrement direct avec vérification stricte du retour Supabase
      const updatesWithYear = updates.map(u => ({ ...u, school_year: APP_STATE.academicYear }));
      let { data, error } = await db
        .from("grades")
        .upsert(updatesWithYear, { onConflict: "student_matricule,subject_name,trimester,school_year" })
        .select();

      if (error && /school_year|constraint|on conflict|column/i.test(error.message || "")) {
        ({ data, error } = await db
          .from("grades")
          .upsert(updates, { onConflict: "student_matricule,subject_name,trimester" })
          .select());
      }

      if (error) {
        console.error("❌ Erreur Supabase lors de l'enregistrement des notes :", error);
        saveSuccess = false;
        errorMessage = error.message || "Erreur de base de données";
        if (/clôturé|cloture|closed/i.test(errorMessage)) {
          alert(`⛔ Enregistrement rejeté par Supabase : cette période est officiellement clôturée.`);
          btnSave.disabled = false;
          btnSave.textContent = "💾 Enregistrer les notes";
          return;
        }
        // Mise en file d'attente pour synchronisation ultérieure si erreur réseau
        updatesWithYear.forEach(u => queueOfflineAction("UPSERT_GRADE", u));
      } else {
        console.log("✅ Notes confirmées enregistrées dans Supabase :", data);
      }
    } else {
      // Mode hors-ligne : mise en file d'attente
      updates.forEach(u => queueOfflineAction("UPSERT_GRADE", { ...u, school_year: APP_STATE.academicYear }));
    }

    // Mise à jour de l'état local dans tous les cas
    updates.forEach(u => {
      const gradeWithYear = { ...u, school_year: APP_STATE.academicYear };
      const idx = APP_STATE.grades.findIndex(
        g => g.student_matricule === u.student_matricule &&
             g.subject_name === u.subject_name &&
             g.trimester === u.trimester
      );
      if (idx >= 0) {
        APP_STATE.grades[idx] = { ...APP_STATE.grades[idx], ...gradeWithYear };
      } else {
        APP_STATE.grades.push(gradeWithYear);
      }
      const rawIdx = APP_STATE._raw.grades.findIndex(
        g => g.student_matricule === u.student_matricule &&
             g.subject_name === u.subject_name &&
             g.trimester === u.trimester &&
             (g.school_year || "2026-2027") === APP_STATE.academicYear
      );
      if (rawIdx >= 0) {
        APP_STATE._raw.grades[rawIdx] = { ...APP_STATE._raw.grades[rawIdx], ...gradeWithYear };
      } else {
        APP_STATE._raw.grades.push(gradeWithYear);
      }
    });

    // Sauvegarde dans le cache local du navigateur pour éviter toute perte au rechargement
    try {
      localStorage.setItem("riviera_cached_grades", JSON.stringify(APP_STATE.grades));
    } catch (e) {
      console.warn("Impossible de mettre à jour le cache local des notes :", e);
    }
    if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

    btnSave.disabled = false;
    btnSave.textContent = "💾 Enregistrer les notes";

    calculateTeacherStats();
    renderAdminGradesView();

    if (saveSuccess) {
      if (modifiedValidated.length > 0) {
        modifiedValidated.forEach(m => {
          logActivity("NOTE", "Modification note validée", "Note", `${m.matricule} (${subjSel.value} - ${trimester})`, `${m.oldMoy}/20`, `${m.newMoy}/20`);
        });
      } else {
        logActivity("NOTE", "Saisie de notes", "Classe/Matière", `${classSel?.value || ""} - ${subjSel?.value || ""} (${trimester})`, null, `${updates.length} élève(s)`);
      }
      pushNotification("NOTE", `${APP_STATE.currentUser?.name || "Un enseignant"} a enregistré les notes de ${subjSel?.value || ""} (${classSel?.value || ""} - ${trimester}).`, "ADMIN");
      alert("✅ Notes enregistrées et confirmées dans la base de données !");
    } else {
      alert("⚠️ Les notes ont été conservées localement, mais Supabase a signalé une erreur : " + errorMessage);
    }
  });

  btnPrintSheet?.addEventListener("click", prepareAndPrintGradeSheet);
}

function attachLiveGradeCalculation(row) {
  const inputs = row.querySelectorAll("input[type='number']");
  inputs.forEach(input => {
    input.addEventListener("input", () => {
      const interro = parseFloat(row.querySelector(".input-interro").value) || 0;
      const devoir = parseFloat(row.querySelector(".input-devoir").value) || 0;
      const compo = parseFloat(row.querySelector(".input-compo").value) || 0;
      const moy = ((interro + devoir) / 2 + compo) / 2;

      const moyDisplay = row.querySelector(".grade-calc-moy");
      const appDisplay = row.querySelector(".badge-apprec-suggest");
      if (moyDisplay) moyDisplay.textContent = moy.toFixed(2) + " / 20";
      if (appDisplay) appDisplay.textContent = suggestAppreciation(moy);
    });
  });
}

function filterTeacherGrades() {
  const tbody = document.getElementById("teacher-grades-tbody");
  if (!tbody) return;

  const currentCls = document.getElementById("teacher-select-class")?.value || (APP_STATE.classes[0] || "6e");
  const currentSub = document.getElementById("teacher-select-subject")?.value || (APP_STATE.subjects[0]?.name || "Mathématiques");
  const currentTrim = document.getElementById("teacher-select-trimester")?.value || APP_STATE.currentTrimester;
  const search = (document.getElementById("teacher-search-student")?.value || "").toLowerCase().trim();

  // VÉRIFICATION FIABLE ET INDESTRUCTIBLE DE LA CLÔTURE DU TRIMESTRE
  let isClosed = false;

  try {
    // 1. Vérification dans la liste dédiée des trimestres verrouillés
    const lockedList = JSON.parse(localStorage.getItem("riviera_locked_trimesters") || "[]");
    if (lockedList.includes(currentTrim)) {
      isClosed = true;
    }
  } catch (e) {}

  if (!isClosed) {
    try {
      // 2. Vérification dans le cache permanent des trimestres
      const cached = JSON.parse(localStorage.getItem("riviera_cached_trimesters") || "[]");
      const match = cached.find(t => t.name === currentTrim);
      if (match && match.closed) {
        isClosed = true;
      }
    } catch (e) {}
  }

  if (!isClosed) {
    // 3. Vérification dans la mémoire active
    const trimConfig = APP_STATE.trimestersConfig.find(t => t.name === currentTrim);
    if (trimConfig && trimConfig.closed) {
      isClosed = true;
    }
  }

  // Affichage ou masquage de l'alerte rouge
  const lockAlert = document.getElementById("teacher-grades-lock-alert");
  if (lockAlert) {
    lockAlert.classList.toggle("d-none", !isClosed);
  }

  // Blocage du bouton d'enregistrement
  const btnSave = document.getElementById("btn-save-teacher-grades");
  if (btnSave) {
    btnSave.disabled = isClosed;
    btnSave.style.opacity = isClosed ? "0.5" : "1";
    btnSave.style.cursor = isClosed ? "not-allowed" : "pointer";
    btnSave.title = isClosed ? "Ce trimestre est officiellement clôturé." : "Enregistrer les notes";
  }

  const students = APP_STATE.students.filter(s => {
    const matchCls = s.class === currentCls;
    const lName = (s.lastName || "").toLowerCase();
    const fName = (s.firstName || "").toLowerCase();
    const mat = (s.matricule || "").toLowerCase();
    const matchTxt = !search || lName.includes(search) || fName.includes(search) || mat.includes(search);
    return matchCls && matchTxt;
  });

  if (!students.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-center text-muted">Aucun élève trouvé pour la classe ${currentCls}.</td></tr>`;
    return;
  }

  tbody.innerHTML = students.map((s, idx) => {
    const existing = APP_STATE.grades.find(g => g.student_matricule === s.matricule && g.subject_name === currentSub && g.trimester === currentTrim);
    const intVal = existing && existing.interro !== undefined ? existing.interro : "";
    const devVal = existing && existing.devoir !== undefined ? existing.devoir : "";
    const compVal = existing && existing.compo !== undefined ? existing.compo : "";
    const moyVal = existing && existing.moy_gene !== undefined ? Number(existing.moy_gene).toFixed(2) : "--";

    // Style de verrouillage visuel et physique
    const disabledAttr = isClosed ? 'disabled="disabled"' : '';
    const lockedStyle = isClosed ? 'background-color: #f1f5f9; cursor: not-allowed; color: #64748b; border-color: #cbd5e1;' : '';

    return `
      <tr class="teacher-grade-row-input" data-student="${s.matricule}">
        <td>${idx + 1}</td>
        <td><strong>${s.matricule}</strong></td>
        <td><strong>${s.lastName}</strong></td>
        <td>${s.firstName}</td>
        <td><input type="number" step="0.25" min="0" max="20" class="input-interro input-search" style="max-width:80px; ${lockedStyle}" value="${intVal}" ${disabledAttr}></td>
        <td><input type="number" step="0.25" min="0" max="20" class="input-devoir input-search" style="max-width:80px; ${lockedStyle}" value="${devVal}" ${disabledAttr}></td>
        <td><input type="number" step="0.25" min="0" max="20" class="input-compo input-search" style="max-width:80px; ${lockedStyle}" value="${compVal}" ${disabledAttr}></td>
        <td><strong class="grade-calc-moy">${moyVal} / 20</strong></td>
        <td><span class="badge badge-secondary badge-apprec-suggest">${existing ? suggestAppreciation(existing.moy_gene) : '-'}</span></td>
      </tr>
    `;
  }).join("");

  if (!isClosed) {
    document.querySelectorAll(".teacher-grade-row-input").forEach(row => attachLiveGradeCalculation(row));
  }
}

function prepareAndPrintGradeSheet() {
  const cls = document.getElementById("teacher-select-class")?.value || "6e";
  const sub = document.getElementById("teacher-select-subject")?.value || "Discipline";
  const trim = document.getElementById("teacher-select-trimester")?.value || APP_STATE.currentTrimester;
  const teacherName = APP_STATE.currentUser?.name || "Enseignant";
  const students = APP_STATE.students.filter(s => s.class === cls);

  document.getElementById("gs-meta-class").textContent = cls;
  document.getElementById("gs-meta-subject").textContent = sub;
  document.getElementById("gs-meta-trimester").textContent = trim;
  document.getElementById("gs-meta-teacher").textContent = teacherName;
  document.getElementById("gs-meta-count").textContent = `${students.length} élèves`;

  const tbody = document.getElementById("gs-table-tbody");
  tbody.innerHTML = students.map((s, idx) => {
    const existing = APP_STATE.grades.find(g => g.student_matricule === s.matricule && g.subject_name === sub && g.trimester === trim);
    const hasGrade = existing !== undefined;
    const intVal = hasGrade ? (Number(existing.interro) || 0).toFixed(2) : "-";
    const devVal = hasGrade ? (Number(existing.devoir) || 0).toFixed(2) : "-";
    const compVal = hasGrade ? (Number(existing.compo) || 0).toFixed(2) : "-";
    const moyVal = hasGrade ? (Number(existing.moy_gene) || 0).toFixed(2) : "-";
    const appVal = hasGrade ? suggestAppreciation(Number(existing.moy_gene) || 0) : "-";

    return `
      <tr>
        <td>${idx + 1}</td>
        <td>${s.matricule}</td>
        <td><strong>${s.lastName}</strong></td>
        <td>${s.firstName}</td>
        <td>${intVal}</td>
        <td>${devVal}</td>
        <td>${compVal}</td>
        <td><strong>${moyVal}</strong></td>
        <td>${appVal}</td>
      </tr>
    `;
  }).join("");

  document.body.classList.add("printing-gradesheet");
  window.print();
  window.addEventListener("afterprint", () => document.body.classList.remove("printing-gradesheet"), { once: true });
}

// ==========================================================
// CONSULTATION GLOBALE DES NOTES
// ==========================================================
function setupAdminGradesViewFilter() {
  populateAdminClassesFilter();
  populateAdminSubjectsFilter();

  ["admin-view-class-select", "admin-view-trimester-select", "admin-view-subject-select"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", renderAdminGradesView);
  });
  document.getElementById("admin-view-student-search")?.addEventListener("input", renderAdminGradesView);
  document.getElementById("btn-print-admin-gradesheet")?.addEventListener("click", prepareAndPrintAdminGradeSheet);
}

function prepareAndPrintAdminGradeSheet() {
  const currentCls = document.getElementById("admin-view-class-select")?.value || (APP_STATE.classes[0] || "6e");
  const currentTrim = document.getElementById("admin-view-trimester-select")?.value || APP_STATE.currentTrimester;
  const currentSub = document.getElementById("admin-view-subject-select")?.value || "";
  const search = (document.getElementById("admin-view-student-search")?.value || "").toLowerCase().trim();

  const students = APP_STATE.students.filter(s => {
    const matchCls = s.class === currentCls;
    const lName = (s.lastName || "").toLowerCase();
    const fName = (s.firstName || "").toLowerCase();
    const mat = (s.matricule || "").toLowerCase();
    return matchCls && (!search || lName.includes(search) || fName.includes(search) || mat.includes(search));
  });

  const rows = [];
  students.forEach(s => {
    const studentGrades = APP_STATE.grades.filter(g =>
      g.student_matricule === s.matricule &&
      g.trimester === currentTrim &&
      (!currentSub || g.subject_name === currentSub)
    );
    studentGrades.forEach(g => {
      rows.push(`
        <tr>
          <td>${escapeHTML(s.matricule)}</td>
          <td><strong>${escapeHTML(s.lastName)}</strong></td>
          <td>${escapeHTML(s.firstName)}</td>
          <td>${escapeHTML(g.subject_name)}</td>
          <td>${(Number(g.interro) || 0).toFixed(2).replace('.', ',')}</td>
          <td>${(Number(g.devoir) || 0).toFixed(2).replace('.', ',')}</td>
          <td><strong>${(Number(g.moy_classe) || 0).toFixed(2).replace('.', ',')}</strong></td>
          <td>${(Number(g.compo) || 0).toFixed(2).replace('.', ',')}</td>
          <td><strong>${(Number(g.moy_gene) || 0).toFixed(2).replace('.', ',')}</strong></td>
          <td><strong>${(Number(g.points) || 0).toFixed(2).replace('.', ',')}</strong></td>
          <td>${escapeHTML(g.teacher_name || '-')}</td>
        </tr>
      `);
    });
  });

  if (rows.length === 0) {
    return alert("Aucune note enregistrée à télécharger/imprimer pour cette sélection.");
  }

  document.getElementById("admin-gs-meta-class").textContent = currentCls;
  document.getElementById("admin-gs-meta-subject").textContent = currentSub || "Toutes les matières";
  document.getElementById("admin-gs-meta-trimester").textContent = currentTrim;
  document.getElementById("admin-gs-meta-year").textContent = APP_STATE.academicYear || "2026-2027";
  document.getElementById("admin-gs-meta-count").textContent = String(rows.length);
  document.getElementById("admin-gs-meta-date").textContent = new Date().toLocaleDateString("fr-FR");
  document.getElementById("admin-gs-table-tbody").innerHTML = rows.join("");

  document.body.classList.add("printing-admin-gradesheet");
  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing-admin-gradesheet");
  }, { once: true });
  window.print();
}

function populateAdminClassesFilter() {
  const sel = document.getElementById("admin-view-class-select");
  if (!sel) return;
  const currentVal = sel.value;
  sel.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
  if (currentVal && APP_STATE.classes.includes(currentVal)) {
    sel.value = currentVal;
  }
}

function populateAdminSubjectsFilter() {
  const sel = document.getElementById("admin-view-subject-select");
  if (!sel) return;
  const currentVal = sel.value;
  sel.innerHTML = `<option value="">Toutes les matières</option>` +
    APP_STATE.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join("");
  if (currentVal) sel.value = currentVal;
}

function renderAdminGradesView() {
  const tbody = document.getElementById("admin-grades-view-tbody");
  if (!tbody) return;

  // S'assurer que le sélecteur de classe a bien les classes à jour
  const classSelect = document.getElementById("admin-view-class-select");
  if (classSelect && classSelect.children.length === 0) {
    populateAdminClassesFilter();
  }

  const currentCls = classSelect?.value || (APP_STATE.classes[0] || "6e");
  const currentTrim = document.getElementById("admin-view-trimester-select")?.value || APP_STATE.currentTrimester;
  const currentSub = document.getElementById("admin-view-subject-select")?.value || "";
  const search = (document.getElementById("admin-view-student-search")?.value || "").toLowerCase().trim();

  // Filtrage des élèves concernés
  const students = APP_STATE.students.filter(s => {
    const matchCls = s.class === currentCls;
    const lName = (s.lastName || "").toLowerCase();
    const fName = (s.firstName || "").toLowerCase();
    const mat = (s.matricule || "").toLowerCase();
    const matchTxt = !search || lName.includes(search) || fName.includes(search) || mat.includes(search);
    return matchCls && matchTxt;
  });

  if (students.length === 0) {
    tbody.innerHTML = `<tr><td colspan="11" class="text-center text-muted">Aucun élève trouvé dans cette classe.</td></tr>`;
    return;
  }

  const rows = [];
  students.forEach(s => {
    // Récupération des notes depuis le cache local (100% hors-ligne)
    const studentGrades = APP_STATE.grades.filter(g =>
      g.student_matricule === s.matricule &&
      g.trimester === currentTrim &&
      (!currentSub || g.subject_name === currentSub)
    );

    if (studentGrades.length === 0) {
      if (!currentSub) {
        rows.push(`
          <tr>
            <td><strong>${s.matricule}</strong></td>
            <td><strong>${s.lastName}</strong></td>
            <td>${s.firstName}</td>
            <td colspan="8" class="text-muted">Aucune note enregistrée pour ce trimestre.</td>
          </tr>
        `);
      }
    } else {
      studentGrades.forEach(g => {
        const intVal = (Number(g.interro) || 0).toFixed(2).replace('.', ',');
        const devVal = (Number(g.devoir) || 0).toFixed(2).replace('.', ',');
        const moyCls = (Number(g.moy_classe) || 0).toFixed(2).replace('.', ',');
        const compVal = (Number(g.compo) || 0).toFixed(2).replace('.', ',');
        const moyGen = (Number(g.moy_gene) || 0).toFixed(2).replace('.', ',');
        const pts = (Number(g.points) || 0).toFixed(2).replace('.', ',');

        rows.push(`
          <tr>
            <td><strong>${s.matricule}</strong></td>
            <td><strong>${s.lastName}</strong></td>
            <td>${s.firstName}</td>
            <td><strong>${g.subject_name}</strong></td>
            <td>${intVal}</td>
            <td>${devVal}</td>
            <td><strong>${moyCls}</strong></td>
            <td>${compVal}</td>
            <td><strong>${moyGen}</strong></td>
            <td><strong>${pts}</strong></td>
            <td>${g.teacher_name || '-'}</td>
          </tr>
        `);
      });
    }
  });

  tbody.innerHTML = rows.join("") || `<tr><td colspan="11" class="text-center text-muted">Aucune note trouvée pour ces critères.</td></tr>`;
}

// ==========================================================
// PROGRAMMATION ÉVALUATION & COMPTE À REBOURS 12H
// ==========================================================
function setupTeacherEvaluationPrep() {
  document.getElementById("form-teacher-prep-eval")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const dbPayload = {
      teacher_name: APP_STATE.currentUser?.name || "Professeur",
      class_name: document.getElementById("prep-eval-class").value,
      subject_name: document.getElementById("prep-eval-subject").value,
      eval_date: document.getElementById("prep-eval-date").value,
      type: document.getElementById("prep-eval-type").value,
      title: document.getElementById("prep-eval-title").value.trim(),
      instructions: document.getElementById("prep-eval-instructions").value.trim(),
  
      status: "EN_ATTENTE",
      refusal_reason: null
    };

    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";
    let savedRecord = { id: Date.now(), created_at: new Date().toISOString(), ...dbPayload };

    ensureSupabaseClient();
    if (db && navigator.onLine) {
      try {
        const { data, error } = await db.from("eval_requests").insert([dbPayload]).select();
        if (error) {
          console.error("❌ Erreur Supabase eval_requests :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            isOfflineQueued = true;
            queueOfflineAction("INSERT_EVAL", dbPayload);
          } else {
            supabaseErrorMsg = error.message || "Erreur Supabase";
          }
        } else {
          saveSuccess = true;
          if (data && data.length > 0) savedRecord = data[0];
        }
      } catch (err) {
        isOfflineQueued = true;
        queueOfflineAction("INSERT_EVAL", dbPayload);
      }
    } else {
      isOfflineQueued = true;
      queueOfflineAction("INSERT_EVAL", dbPayload);
    }

    if (!saveSuccess && !isOfflineQueued) {
      return alert("❌ Échec d'envoi vers Supabase :\n" + supabaseErrorMsg);
    }

    APP_STATE.evalRequests.unshift(savedRecord);
    try { localStorage.setItem("riviera_cached_eval_requests", JSON.stringify(APP_STATE.evalRequests)); } catch (err) {}
    renderTeacherEvalRequests();
    renderAdminPendingRequests();
    if (saveSuccess) {
      logActivity("NOTE", "Demande d'évaluation", "Évaluation", `${dbPayload.class_name} - ${dbPayload.subject_name}`, null, dbPayload.eval_date);
      pushNotification("ÉVALUATION", `${dbPayload.teacher_name} propose une évaluation en ${dbPayload.subject_name} (${dbPayload.class_name}) le ${dbPayload.eval_date}.`, "ADMIN");
    }
    alert(
      saveSuccess
        ? "✅ Évaluation soumise et confirmée dans Supabase (Validation automatique dans 12h)."
        : "ℹ️ Évaluation enregistrée localement (hors-ligne). Synchronisation dès le retour d'Internet."
    );
    e.target.reset();
  });
}

function checkAuto12hEvaluations() {
  if (!APP_STATE.currentUser) return;
  const TWELVE_HOURS = 12 * 60 * 60 * 1000;
  const now = Date.now();

  APP_STATE.evalRequests.forEach(async (req) => {
    if (req.status === "EN_ATTENTE") {
      const elapsed = now - new Date(req.created_at).getTime();
      if (elapsed >= TWELVE_HOURS) {
        req.status = "AUTO_12H";
        const calendarEval = {
          title: req.title,
          class_name: req.class_name,
          subject_name: req.subject_name,
          eval_date: req.eval_date,
          type: req.type,
          instructions: req.instructions,
          created_by: `${req.teacher_name} (Auto 12h)`
        };
        if (db && navigator.onLine) {
          await db.from("eval_requests").update({ status: "AUTO_12H" }).eq("id", req.id);
          await db.from("evaluations").insert([calendarEval]);
        }
        APP_STATE.evaluations.push(calendarEval);
        renderCalendar();
      }
    }
  });

  renderAdminPendingRequests();
  renderTeacherEvalRequests();
}

function renderTeacherEvalRequests() {
  const tbodyRequests = document.getElementById("teacher-eval-requests-tbody");
  const tbodyDashboard = document.getElementById("teacher-dashboard-evals-tbody");

  const currentTeacher = APP_STATE.currentUser?.name;
  const myRequests = APP_STATE.evalRequests.filter(r => !currentTeacher || r.teacher_name === currentTeacher);

  // Fonction utilitaire pour générer le badge de décision
  const getDecisionBadge = (status) => {
    if (status === "ACCEPTE") return `<span class="badge badge-success bold">✔ Acceptée</span>`;
    if (status === "AUTO_12H") return `<span class="badge badge-success bold">✔ Validée (Auto 12h)</span>`;
    if (status === "REFUSE") return `<span class="badge badge-danger bold">✖ Refusée</span>`;
    return `<span class="badge badge-warning bold">⏳ En attente (12h)</span>`;
  };

  const getRemarque = (r) => {
    if (r.status === "REFUSE") return `<strong class="text-danger">${r.refusal_reason || 'Non précisé'}</strong>`;
    if (r.status === "ACCEPTE" || r.status === "AUTO_12H") return `<span class="text-success">Inscrite au calendrier</span>`;
    return `<span class="text-muted">En cours d'examen</span>`;
  };

  const rowsHtml = myRequests.map(r => `
    <tr>
      <td>${new Date(r.created_at).toLocaleDateString("fr-FR")}</td>
      <td><strong>${r.class_name}</strong> <small class="text-muted">(${r.subject_name})</small></td>
      <td><strong>${r.eval_date}</strong></td>
      <td><span class="badge badge-secondary">${r.type}</span></td>
      <td>${getDecisionBadge(r.status)}</td>
      <td>${getRemarque(r)}</td>
    </tr>
  `).join("");

  // Rendu dans l'onglet "Programmer Évaluation"
  if (tbodyRequests) {
    tbodyRequests.innerHTML = rowsHtml || `<tr><td colspan="6" class="text-center text-muted">Aucune demande d'évaluation en cours.</td></tr>`;
  }

  // Rendu directement sur le Tableau de bord Enseignant
  if (tbodyDashboard) {
    tbodyDashboard.innerHTML = rowsHtml || `<tr><td colspan="6" class="text-center text-muted">Aucune évaluation soumise pour le moment.</td></tr>`;
  }
}

function setupTeacherDerogations() {
  document.getElementById("btn-open-derogation-modal")?.addEventListener("click", () => {
    document.getElementById("modal-derogation-teacher")?.classList.remove("d-none");
  });
  document.getElementById("btn-close-derogation-modal")?.addEventListener("click", () => {
    document.getElementById("modal-derogation-teacher")?.classList.add("d-none");
  });

  document.getElementById("form-teacher-new-derogation")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btnSubmit = e.target.querySelector("button[type='submit']");
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "⏳ Transmission en cours...";
    }

    const cls = document.getElementById("derog-class")?.value;
    const sub = document.getElementById("derog-subject")?.value;
    const eventDate = document.getElementById("derog-date")?.value;
    const reason = document.getElementById("derog-reason")?.value?.trim();

    if (!cls || !sub || !eventDate || !reason) {
      alert("Veuillez renseigner tous les champs de la dérogation.");
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "Transmettre à la Direction";
      }
      return;
    }

    const payload = {
      teacher_name: APP_STATE.currentUser?.name || "Professeur",
      class_name: cls,
      subject_name: sub,
      event_date: eventDate,
      reason: reason,
      status: "EN_ATTENTE",
      refusal_reason: null,
      created_at: new Date().toISOString()
    };

    let saveSuccess = true;
    let errorMessage = "";
    let insertedRecord = { id: Date.now(), ...payload };

    if (db && navigator.onLine) {
      try {
        const { data, error } = await db.from("derogations").insert([payload]).select();
        if (error) {
          saveSuccess = false;
          errorMessage = error.message;
          queueOfflineAction("INSERT_DEROG", payload);
        } else if (data && data.length > 0) {
          insertedRecord = data[0];
        }
      } catch (err) {
        saveSuccess = false;
        errorMessage = err.message;
        queueOfflineAction("INSERT_DEROG", payload);
      }
    } else {
      queueOfflineAction("INSERT_DEROG", payload);
    }

    APP_STATE.derogations.unshift(insertedRecord);
    try { localStorage.setItem("riviera_cached_derogations", JSON.stringify(APP_STATE.derogations)); } catch (e) {}

    renderTeacherDerogations();
    renderAdminPendingRequests();
    if (saveSuccess) {
      logActivity("NOTE", "Demande de dérogation", "Dérogation", `${payload.class_name} - ${payload.subject_name}`, null, payload.event_date);
      pushNotification("DÉROGATION", `${payload.teacher_name} demande une dérogation (${payload.class_name} - ${payload.subject_name}, ${payload.event_date}).`, "ADMIN");
    }

    document.getElementById("modal-derogation-teacher")?.classList.add("d-none");
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "Transmettre à la Direction";
    }

    if (saveSuccess) {
      alert("✅ Demande de dérogation enregistrée et transmise à la Direction !");
      e.target.reset();
    } else {
      alert("⚠️ Dérogation conservée localement (mode hors-ligne actif).");
    }
  });
}

function renderTeacherDerogations() {
  const tbody = document.getElementById("teacher-derogations-tbody");
  if (!tbody) return;
  const myDerogs = APP_STATE.derogations.filter(d => !APP_STATE.currentUser?.name || d.teacher_name === APP_STATE.currentUser?.name);

  tbody.innerHTML = myDerogs.map(d => {
    let badge = `<span class="badge badge-warning">En attente</span>`;
    if (d.status === "ACCEPTE") badge = `<span class="badge badge-success">Acceptée</span>`;
    else if (d.status === "REFUSE") badge = `<span class="badge badge-danger">Refusée</span>`;

    return `
      <tr>
        <td>${new Date(d.created_at).toLocaleDateString("fr-FR")}</td>
        <td>${d.class_name} (${d.subject_name})</td>
        <td><strong>${d.event_date}</strong></td>
        <td>${d.reason}</td>
        <td>${badge}</td>
        <td>${d.refusal_reason || '-'}</td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="6" class="text-center text-muted">Aucune demande de dérogation.</td></tr>`;
}

function renderAdminPendingRequests() {
  const tbodyEvals = document.getElementById("admin-pending-evals-tbody");
  const tbodyDerogs = document.getElementById("admin-pending-derogs-tbody");

  if (tbodyEvals) {
    tbodyEvals.innerHTML = APP_STATE.evalRequests.map(r => {
      const elapsed = Date.now() - new Date(r.created_at).getTime();
      const remainingMs = Math.max(0, (12 * 3600 * 1000) - elapsed);
      const remainingHours = Math.floor(remainingMs / (3600 * 1000));
      const remainingMin = Math.floor((remainingMs % (3600 * 1000)) / (60 * 1000));

      return `
        <tr>
          <td>${new Date(r.created_at).toLocaleDateString("fr-FR")}</td>
          <td><strong>${r.teacher_name}</strong></td>
          <td>${r.class_name}</td>
          <td>${r.subject_name}</td>
          <td><strong>${r.eval_date}</strong> (${r.type})</td>
          <td>${r.status === 'EN_ATTENTE' ? `⏳ ${remainingHours}h ${remainingMin}m` : '-'}</td>
          <td><span class="badge ${r.status === 'ACCEPTE' || r.status === 'AUTO_12H' ? 'badge-success' : r.status === 'REFUSE' ? 'badge-danger' : 'badge-warning'}">${r.status}</span></td>
          <td class="text-center">
            ${r.status === 'EN_ATTENTE' ? `
              <button class="btn btn-sm btn-primary" onclick="adminDecideRequest(${r.id}, 'EVAL', true)">✔ Valider</button>
              <button class="btn btn-sm btn-outline-danger" onclick="openRefusalModal(${r.id}, 'EVAL')">✖ Refuser</button>
            ` : '-'}
          </td>
        </tr>
      `;
    }).join("") || `<tr><td colspan="8" class="text-center text-muted">Aucune évaluation en attente.</td></tr>`;
  }

  if (tbodyDerogs) {
    tbodyDerogs.innerHTML = APP_STATE.derogations.map(d => `
      <tr>
        <td>${new Date(d.created_at).toLocaleDateString("fr-FR")}</td>
        <td><strong>${d.teacher_name}</strong></td>
        <td>${d.class_name} (${d.subject_name})</td>
        <td><strong>${d.event_date}</strong></td>
        <td>${d.reason}</td>
        <td><span class="badge ${d.status === 'ACCEPTE' ? 'badge-success' : d.status === 'REFUSE' ? 'badge-danger' : 'badge-warning'}">${d.status}</span></td>
        <td class="text-center">
          ${d.status === 'EN_ATTENTE' ? `
            <button class="btn btn-sm btn-primary" onclick="adminDecideRequest(${d.id}, 'DEROG', true)">✔ Accepter</button>
            <button class="btn btn-sm btn-outline-danger" onclick="openRefusalModal(${d.id}, 'DEROG')">✖ Refuser</button>
          ` : '-'}
        </td>
      </tr>
    `).join("") || `<tr><td colspan="7" class="text-center text-muted">Aucune dérogation en attente.</td></tr>`;
  }

  // Mise à jour automatique des deux cartes du Tableau de bord Admin
  renderDashboardPendingDerogations();
  renderDashboardPendingEvals();
}

// Fonction dédiée à l'affichage rapide des dérogations sur le Tableau de bord Admin
function renderDashboardPendingDerogations() {
  const tbody = document.getElementById("dashboard-pending-derogations-tbody");
  if (!tbody) return;

  const pending = APP_STATE.derogations.filter(d => d.status === "EN_ATTENTE");

  if (pending.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Aucune dérogation en attente d'approbation.</td></tr>`;
    return;
  }

  tbody.innerHTML = pending.map(d => `
    <tr>
      <td>${new Date(d.created_at).toLocaleDateString("fr-FR")}</td>
      <td><strong>${d.teacher_name}</strong></td>
      <td><span class="badge badge-primary">${d.class_name}</span> <small>${d.subject_name}</small></td>
      <td><strong>${d.event_date}</strong></td>
      <td>${d.reason}</td>
      <td class="text-center">
        <button class="btn btn-sm btn-primary" onclick="adminDecideRequest(${d.id}, 'DEROG', true)" title="Accepter directement">✔ Accepter</button>
        <button class="btn btn-sm btn-outline-danger" onclick="openRefusalModal(${d.id}, 'DEROG')" title="Refuser avec motif">✖ Refuser</button>
      </td>
    </tr>
  `).join("");
}

// Fonction dédiée à l'affichage rapide des demandes d'évaluation sur le Tableau de bord Admin
function renderDashboardPendingEvals() {
  const tbody = document.getElementById("dashboard-pending-evals-tbody");
  if (!tbody) return;

  const pending = APP_STATE.evalRequests.filter(r => r.status === "EN_ATTENTE");

  if (pending.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Aucune demande d'évaluation en attente.</td></tr>`;
    return;
  }

  tbody.innerHTML = pending.map(r => {
    const elapsed = Date.now() - new Date(r.created_at).getTime();
    const remainingMs = Math.max(0, (12 * 3600 * 1000) - elapsed);
    const remainingHours = Math.floor(remainingMs / (3600 * 1000));
    const remainingMin = Math.floor((remainingMs % (3600 * 1000)) / (60 * 1000));

    return `
      <tr>
        <td>${new Date(r.created_at).toLocaleDateString("fr-FR")}</td>
        <td><strong>${r.teacher_name}</strong></td>
        <td><span class="badge badge-primary">${r.class_name}</span> <small>${r.subject_name}</small></td>
        <td><strong>${r.eval_date}</strong> (${r.type})</td>
        <td><span class="badge badge-warning">⏳ ${remainingHours}h ${remainingMin}m</span></td>
        <td class="text-center">
          <button class="btn btn-sm btn-primary" onclick="adminDecideRequest(${r.id}, 'EVAL', true)" title="Valider directement">✔ Valider</button>
          <button class="btn btn-sm btn-outline-danger" onclick="openRefusalModal(${r.id}, 'EVAL')" title="Refuser avec motif">✖ Refuser</button>
        </td>
      </tr>
    `;
  }).join("");
}

window.adminDecideRequest = async function(id, type, accept) {
  const targetId = isNaN(id) ? id : Number(id);

  if (accept) {
    ensureSupabaseClient();
    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    if (type === "EVAL") {
      const req = APP_STATE.evalRequests.find(x => String(x.id) === String(id));
      if (!req) return;

      const calPayload = {
        title: req.title,
        class_name: req.class_name,
        subject_name: req.subject_name,
        eval_date: req.eval_date,
        type: req.type,
        instructions: req.instructions || "",
        created_by: req.teacher_name
      };
      const savedCal = { id: Date.now(), ...calPayload };

      if (db && navigator.onLine) {
        try {
          const { data: upData, error: upErr } = await db
            .from("eval_requests")
            .update({ status: "ACCEPTE" })
            .eq("id", targetId)
            .select();

          if (upErr) {
            console.error("❌ Erreur validation eval_requests Supabase :", upErr);
            if (/fetch|network|offline|timeout/i.test(upErr.message || "")) {
              isOfflineQueued = true;
              queueOfflineAction("UPDATE_EVAL_REQ", { id: targetId, status: "ACCEPTE" });
              queueOfflineAction("INSERT_CALENDAR_EVAL", calPayload);
            } else {
              supabaseErrorMsg = upErr.message;
            }
          } else if (!upData || upData.length === 0) {
            supabaseErrorMsg = `Demande d'évaluation introuvable dans Supabase (id=${targetId}).`;
          } else {
            const { data: calData, error: calErr } = await db.from("evaluations").insert([calPayload]).select();
            if (calErr) {
              console.error("❌ Erreur insertion calendrier Supabase :", calErr);
              supabaseErrorMsg = calErr.message;
            } else {
              saveSuccess = true;
              if (calData && calData.length > 0) savedCal.id = calData[0].id;
            }
          }
        } catch (e) {
          isOfflineQueued = true;
          queueOfflineAction("UPDATE_EVAL_REQ", { id: targetId, status: "ACCEPTE" });
          queueOfflineAction("INSERT_CALENDAR_EVAL", calPayload);
        }
      } else {
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_EVAL_REQ", { id: targetId, status: "ACCEPTE" });
        queueOfflineAction("INSERT_CALENDAR_EVAL", calPayload);
      }

      if (!saveSuccess && !isOfflineQueued) {
        return alert("❌ Échec de validation dans Supabase :\n" + supabaseErrorMsg);
      }

      req.status = "ACCEPTE";
      APP_STATE.evaluations.push(savedCal);
      try {
        localStorage.setItem("riviera_cached_eval_requests", JSON.stringify(APP_STATE.evalRequests));
        localStorage.setItem("riviera_cached_evaluations", JSON.stringify(APP_STATE.evaluations));
      } catch (e) {}

      renderCalendar();
    } else {
      // DÉROGATION ACCEPTÉE
      const d = APP_STATE.derogations.find(x => String(x.id) === String(id));
      if (!d) return;

      if (db && navigator.onLine) {
        try {
          const { data: derData, error: derErr } = await db
            .from("derogations")
            .update({ status: "ACCEPTE" })
            .eq("id", targetId)
            .select();

          if (derErr) {
            console.error("❌ Erreur validation dérogation Supabase :", derErr);
            if (/fetch|network|offline|timeout/i.test(derErr.message || "")) {
              isOfflineQueued = true;
              queueOfflineAction("UPDATE_DEROG", { id: targetId, status: "ACCEPTE" });
            } else {
              supabaseErrorMsg = derErr.message;
            }
          } else if (!derData || derData.length === 0) {
            supabaseErrorMsg = `Dérogation introuvable dans Supabase (id=${targetId}).`;
          } else {
            saveSuccess = true;
          }
        } catch (e) {
          isOfflineQueued = true;
          queueOfflineAction("UPDATE_DEROG", { id: targetId, status: "ACCEPTE" });
        }
      } else {
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_DEROG", { id: targetId, status: "ACCEPTE" });
      }

      if (!saveSuccess && !isOfflineQueued) {
        return alert("❌ Échec de validation dans Supabase :\n" + supabaseErrorMsg);
      }

      d.status = "ACCEPTE";
      try {
        localStorage.setItem("riviera_cached_derogations", JSON.stringify(APP_STATE.derogations));
      } catch (e) {}
    }

    // RETRAIT DÉFINITIF DU TABLEAU DE BORD ADMIN
    renderAdminPendingRequests();
    renderDashboardPendingDerogations();
    renderDashboardPendingEvals();
    renderTeacherEvalRequests();
    renderTeacherDerogations();

    // Signal temps réel immédiat vers l'Espace Enseignant
    try {
      const channel = new BroadcastChannel("riviera_school_sync");
      channel.postMessage({ type: "REQUEST_DECIDED", id: targetId, reqType: type, status: "ACCEPTE" });
    } catch (e) {}
  }
};

window.openRefusalModal = function(id, type) {
  document.getElementById("refusal-target-id").value = id;
  document.getElementById("refusal-target-type").value = type;
  document.getElementById("refusal-reason-text").value = "";
  document.getElementById("modal-refusal-reason")?.classList.remove("d-none");
};

document.getElementById("btn-close-refusal-modal")?.addEventListener("click", () => {
  document.getElementById("modal-refusal-reason")?.classList.add("d-none");
});

document.getElementById("btn-confirm-refusal")?.addEventListener("click", async () => {
  const rawId = document.getElementById("refusal-target-id")?.value;
  const targetId = isNaN(rawId) ? rawId : Number(rawId);
  const type = document.getElementById("refusal-target-type")?.value;
  const reason = document.getElementById("refusal-reason-text")?.value?.trim();

  if (!reason) return alert("Le motif de refus est obligatoire.");

  ensureSupabaseClient();
  let saveSuccess = false;
  let isOfflineQueued = false;
  let supabaseErrorMsg = "";

  if (type === "EVAL") {
    const req = APP_STATE.evalRequests.find(x => String(x.id) === String(rawId));
    if (!req) return;

    if (db && navigator.onLine) {
      try {
        const { data, error } = await db
          .from("eval_requests")
          .update({ status: "REFUSE", refusal_reason: reason })
          .eq("id", targetId)
          .select();

        if (error) {
          console.error("❌ Erreur refus eval_requests Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            isOfflineQueued = true;
            queueOfflineAction("UPDATE_EVAL_REQ", { id: targetId, status: "REFUSE", refusal_reason: reason });
          } else {
            supabaseErrorMsg = error.message;
          }
        } else if (!data || data.length === 0) {
          supabaseErrorMsg = `Demande d'évaluation introuvable dans Supabase (id=${targetId}).`;
        } else {
          saveSuccess = true;
        }
      } catch (e) {
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_EVAL_REQ", { id: targetId, status: "REFUSE", refusal_reason: reason });
      }
    } else {
      isOfflineQueued = true;
      queueOfflineAction("UPDATE_EVAL_REQ", { id: targetId, status: "REFUSE", refusal_reason: reason });
    }

    if (!saveSuccess && !isOfflineQueued) {
      return alert("❌ Échec du refus dans Supabase :\n" + supabaseErrorMsg);
    }

    req.status = "REFUSE";
    req.refusal_reason = reason;
    try {
      localStorage.setItem("riviera_cached_eval_requests", JSON.stringify(APP_STATE.evalRequests));
    } catch (e) {}
  } else {
    // DÉROGATION REFUSÉE
    const d = APP_STATE.derogations.find(x => String(x.id) === String(rawId));
    if (!d) return;

    if (db && navigator.onLine) {
      try {
        const { data, error } = await db
          .from("derogations")
          .update({ status: "REFUSE", refusal_reason: reason })
          .eq("id", targetId)
          .select();

        if (error) {
          console.error("❌ Erreur refus dérogation Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            isOfflineQueued = true;
            queueOfflineAction("UPDATE_DEROG", { id: targetId, status: "REFUSE", refusal_reason: reason });
          } else {
            supabaseErrorMsg = error.message;
          }
        } else if (!data || data.length === 0) {
          supabaseErrorMsg = `Dérogation introuvable dans Supabase (id=${targetId}).`;
        } else {
          saveSuccess = true;
        }
      } catch (e) {
        isOfflineQueued = true;
        queueOfflineAction("UPDATE_DEROG", { id: targetId, status: "REFUSE", refusal_reason: reason });
      }
    } else {
      isOfflineQueued = true;
      queueOfflineAction("UPDATE_DEROG", { id: targetId, status: "REFUSE", refusal_reason: reason });
    }

    if (!saveSuccess && !isOfflineQueued) {
      return alert("❌ Échec du refus dans Supabase :\n" + supabaseErrorMsg);
    }

    d.status = "REFUSE";
    d.refusal_reason = reason;
    try {
      localStorage.setItem("riviera_cached_derogations", JSON.stringify(APP_STATE.derogations));
    } catch (e) {}
  }

  document.getElementById("modal-refusal-reason")?.classList.add("d-none");

  // RETRAIT DÉFINITIF DU TABLEAU DE BORD ADMIN
  renderAdminPendingRequests();
  renderDashboardPendingDerogations();
  renderDashboardPendingEvals();
  renderTeacherEvalRequests();
  renderTeacherDerogations();

  // Signal temps réel immédiat vers l'Espace Enseignant
  try {
    const channel = new BroadcastChannel("riviera_school_sync");
    channel.postMessage({ type: "REQUEST_DECIDED", id: targetId, reqType: type, status: "REFUSE", reason });
  } catch (e) {}
});

// ==========================================================
// TRIMESTRES & PARAMÈTRES
// ==========================================================
function setupTrimesterSettings() {
  const form = document.getElementById("form-admin-trimesters-dates");

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const updatedConfigs = [
      {
        ...APP_STATE.trimestersConfig[0],
        start: document.getElementById("trim-t1-start").value,
        end: document.getElementById("trim-t1-end").value
      },
      {
        ...APP_STATE.trimestersConfig[1],
        start: document.getElementById("trim-t2-start").value,
        end: document.getElementById("trim-t2-end").value
      },
      {
        ...APP_STATE.trimestersConfig[2],
        start: document.getElementById("trim-t3-start").value,
        end: document.getElementById("trim-t3-end").value
      }
    ];

    let allSynced = true;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    ensureSupabaseClient();
    if (db && navigator.onLine) {
      for (const tc of updatedConfigs) {
        try {
          const { error } = await db.from("trimesters_config").upsert(tc);
          if (error) {
            allSynced = false;
            console.error("❌ Erreur Supabase trimesters_config :", error);
            if (/fetch|network|offline|timeout/i.test(error.message || "")) {
              isOfflineQueued = true;
              queueOfflineAction("UPSERT_TRIMESTER", tc);
            } else {
              supabaseErrorMsg = error.message;
            }
          }
        } catch (err) {
          allSynced = false;
          isOfflineQueued = true;
          queueOfflineAction("UPSERT_TRIMESTER", tc);
        }
      }
    } else {
      allSynced = false;
      isOfflineQueued = true;
      updatedConfigs.forEach(tc => queueOfflineAction("UPSERT_TRIMESTER", tc));
    }

    if (!allSynced && !isOfflineQueued && supabaseErrorMsg) {
      return alert("❌ Échec d'enregistrement dans Supabase :\n" + supabaseErrorMsg);
    }

    APP_STATE.trimestersConfig = updatedConfigs;
    try {
      localStorage.setItem("riviera_cached_trimesters", JSON.stringify(APP_STATE.trimestersConfig));
    } catch (err) {}

    detectActiveTrimester();
    alert(
      allSynced
        ? "✅ Dates des trimestres enregistrées et confirmées dans Supabase !"
        : "ℹ️ Dates enregistrées localement (hors-ligne). Synchronisation dès le retour d'Internet."
    );
  });

  // Initialisation et affichage immédiat de l'état des 3 trimestres
  detectActiveTrimester();
}

// FONCTION DE CLÔTURE / DÉVERROUILLAGE EN 1 CLIC (DIRECTION)
window.toggleTrimesterLock = async function(trimId) {
  const trim = APP_STATE.trimestersConfig.find(t => t.id === trimId);
  if (!trim) return;

  // Inversion de l'état (verrouillé <-> déverrouillé)
  trim.closed = !trim.closed;

  // Sauvegarde permanente dans les deux clés de stockage
  const lockedList = APP_STATE.trimestersConfig.filter(t => t.closed).map(t => t.name);

  try {
    localStorage.setItem("riviera_cached_trimesters", JSON.stringify(APP_STATE.trimestersConfig));
    localStorage.setItem("riviera_locked_trimesters", JSON.stringify(lockedList));
  } catch (e) {}

  // ÉMISSION INSTANTANÉE DU SIGNAL VERS TOUTES LES FENÊTRES PROFESSEURS SANS ACTUALISATION
  try {
    const channel = new BroadcastChannel("riviera_school_sync");
    channel.postMessage({
      type: "TRIMESTER_LOCK_CHANGED",
      trimId: trimId,
      trimesterName: trim.name,
      closed: trim.closed
    });
  } catch (e) {}

  // Synchronisation avec Supabase si connecté
  let synced = false;
  let isOfflineQueued = false;
  let supabaseErrorMsg = "";

  ensureSupabaseClient();
  if (db && navigator.onLine) {
    try {
      const { error } = await db.from("trimesters_config").upsert(trim);
      if (error) {
        console.error("❌ Erreur Supabase clôture trimestre :", error);
        if (/fetch|network|offline|timeout/i.test(error.message || "")) {
          isOfflineQueued = true;
          queueOfflineAction("UPSERT_TRIMESTER", trim);
        } else {
          supabaseErrorMsg = error.message || "Erreur Supabase";
        }
      } else {
        synced = true;
      }
    } catch (e) {
      isOfflineQueued = true;
      queueOfflineAction("UPSERT_TRIMESTER", trim);
    }
  } else {
    isOfflineQueued = true;
    queueOfflineAction("UPSERT_TRIMESTER", trim);
  }

  if (!synced && !isOfflineQueued) {
    // Annulation du basculement local si Supabase rejette l'opération
    trim.closed = !trim.closed;
    const revertedList = APP_STATE.trimestersConfig.filter(t => t.closed).map(t => t.name);
    try {
      localStorage.setItem("riviera_cached_trimesters", JSON.stringify(APP_STATE.trimestersConfig));
      localStorage.setItem("riviera_locked_trimesters", JSON.stringify(revertedList));
    } catch (e) {}
    return alert("❌ Échec de mise à jour du trimestre dans Supabase :\n" + supabaseErrorMsg);
  }

  // Actualisation immédiate sur la fenêtre en cours
  detectActiveTrimester();
  filterTeacherGrades();

  const statusMsg = trim.closed ? "🔒 Clôturé (Verrouillé)" : "🔓 Ouvert pour la saisie des notes";
  alert(
    synced
      ? `✅ Le ${trim.name} est désormais : ${statusMsg} (confirmé dans Supabase) !`
      : `ℹ️ Le ${trim.name} est désormais : ${statusMsg} (enregistré hors-ligne).`
  );
};

function detectActiveTrimester() {
  const todayStr = new Date().toISOString().slice(0, 10);
  let activeFound = false;

  APP_STATE.trimestersConfig.forEach(t => {
    const badgeEl = document.getElementById(`badge-trim-t${t.id}-status`);
    const btnEl = document.getElementById(`btn-toggle-trim-${t.id}`);
    const startInput = document.getElementById(`trim-t${t.id}-start`);
    const endInput = document.getElementById(`trim-t${t.id}-end`);

    // Pré-remplissage des dates configurées
    if (startInput && t.start) startInput.value = t.start;
    if (endInput && t.end) endInput.value = t.end;

    const isClosed = Boolean(t.closed);

    if (isClosed) {
      if (badgeEl) {
        badgeEl.textContent = "🔒 Clôturé (Verrouillé)";
        badgeEl.className = "badge badge-danger";
      }
      if (btnEl) {
        btnEl.textContent = `🔓 Ré-ouvrir le ${t.id === 1 ? '1er' : t.id + 'ème'} Trimestre`;
        btnEl.className = "btn btn-sm btn-outline-success";
      }
    } else {
      // Trimestre ouvert
      if (todayStr >= t.start && todayStr <= t.end) {
        APP_STATE.currentTrimester = t.name;
        activeFound = true;
        if (badgeEl) {
          badgeEl.textContent = "Actif (Ouvert)";
          badgeEl.className = "badge badge-success";
        }
      } else {
        if (badgeEl) {
          badgeEl.textContent = "Ouvert (À venir)";
          badgeEl.className = "badge badge-secondary";
        }
      }

      if (btnEl) {
        btnEl.textContent = `🔒 Clôturer le ${t.id === 1 ? '1er' : t.id + 'ème'} Trimestre`;
        btnEl.className = "btn btn-sm btn-outline-danger";
      }
    }
  });

  if (!activeFound) {
    const firstOpen = APP_STATE.trimestersConfig.find(t => !t.closed);
    if (firstOpen) APP_STATE.currentTrimester = firstOpen.name;
  }

  const topBadge = document.getElementById("topbar-current-trimester");
  if (topBadge) topBadge.textContent = APP_STATE.currentTrimester;
  const kpiEl = document.getElementById("kpi-active-trimester");
  if (kpiEl) kpiEl.textContent = APP_STATE.currentTrimester.slice(0, 3);
}

// ==========================================================
// AFFICHER / MASQUER LES CODES D'ACCÈS (ICÔNE ŒIL)
// ==========================================================
function setupPasswordVisibilityToggles() {
  document.querySelectorAll(".btn-toggle-password").forEach(btn => {
    btn.addEventListener("click", () => {
      const wrapper = btn.closest(".password-input-wrapper");
      const input = wrapper?.querySelector("input");
      if (!input) return;

      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.textContent = isHidden ? "🙈" : "👁️";
      btn.setAttribute("aria-label", isHidden ? "Masquer le code d'accès" : "Afficher le code d'accès");
      btn.title = isHidden ? "Masquer le code" : "Afficher le code";
    });
  });
}

function resetPasswordInputsVisibility() {
  document.querySelectorAll(".password-input-wrapper").forEach(wrapper => {
    const input = wrapper.querySelector("input");
    const btn = wrapper.querySelector(".btn-toggle-password");
    if (input) input.type = "password";
    if (btn) {
      btn.textContent = "👁️";
      btn.setAttribute("aria-label", "Afficher le code d'accès");
      btn.title = "Afficher / Masquer le code";
    }
  });
}

// ==========================================================
// GESTION DES MOTS DE PASSE
// ==========================================================
async function updateCurrentAuthPassword(oldCode, newCode) {
  if (!APP_STATE.currentUser || !db || !navigator.onLine) {
    return { error: new Error("La modification du code nécessite une session en ligne.") };
  }
  const email = APP_STATE.currentUser.role === "admin"
    ? "direction@riviera2.example"
    : `teacher-${Number(APP_STATE.currentUser.id)}@riviera2.example`;
  const { error: verifyError } = await db.auth.signInWithPassword({ email, password: oldCode || "" });
  if (verifyError) return { error: new Error("Ancien code d'accès incorrect.") };
  return await db.auth.updateUser({ password: newCode });
}

function setupPasswordModals() {
  // 1. MODALE DU BOUTON CLÉ 🔑 DANS LA BARRE DU HAUT (POUR ADMIN ET PROFESSEUR)
  document.getElementById("btn-open-pwd-modal-top")?.addEventListener("click", () => {
    document.getElementById("modal-top-change-pwd")?.classList.remove("d-none");
  });
  document.getElementById("btn-close-top-pwd")?.addEventListener("click", () => {
    document.getElementById("modal-top-change-pwd")?.classList.add("d-none");
  });

  document.getElementById("form-top-change-pwd")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const oldCode = document.getElementById("top-old-code")?.value;
    const newCode = document.getElementById("top-new-code")?.value;
    const confirmCode = document.getElementById("top-confirm-code")?.value;

    if (!newCode || newCode.length < 6) {
      return alert("Le nouveau code d'accès doit contenir au moins 6 caractères.");
    }
    if (newCode !== confirmCode) {
      return alert("La confirmation ne correspond pas au nouveau code d'accès.");
    }

    ensureSupabaseClient();
    try {
      const { error } = await updateCurrentAuthPassword(oldCode, newCode);
      if (error) return alert("Mise à jour du code impossible : " + error.message);
      document.getElementById("modal-top-change-pwd")?.classList.add("d-none");
      e.target.reset();
      resetPasswordInputsVisibility();
      alert("✅ Votre code a été mis à jour.");
    } catch (err) {
      return alert("Erreur réseau lors de la mise à jour : " + err.message);
    }
  });

  // 2. FORMULAIRE DANS L'ESPACE ENSEIGNANT ("🔑 Mon Code d'accès")
  document.getElementById("form-change-access-code")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const oldCode = document.getElementById("input-old-access-code")?.value;
    const newCode = document.getElementById("input-new-access-code")?.value;
    const confirmCode = document.getElementById("input-confirm-access-code")?.value;
    const msg = document.getElementById("msg-code-change");
    const err = document.getElementById("err-code-change");

    if (err) err.classList.add("d-none");
    if (msg) msg.classList.add("d-none");

    if (!newCode || newCode.length < 6) {
      if (err) {
        err.textContent = "Le nouveau code doit contenir au moins 6 caractères.";
        err.classList.remove("d-none");
      }
      return;
    }

    if (newCode !== confirmCode) {
      if (err) {
        err.textContent = "La confirmation ne correspond pas au nouveau code.";
        err.classList.remove("d-none");
      }
      return;
    }

    ensureSupabaseClient();
    if (!db || !navigator.onLine) {
      if (err) {
        err.textContent = "La modification du mot de passe requiert une connexion Internet active.";
        err.classList.remove("d-none");
      }
      return;
    }

    try {
      const { error } = await updateCurrentAuthPassword(oldCode, newCode);

      if (error) {
        if (err) {
          err.textContent = error.message || "Mise à jour du code impossible.";
          err.classList.remove("d-none");
        }
        return;
      }

      if (msg) {
        msg.textContent = "✅ Votre code d'accès a été modifié.";
        msg.classList.remove("d-none");
        setTimeout(() => msg?.classList.add("d-none"), 4000);
      }

      e.target.reset();
      resetPasswordInputsVisibility();
    } catch (fetchErr) {
      if (err) {
        err.textContent = "❌ Erreur réseau : " + fetchErr.message;
        err.classList.remove("d-none");
      }
    }
  });
}

// ==========================================================
// SAUVEGARDE & RESTAURATION COMPLÈTES (SYNCHRONISÉES SUPABASE)
// ==========================================================
const BACKUPS_HISTORY_KEY = "riviera_backups_history_v2";
const PRE_RESTORE_BACKUP_KEY = "riviera_pre_restore_snapshot_v2";
const AUTO_BACKUP_ENABLED_KEY = "riviera_auto_backup_enabled";
const LAST_AUTO_BACKUP_KEY = "riviera_last_auto_backup_ts";
const AUTO_BACKUP_INTERVAL_MS = 6 * 60 * 60 * 1000;

function computePayloadHash(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function formatBytesSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

async function buildFullBackupObject(type = "Manuelle", customName = null) {
  let tuitionFees = [];
  let tuitionAccounts = [];
  let tuitionPayments = [];
  if (db && navigator.onLine && APP_STATE.currentUser?.role === "admin") {
    try {
      const [fRes, aRes, pRes] = await Promise.all([
        tuitionFetchAll("school_year_fees"),
        tuitionFetchAll("student_fee_accounts"),
        tuitionFetchAll("tuition_payments")
      ]);
      tuitionFees = fRes || [];
      tuitionAccounts = aRes || [];
      tuitionPayments = pRes || [];
    } catch (e) {
      console.warn("Données financières non incluses (tables absentes ou hors-ligne) :", e);
    }
  }

  const data = {
    schoolYears: getStoredSchoolYears(),
    classes: APP_STATE.classes,
    subjects: APP_STATE.subjects,
    teachers: APP_STATE.teachers,
    students: APP_STATE.students,
    grades: APP_STATE.grades,
    attendance: APP_STATE.attendance,
    evaluations: APP_STATE.evaluations,
    evalRequests: APP_STATE.evalRequests,
    derogations: APP_STATE.derogations,
    timetables: APP_STATE.timetables,
    announcements: APP_STATE.announcements,
    trimesters: APP_STATE.trimestersConfig,
    activityLogs: getStoredActivityLogs().slice(0, 300),
    tuition: {
      fees: tuitionFees,
      accounts: tuitionAccounts,
      payments: tuitionPayments
    }
  };
  const dataJson = JSON.stringify(data);
  const nowIso = new Date().toISOString();
  return {
    id: `bkp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: customName || `Sauvegarde_${type}_${nowIso.slice(0, 16).replace("T", "_")}`,
    type,
    institution: "Complexe Scolaire RIVIERA II",
    backup_timestamp: nowIso,
    academic_year: APP_STATE.academicYear,
    integrity_hash: computePayloadHash(dataJson),
    summary: `${data.students.length} élèves, ${data.grades.length} notes, ${data.teachers.length} profs, ${tuitionPayments.length} paiements`,
    data
  };
}

function getBackupHistoryList() {
  try {
    return JSON.parse(localStorage.getItem(BACKUPS_HISTORY_KEY) || "[]");
  } catch (e) {
    return [];
  }
}

function saveBackupToHistory(backupObj) {
  const history = getBackupHistoryList();
  const serialized = JSON.stringify(backupObj);
  const entry = {
    id: backupObj.id,
    name: backupObj.name,
    type: backupObj.type,
    backup_timestamp: backupObj.backup_timestamp,
    size_bytes: serialized.length,
    summary: backupObj.summary,
    integrity_hash: backupObj.integrity_hash,
    payload: backupObj
  };
  history.unshift(entry);
  const trimmed = history.slice(0, 12);
  try {
    localStorage.setItem(BACKUPS_HISTORY_KEY, JSON.stringify(trimmed));
  } catch (e) {
    // Si quota plein, ne garder que les 4 dernières sauvegardes
    try { localStorage.setItem(BACKUPS_HISTORY_KEY, JSON.stringify(trimmed.slice(0, 4))); } catch (err) {}
  }
  renderBackupHistory();
  return entry;
}

function validateBackupIntegrity(parsed) {
  if (!parsed || typeof parsed !== "object" || !parsed.data || typeof parsed.data !== "object") {
    throw new Error("Structure de sauvegarde invalide (champ data manquant).");
  }
  if (!Array.isArray(parsed.data.students)) {
    throw new Error("Données élèves manquantes ou corrompues dans la sauvegarde.");
  }
  if (parsed.integrity_hash) {
    const actualHash = computePayloadHash(JSON.stringify(parsed.data));
    if (actualHash !== parsed.integrity_hash) {
      throw new Error("Échec de vérification d'intégrité : le fichier de sauvegarde a été altéré ou tronqué.");
    }
  }
  return true;
}

async function syncRestoredDataToSupabase(data) {
  ensureSupabaseClient();
  if (!db || !navigator.onLine) {
    throw new Error("Connexion Internet et session Supabase requises pour synchroniser la restauration.");
  }
  const results = [];
  const runUpsert = async (label, table, rows, conflictCol = null) => {
    if (!Array.isArray(rows) || rows.length === 0) return;
    const opts = conflictCol ? { onConflict: conflictCol } : undefined;
    const { error } = await db.from(table).upsert(rows, opts);
    if (error) results.push(`${label} (${error.message})`);
  };

  await runUpsert("classes", "classes", (data.classes || []).map(name => ({ name })), "name");
  await runUpsert("subjects", "subjects", (data.subjects || []).map(s => ({ name: s.name, default_coef: s.coef || 1 })), "name");
  await runUpsert("trimesters", "trimesters_config", (data.trimesters || []).map(t => ({
    id: t.id, name: t.name, start: t.start, end: t.end, closed: Boolean(t.closed)
  })));
  await runUpsert("students", "students", (data.students || []).map(s => ({
    matricule: s.matricule,
    last_name: s.lastName,
    first_name: s.firstName,
    gender: s.sex || "",
    dob: s.dob || "",
    pob: s.pob || "",
    class_name: s.class || "6e",
    status: s.status || "Passant",
    counsel_decision: s.decision || "Admis(e)"
  })), "matricule");
  await runUpsert("grades", "grades", data.grades || [], "student_matricule,subject_name,trimester,school_year");
  await runUpsert("evaluations", "evaluations", data.evaluations || []);
  await runUpsert("eval_requests", "eval_requests", data.evalRequests || []);
  await runUpsert("derogations", "derogations", data.derogations || []);
  await runUpsert("timetables", "timetables", data.timetables || []);
  await runUpsert("attendance", "attendance", data.attendance || []);
  await runUpsert("announcements", "announcements", data.announcements || []);
  if (results.length > 0) {
    console.warn("⚠️ Avertissements restauration Supabase :", results);
  }
  return results;
}

async function executeBackupRestore(parsed, sourceLabel) {
  if (APP_STATE.currentUser?.role !== "admin") {
    return alert("Cette action est réservée à la Direction.");
  }
  validateBackupIntegrity(parsed);

  const summary = parsed.summary || `${parsed.data.students.length} élèves, ${(parsed.data.grades || []).length} notes`;
  if (!confirm(`⚠️ Confirmation de restauration (${sourceLabel}) :\nContenu : ${summary}\n\nUne sauvegarde automatique de l'état actuel sera créée avant restauration et les données seront synchronisées avec Supabase.\n\nContinuer ?`)) {
    return;
  }

  const statusEl = document.getElementById("backup-operation-status");
  if (statusEl) statusEl.textContent = "Création de la sauvegarde de sécurité préalable et synchronisation Supabase…";

  // 1. Sauvegarde automatique de l'état actuel avant toute restauration
  const preRestoreSnapshot = await buildFullBackupObject("Pre-Restauration", `Avant_restauration_${new Date().toISOString().slice(0, 16).replace("T", "_")}`);
  try {
    localStorage.setItem(PRE_RESTORE_BACKUP_KEY, JSON.stringify(preRestoreSnapshot));
  } catch (e) {}
  saveBackupToHistory(preRestoreSnapshot);

  // 2. Synchronisation réelle avec Supabase
  const syncWarnings = await syncRestoredDataToSupabase(parsed.data);

  // 3. Mise à jour de l'état applicatif et rechargement depuis Supabase
  APP_STATE.classes = parsed.data.classes || APP_STATE.classes;
  APP_STATE.subjects = parsed.data.subjects || APP_STATE.subjects;
  APP_STATE.teachers = parsed.data.teachers || APP_STATE.teachers;
  APP_STATE.students = parsed.data.students || [];
  APP_STATE.grades = parsed.data.grades || [];
  APP_STATE.attendance = parsed.data.attendance || [];
  APP_STATE.evaluations = parsed.data.evaluations || [];
  APP_STATE.evalRequests = parsed.data.evalRequests || [];
  APP_STATE.derogations = parsed.data.derogations || [];
  APP_STATE.timetables = parsed.data.timetables || [];
  APP_STATE.announcements = parsed.data.announcements || [];
  if (Array.isArray(parsed.data.trimesters)) APP_STATE.trimestersConfig = parsed.data.trimesters;

  try {
    localStorage.setItem("riviera_cached_classes", JSON.stringify(APP_STATE.classes));
    localStorage.setItem("riviera_cached_subjects", JSON.stringify(APP_STATE.subjects));
    localStorage.setItem("riviera_cached_students", JSON.stringify(APP_STATE.students));
    localStorage.setItem("riviera_cached_teachers", JSON.stringify(APP_STATE.teachers));
    localStorage.setItem("riviera_cached_grades", JSON.stringify(APP_STATE.grades));
    localStorage.setItem("riviera_cached_timetables", JSON.stringify(APP_STATE.timetables));
  } catch (err) {}

  await loadAllDataFromSupabase();
  refreshUI();
  renderBackupHistory();
  logActivity("SAUVEGARDE", "Restauration sauvegarde", "Base scolaire", sourceLabel, preRestoreSnapshot.summary, summary);

  if (statusEl) {
    statusEl.textContent = syncWarnings.length
      ? `Restauration terminée avec remarques : ${syncWarnings.join("; ")}`
      : "✅ Restauration terminée et synchronisée avec Supabase. Vous pouvez revenir à l'état précédent si besoin.";
  }
  alert("✅ Restauration effectuée et synchronisée avec Supabase !");
}

function renderBackupHistory() {
  const tbody = document.getElementById("backup-history-tbody");
  const lastTimeEl = document.getElementById("backup-last-time");
  const rollbackBtn = document.getElementById("btn-rollback-last-restore");
  const history = getBackupHistoryList();

  if (lastTimeEl) {
    lastTimeEl.textContent = history[0]
      ? `${new Date(history[0].backup_timestamp).toLocaleString("fr-FR")} (${history[0].type})`
      : "Aucune sauvegarde enregistrée";
  }
  if (rollbackBtn) {
    const hasPreRestore = Boolean(localStorage.getItem(PRE_RESTORE_BACKUP_KEY));
    rollbackBtn.classList.toggle("d-none", !hasPreRestore);
  }
  if (!tbody) return;

  tbody.innerHTML = history.map(item => `
    <tr>
      <td>${new Date(item.backup_timestamp).toLocaleString("fr-FR")}</td>
      <td><strong>${escapeHTML(item.name)}</strong></td>
      <td><span class="badge ${item.type === 'Manuelle' ? 'badge-primary' : 'badge-secondary'}">${escapeHTML(item.type)}</span></td>
      <td>${formatBytesSize(item.size_bytes)}</td>
      <td><small>${escapeHTML(item.summary || "—")}</small></td>
      <td style="white-space: nowrap;">
        <button type="button" class="btn btn-sm btn-secondary" onclick="downloadHistoryBackup('${escapeHTML(item.id)}')">💾 JSON</button>
        <button type="button" class="btn btn-sm btn-outline-danger" onclick="restoreHistoryBackup('${escapeHTML(item.id)}')">↩️ Restaurer</button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="6" class="text-center text-muted">Aucune sauvegarde dans l'historique.</td></tr>`;
}

window.downloadHistoryBackup = function(backupId) {
  const entry = getBackupHistoryList().find(b => b.id === backupId);
  if (!entry?.payload) return;
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(entry.payload, null, 2));
  const dl = document.createElement("a");
  dl.setAttribute("href", dataStr);
  dl.setAttribute("download", `${entry.name.replace(/[^a-zA-Z0-9_-]/g, "_")}.json`);
  dl.click();
  dl.remove();
};

window.restoreHistoryBackup = async function(backupId) {
  const entry = getBackupHistoryList().find(b => b.id === backupId);
  if (!entry?.payload) return alert("Sauvegarde introuvable dans l'historique.");
  try {
    await executeBackupRestore(entry.payload, entry.name);
  } catch (err) {
    alert("❌ Restauration impossible : " + err.message);
  }
};

function setupPeriodicAutoBackup() {
  const toggle = document.getElementById("toggle-auto-backup-enabled");
  const isEnabled = localStorage.getItem(AUTO_BACKUP_ENABLED_KEY) !== "false";
  if (toggle) {
    toggle.checked = isEnabled;
    toggle.addEventListener("change", () => {
      localStorage.setItem(AUTO_BACKUP_ENABLED_KEY, String(toggle.checked));
    });
  }

  const maybeRunAutoBackup = async () => {
    if (APP_STATE.currentUser?.role !== "admin") return;
    if (localStorage.getItem(AUTO_BACKUP_ENABLED_KEY) === "false") return;
    const lastTs = Number(localStorage.getItem(LAST_AUTO_BACKUP_KEY) || "0");
    if (Date.now() - lastTs < AUTO_BACKUP_INTERVAL_MS) return;
    const snap = await buildFullBackupObject("Automatique");
    saveBackupToHistory(snap);
    localStorage.setItem(LAST_AUTO_BACKUP_KEY, String(Date.now()));
  };

  setTimeout(maybeRunAutoBackup, 12000);
  setInterval(maybeRunAutoBackup, 30 * 60 * 1000);
}

function setupBackupAndRestore() {
  document.getElementById("btn-create-backup-snapshot")?.addEventListener("click", async () => {
    if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
    const snap = await buildFullBackupObject("Manuelle");
    saveBackupToHistory(snap);
    logActivity("SAUVEGARDE", "Création sauvegarde manuelle", "Sauvegarde", snap.name, null, snap.summary);
    const statusEl = document.getElementById("backup-operation-status");
    if (statusEl) statusEl.textContent = `✅ Sauvegarde « ${snap.name} » ajoutée à l'historique.`;
  });

  document.getElementById("btn-export-full-backup")?.addEventListener("click", async () => {
    const fullBackup = await buildFullBackupObject("Manuelle");
    saveBackupToHistory(fullBackup);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullBackup, null, 2));
    const dl = document.createElement("a");
    dl.setAttribute("href", dataStr);
    dl.setAttribute("download", `riviera_backup_${new Date().toISOString().slice(0, 10)}.json`);
    dl.click();
    dl.remove();
    logActivity("SAUVEGARDE", "Export JSON complet", "Sauvegarde", fullBackup.name, null, fullBackup.summary);
  });

  document.getElementById("btn-rollback-last-restore")?.addEventListener("click", async () => {
    const raw = localStorage.getItem(PRE_RESTORE_BACKUP_KEY);
    if (!raw) return alert("Aucun état précédent disponible.");
    try {
      const parsed = JSON.parse(raw);
      await executeBackupRestore(parsed, "État précédent (Rollback)");
    } catch (err) {
      alert("❌ Retour à l'état précédent impossible : " + err.message);
    }
  });

  document.getElementById("btn-open-restore-modal")?.addEventListener("click", () => {
    const preview = document.getElementById("restore-backup-preview");
    if (preview) preview.textContent = "";
    document.getElementById("modal-restore-backup")?.classList.remove("d-none");
  });
  document.getElementById("btn-close-restore-modal")?.addEventListener("click", () => document.getElementById("modal-restore-backup")?.classList.add("d-none"));

  const fileInput = document.getElementById("restore-backup-file");
  const adminCodeInput = document.getElementById("restore-admin-code");
  const btnExec = document.getElementById("btn-execute-restore");
  let parsedSelectedBackup = null;

  const checkRestoreReady = () => {
    btnExec.disabled = !(parsedSelectedBackup && APP_STATE.currentUser?.role === "admin" && adminCodeInput.value.length >= 6);
  };

  fileInput?.addEventListener("change", () => {
    parsedSelectedBackup = null;
    const preview = document.getElementById("restore-backup-preview");
    const file = fileInput.files[0];
    if (!file) {
      if (preview) preview.textContent = "";
      return checkRestoreReady();
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        validateBackupIntegrity(parsed);
        parsedSelectedBackup = parsed;
        if (preview) {
          preview.textContent = `✔ Sauvegarde vérifiée (${new Date(parsed.backup_timestamp || Date.now()).toLocaleString("fr-FR")}) — ${parsed.summary || `${parsed.data.students.length} élèves`}`;
        }
      } catch (err) {
        parsedSelectedBackup = null;
        if (preview) preview.textContent = `❌ Fichier invalide : ${err.message}`;
      }
      checkRestoreReady();
    };
    reader.readAsText(file);
  });
  adminCodeInput?.addEventListener("input", checkRestoreReady);

  btnExec?.addEventListener("click", async () => {
    if (APP_STATE.currentUser?.role !== "admin") return alert("Cette action est réservée à la Direction.");
    if (!parsedSelectedBackup) return alert("Fichier de sauvegarde invalide.");
    ensureSupabaseClient();
    const { error: reauthError } = await db.auth.signInWithPassword({
      email: "direction@riviera2.example",
      password: adminCodeInput.value,
    });
    if (reauthError) return alert("Code Administrateur incorrect.");

    try {
      await executeBackupRestore(parsedSelectedBackup, fileInput.files[0]?.name || "Fichier JSON");
      document.getElementById("modal-restore-backup")?.classList.add("d-none");
    } catch (err) {
      alert("❌ Erreur lors de la restauration : " + err.message);
    }
  });

  renderBackupHistory();
}

function setupPrintButtons() {
  document.getElementById("btn-print-bulletin")?.addEventListener("click", () => {
    document.body.classList.add("printing-bulletin");
    window.addEventListener("afterprint", () => {
      document.body.classList.remove("printing-bulletin");
    }, { once: true });
    window.print();
  });

  document.getElementById("btn-print-class-bulletins")?.addEventListener("click", printAllClassBulletins);
}

function printAllClassBulletins() {
  const className = document.getElementById("bulletin-filter-class")?.value || APP_STATE.classes[0];
  const trimester = document.getElementById("bulletin-filter-trimester")?.value || APP_STATE.currentTrimester;
  const template = document.getElementById("official-bulletin-sheet");
  const container = document.getElementById("bulk-bulletins-container");
  const studentSel = document.getElementById("bulletin-select-student");
  if (!template || !container || !className) return;

  const seenMatricules = new Set();
  const classStudents = APP_STATE.students
    .filter(s => s.class === className)
    .filter(s => {
      if (!s.matricule || seenMatricules.has(s.matricule)) return false;
      seenMatricules.add(s.matricule);
      return true;
    })
    .sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, "fr"));

  if (!classStudents.length) {
    return alert(`Aucun élève dans la classe ${className}.`);
  }

  const previousMatricule = studentSel?.value || classStudents[0].matricule;
  container.innerHTML = "";
  classStudents.forEach(student => {
    loadBulletinForStudent(student.matricule);
    const clone = template.cloneNode(true);
    clone.removeAttribute("id");
    clone.classList.add("bulk-bulletin-page");
    clone.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
    container.appendChild(clone);
  });

  if (previousMatricule) {
    if (studentSel) studentSel.value = previousMatricule;
    loadBulletinForStudent(previousMatricule);
  }

  container.setAttribute("aria-hidden", "false");
  document.body.classList.add("printing-bulk-bulletins");
  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing-bulk-bulletins");
    container.innerHTML = "";
    container.setAttribute("aria-hidden", "true");
  }, { once: true });
  window.print();
}

// ==========================================================
// COMMUNICATIONS & ANNONCES
// ==========================================================
function setupAnnouncementSystem() {
  const modal = document.getElementById("modal-announcement-admin");
  const targetSelect = document.getElementById("modal-ann-target");

  // Remplissage dynamique des destinataires selon les classes réelles
  document.getElementById("btn-open-announcement-modal")?.addEventListener("click", () => {
    if (targetSelect) {
      targetSelect.innerHTML = `<option value="ALL">📢 Tous les professeurs</option>` +
        APP_STATE.classes.map(c => `<option value="${c}">Professeurs de ${c}</option>`).join("");
    }
    modal?.classList.remove("d-none");
  });

  document.getElementById("btn-close-announcement-modal")?.addEventListener("click", () => modal?.classList.add("d-none"));

  // Publication d'une annonce (Direction)
  document.getElementById("form-admin-new-announcement")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btnSubmit = e.target.querySelector("button[type='submit']");
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "⏳ Diffusion en cours...";
    }

    const title = document.getElementById("modal-ann-title")?.value.trim();
    const target = document.getElementById("modal-ann-target")?.value || "ALL";
    const content = document.getElementById("modal-ann-content")?.value.trim();

    if (!title || !content) {
      alert("Veuillez renseigner un titre et un contenu.");
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "Diffuser l'annonce";
      }
      return;
    }

    const dbPayload = {
      title: title,
      target_audience: target,
      content: content,
      author: "Direction",
      created_at: new Date().toISOString()
    };

    let savedAnn = { id: Date.now(), ...dbPayload };
    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    ensureSupabaseClient();
    if (db && navigator.onLine) {
      try {
        const { data, error } = await db.from("announcements").insert([dbPayload]).select();
        if (error) {
          console.error("❌ Erreur Supabase announcements :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            isOfflineQueued = true;
            queueOfflineAction("INSERT_ANNOUNCEMENT", dbPayload);
          } else {
            supabaseErrorMsg = error.message || "Erreur Supabase";
          }
        } else {
          saveSuccess = true;
          if (data && data.length > 0) savedAnn = data[0];

          const { error: notifErr } = await db.from("notifications").insert([{
            type: "COMMUNIQUÉ",
            message: `${dbPayload.title} : ${dbPayload.content.slice(0, 80)}...`,
            recipient_role: "TEACHER"
          }]);
          if (notifErr) console.warn("⚠️ Erreur notification annonce :", notifErr);
        }
      } catch (err) {
        isOfflineQueued = true;
        queueOfflineAction("INSERT_ANNOUNCEMENT", dbPayload);
      }
    } else {
      isOfflineQueued = true;
      queueOfflineAction("INSERT_ANNOUNCEMENT", dbPayload);
    }

    if (!saveSuccess && !isOfflineQueued) {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "Diffuser l'annonce";
      }
      return alert("❌ Échec de diffusion dans Supabase :\n" + supabaseErrorMsg);
    }

    // Sauvegarde dans l'état et le cache local
    APP_STATE.announcements.unshift(savedAnn);
    try {
      localStorage.setItem("riviera_cached_announcements", JSON.stringify(APP_STATE.announcements));
    } catch (err) {}

    APP_STATE.notifications.unshift({
      id: Date.now(),
      type: "ANNONCE",
      message: `Direction : ${savedAnn.title}`,
      created_at: new Date().toISOString()
    });

    // Émission temps réel vers les autres onglets/fenêtres
    try {
      const channel = new BroadcastChannel("riviera_school_sync");
      channel.postMessage({
        type: "NEW_ANNOUNCEMENT",
        announcement: savedAnn
      });
    } catch (err) {}

    renderAnnouncements();
    renderNotifications();

    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "Diffuser l'annonce";
    }

    modal?.classList.add("d-none");
    e.target.reset();
    alert(
      saveSuccess
        ? "✅ Communiqué diffusé et confirmé dans Supabase !"
        : "ℹ️ Communiqué enregistré localement (hors-ligne). Synchronisation dès le retour d'Internet."
    );
  });

  // Cloche des notifications
  const notifBell = document.getElementById("btn-notifications-bell");
  const notifPanel = document.getElementById("notif-dropdown-panel");

  notifBell?.addEventListener("click", (e) => {
    e.stopPropagation();
    notifPanel?.classList.toggle("d-none");
  });

  document.addEventListener("click", (e) => {
    if (notifPanel && !notifPanel.classList.contains("d-none")) {
      if (!e.target.closest(".notif-wrapper")) {
        notifPanel.classList.add("d-none");
      }
    }
  });

  document.getElementById("btn-toggle-notif-history")?.addEventListener("click", (e) => {
    e.stopPropagation();
    showNotifHistory = !showNotifHistory;
    const btn = document.getElementById("btn-toggle-notif-history");
    if (btn) btn.textContent = showNotifHistory ? "Non lues" : "Historique";
    renderNotifications();
  });

  document.getElementById("btn-clear-notifs")?.addEventListener("click", async () => {
    if (db && navigator.onLine) {
      try {
        await db.from("notifications").update({ is_read: true }).eq("is_read", false);
      } catch (e) {}
    }
    const existingHistory = getNotifHistory();
    const combined = [...APP_STATE.notifications.map(n => ({ ...n, is_read: true })), ...existingHistory].slice(0, 60);
    try { localStorage.setItem("riviera_notif_history", JSON.stringify(combined)); } catch (e) {}
    APP_STATE.notifications = [];
    try { localStorage.setItem("riviera_cached_notifications", "[]"); } catch (e) {}
    renderNotifications();
    notifPanel?.classList.add("d-none");
  });
}

function escapeHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderAnnouncements() {
  const adminList = document.getElementById("announcements-admin-tbody");
  const teacherList = document.getElementById("teacher-announcements-list");
  const dashList = document.getElementById("dashboard-announcements-stream");

  // Affichage dans le tableau d'administration des annonces
  if (adminList) {
    adminList.innerHTML = APP_STATE.announcements.map(a => `
      <tr>
        <td>${new Date(a.created_at || Date.now()).toLocaleDateString("fr-FR")}</td>
        <td><strong>${escapeHTML(a.title)}</strong></td>
        <td>${escapeHTML(a.content)}</td>
        <td><span class="badge badge-primary">${a.target_audience === 'ALL' ? 'Tous les profs' : `Professeurs de ${escapeHTML(a.target_audience)}`}</span></td>
        <td>${escapeHTML(a.author || 'Direction')}</td>
        <td class="text-center"><button class="btn btn-sm btn-outline-danger" onclick="deleteAnnouncement(${a.id})" title="Supprimer">✕</button></td>
      </tr>
    `).join("") || `<tr><td colspan="6" class="text-center text-muted">Aucune annonce publiée.</td></tr>`;
  }

  // Affichage sur le tableau de bord Direction
  if (dashList) {
    dashList.innerHTML = APP_STATE.announcements.slice(0, 3).map(a => `
      <li><strong>${escapeHTML(a.title)}</strong> : <p class="text-muted small">${escapeHTML(a.content)}</p></li>
    `).join("") || `<li class="text-muted">Aucun communiqué publié.</li>`;
  }

  // Affichage en direct sur l'Espace Enseignant (filtré selon ses classes ou pour tous)
  if (teacherList) {
    const profClasses = (APP_STATE.currentUser?.teacherObj?.classes || "").split(",").map(c => c.trim());
    const relevant = APP_STATE.announcements.filter(a =>
      a.target_audience === "ALL" ||
      profClasses.includes(a.target_audience) ||
      !APP_STATE.currentUser?.teacherObj
    );

    teacherList.innerHTML = relevant.map(a => `
      <li style="padding: 10px 0; border-bottom: 1px solid var(--border-color);">
        <div class="flex-between mb-1">
          <span class="badge badge-primary">${a.target_audience === 'ALL' ? 'Tous les professeurs' : `Classe de ${escapeHTML(a.target_audience)}`}</span>
          <small class="text-muted">${new Date(a.created_at || Date.now()).toLocaleDateString("fr-FR")}</small>
        </div>
        <strong style="color: var(--primary-deep); font-size: 1rem;">${escapeHTML(a.title)}</strong>
        <p class="text-muted mt-1" style="font-size: 0.92rem; line-height: 1.4;">${escapeHTML(a.content)}</p>
      </li>
    `).join("") || `<li class="text-muted">Aucun nouveau communiqué pour vos classes.</li>`;
  }
}

window.deleteAnnouncement = async function(id) {
  if (confirm("Confirmez-vous la suppression de ce communiqué ?")) {
    ensureSupabaseClient();
    if (db && navigator.onLine) {
      try {
        const { error } = await db.from("announcements").delete().eq("id", id);
        if (error) {
          console.error("❌ Erreur suppression communiqué Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            queueOfflineAction("DELETE_ANNOUNCEMENT", { id });
          } else {
            alert("❌ Suppression du communiqué impossible dans Supabase :\n" + error.message);
            return;
          }
        }
      } catch (e) {
        queueOfflineAction("DELETE_ANNOUNCEMENT", { id });
      }
    } else {
      queueOfflineAction("DELETE_ANNOUNCEMENT", { id });
    }

    APP_STATE.announcements = APP_STATE.announcements.filter(x => x.id !== id);
    try {
      localStorage.setItem("riviera_cached_announcements", JSON.stringify(APP_STATE.announcements));
    } catch (e) {}

    // Émission du retrait en direct
    try {
      const channel = new BroadcastChannel("riviera_school_sync");
      channel.postMessage({ type: "DELETE_ANNOUNCEMENT", id });
    } catch (e) {}

    renderAnnouncements();
  }
};

// ==========================================================
// NOTIFICATIONS INTELLIGENTES (SON WHATSAPP-LIKE, ANTI-DOUBLON, HISTORIQUE)
// ==========================================================
let showNotifHistory = false;
const NOTIF_SOUND_KEY = "riviera_notif_sound_enabled";
const NOTIF_SEEN_KEYS_STORAGE = "riviera_notif_seen_keys";

function isNotifSoundEnabled() {
  return localStorage.getItem(NOTIF_SOUND_KEY) !== "false";
}

function setupNotificationSoundControls() {
  const btn = document.getElementById("btn-toggle-notif-sound");
  if (!btn) return;
  const updateIcon = () => {
    const enabled = isNotifSoundEnabled();
    btn.textContent = enabled ? "🔊" : "🔇";
    btn.title = enabled ? "Sons activés (cliquer pour couper)" : "Sons coupés (cliquer pour activer)";
  };
  updateIcon();
  btn.addEventListener("click", () => {
    localStorage.setItem(NOTIF_SOUND_KEY, String(!isNotifSoundEnabled()));
    updateIcon();
    if (isNotifSoundEnabled()) playWhatsAppLikeAlertSound();
  });
}

function playWhatsAppLikeAlertSound() {
  if (!isNotifSoundEnabled()) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.11, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };
    playTone(880, 0, 0.09);
    playTone(1174.66, 0.095, 0.14);
    setTimeout(() => ctx.close?.().catch?.(() => {}), 400);
  } catch (e) {}
}

function markAndCheckNotificationSoundKey(eventKey) {
  if (!eventKey) return false;
  try {
    const seen = JSON.parse(sessionStorage.getItem(NOTIF_SEEN_KEYS_STORAGE) || "[]");
    if (seen.includes(eventKey)) return false;
    seen.unshift(eventKey);
    sessionStorage.setItem(NOTIF_SEEN_KEYS_STORAGE, JSON.stringify(seen.slice(0, 120)));
    return true;
  } catch (e) {
    return false;
  }
}

function getNotifHistory() {
  try {
    return JSON.parse(localStorage.getItem("riviera_notif_history") || "[]");
  } catch (e) {
    return [];
  }
}

// GESTIONNAIRE UNIVERSEL DE NOTIFICATIONS (LOCAL + SUPABASE + BROADCAST EN DIRECT)
window.pushNotification = async function(type, message, targetRole = "ALL") {
  const notif = {
    id: Date.now() + Math.random(),
    type: type,
    message: message,
    recipient_role: targetRole,
    created_at: new Date().toISOString()
  };

  // Ajout immédiat en mémoire locale
  APP_STATE.notifications.unshift(notif);
  try {
    localStorage.setItem("riviera_cached_notifications", JSON.stringify(APP_STATE.notifications));
  } catch (e) {}

  // Envoi dans Supabase si connecté
  if (db && navigator.onLine) {
    try {
      await db.from("notifications").insert([{
        type: type,
        message: message,
        recipient_role: targetRole
      }]);
    } catch (e) {}
  }

  // Émission instantanée sans actualisation vers tous les écrans ouverts
  try {
    const channel = new BroadcastChannel("riviera_school_sync");
    channel.postMessage({ type: "NEW_APP_NOTIFICATION", notif });
  } catch (e) {}

  const eventKey = `${type}|${message}`;
  if (markAndCheckNotificationSoundKey(eventKey)) {
    const userRole = APP_STATE.currentUser?.role === "admin" ? "ADMIN" : "TEACHER";
    if (!targetRole || targetRole === "ALL" || targetRole === userRole) {
      playWhatsAppLikeAlertSound();
    }
  }

  renderNotifications();
};

function renderNotifications() {
  const badge = document.getElementById("notif-badge-count");
  const list = document.getElementById("notif-list-items");
  if (!badge || !list) return;

  const userRole = APP_STATE.currentUser?.role === "admin" ? "ADMIN" : "TEACHER";

  // Récupération depuis le cache permanent si besoin
  if ((!APP_STATE.notifications || APP_STATE.notifications.length === 0)) {
    try {
      const cached = localStorage.getItem("riviera_cached_notifications");
      if (cached) APP_STATE.notifications = JSON.parse(cached);
    } catch (e) {}
  }

  // Filtrage selon le destinataire (ADMIN, TEACHER ou ALL)
  const unreadNotifs = APP_STATE.notifications.filter(n =>
    !n.recipient_role ||
    n.recipient_role === "ALL" ||
    n.recipient_role === userRole
  );

  // Jouer l'alerte sonore une seule fois pour les nouvelles notifications arrivées via Realtime
  unreadNotifs.slice(0, 5).forEach(n => {
    const key = `${n.id || ""}|${n.type}|${n.message}`;
    if (markAndCheckNotificationSoundKey(key) && APP_STATE.currentUser) {
      playWhatsAppLikeAlertSound();
    }
  });

  const count = unreadNotifs.length;
  if (count > 0) {
    badge.textContent = count > 99 ? "99+" : count;
    badge.classList.remove("d-none");
  } else {
    badge.classList.add("d-none");
  }

  const displayedNotifs = showNotifHistory
    ? [...unreadNotifs, ...getNotifHistory().filter(n => !n.recipient_role || n.recipient_role === "ALL" || n.recipient_role === userRole)]
    : unreadNotifs;

  if (displayedNotifs.length === 0) {
    list.innerHTML = `<li class="notif-empty" style="padding: 16px; text-align: center; color: var(--text-muted);">${showNotifHistory ? "Aucun historique de notification." : "Aucune nouvelle notification."}</li>`;
    return;
  }

  list.innerHTML = displayedNotifs.slice(0, 25).map(n => {
    let icon = "🔔";
    const t = String(n.type || "");
    if (t.includes("NOTE")) icon = "✍️";
    else if (t.includes("ABSENCE")) icon = "🕒";
    else if (t.includes("DÉROGATION") || t.includes("DEROG")) icon = "⚖️";
    else if (t.includes("ÉVALUATION") || t.includes("EVAL")) icon = "📝";
    else if (t.includes("COMMUNIQUÉ") || t.includes("ANNONCE")) icon = "📢";
    else if (t.includes("FRAIS") || t.includes("PAIEMENT")) icon = "💰";
    else if (t.includes("EMPLOI") || t.includes("EDT")) icon = "🗓️";

    const timeStr = new Date(n.created_at || Date.now()).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

    return `
      <li class="${n.is_read ? "notif-item-read" : ""}" style="padding: 10px 14px; border-bottom: 1px solid var(--border-color); font-size: 0.86rem;">
        <div class="flex-between mb-1">
          <strong style="color: var(--primary-deep); font-size: 0.84rem;">${icon} ${escapeHTML(t)}</strong>
          <small class="text-muted" style="font-size: 0.72rem;">${timeStr}</small>
        </div>
        <p style="margin: 0; color: var(--text-main); line-height: 1.35;">${escapeHTML(n.message)}</p>
      </li>
    `;
  }).join("");
}

// ==========================================================
// CALENDRIER SCOLAIRE
// ==========================================================
function setupCalendarSystem() {
  document.getElementById("btn-cal-prev")?.addEventListener("click", () => {
    APP_STATE.calendarDate.setMonth(APP_STATE.calendarDate.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById("btn-cal-next")?.addEventListener("click", () => {
    APP_STATE.calendarDate.setMonth(APP_STATE.calendarDate.getMonth() + 1);
    renderCalendar();
  });

  // Modale classique d'évaluation (Direction)
  document.getElementById("btn-open-eval-modal")?.addEventListener("click", () => document.getElementById("modal-eval-admin")?.classList.remove("d-none"));
  document.getElementById("btn-close-eval-modal")?.addEventListener("click", () => document.getElementById("modal-eval-admin")?.classList.add("d-none"));

  document.getElementById("form-admin-new-eval")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const dbPayload = {
      title: document.getElementById("modal-eval-title").value.trim(),
      class_name: document.getElementById("modal-eval-class").value,
      subject_name: document.getElementById("modal-eval-subject").value,
      eval_date: document.getElementById("modal-eval-date").value,
      type: document.getElementById("modal-eval-type").value,
      instructions: document.getElementById("modal-eval-instructions").value.trim(),
      created_by: "Direction"
    };

    let savedEv = { id: Date.now(), ...dbPayload };
    let saveSuccess = false;
    let isOfflineQueued = false;
    let supabaseErrorMsg = "";

    ensureSupabaseClient();
    if (db && navigator.onLine) {
      try {
        const { data, error } = await db.from("evaluations").insert([dbPayload]).select();
        if (error) {
          console.error("❌ Erreur Supabase evaluations :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            isOfflineQueued = true;
            queueOfflineAction("INSERT_CALENDAR_EVAL", dbPayload);
          } else {
            supabaseErrorMsg = error.message || "Erreur Supabase";
          }
        } else {
          saveSuccess = true;
          if (data && data.length > 0) savedEv = data[0];
        }
      } catch (err) {
        isOfflineQueued = true;
        queueOfflineAction("INSERT_CALENDAR_EVAL", dbPayload);
      }
    } else {
      isOfflineQueued = true;
      queueOfflineAction("INSERT_CALENDAR_EVAL", dbPayload);
    }

    if (!saveSuccess && !isOfflineQueued) {
      return alert("❌ Échec de programmation dans Supabase :\n" + supabaseErrorMsg);
    }

    APP_STATE.evaluations.push(savedEv);
    try { localStorage.setItem("riviera_cached_evaluations", JSON.stringify(APP_STATE.evaluations)); } catch (err) {}

    renderCalendar();
    document.getElementById("modal-eval-admin")?.classList.add("d-none");
    e.target.reset();
    alert(
      saveSuccess
        ? "✅ Évaluation programmée et confirmée dans Supabase !"
        : "ℹ️ Évaluation enregistrée localement (hors-ligne). Synchronisation dès le retour d'Internet."
    );
  });

  // Fermeture de la modale du jour sélectionné
  const dayModal = document.getElementById("modal-calendar-day");
  document.getElementById("btn-close-cal-day-modal")?.addEventListener("click", () => {
    dayModal?.classList.add("d-none");
  });

  // Soumission de la programmation rapide pour le jour cliqué
  document.getElementById("form-cal-day-quick-eval")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btnSubmit = e.target.querySelector("button[type='submit']");
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "⏳ Publication en cours...";
    }

    const targetDate = document.getElementById("cal-day-quick-date")?.value;
    const title = document.getElementById("cal-day-quick-title")?.value?.trim();
    const cls = document.getElementById("cal-day-quick-class")?.value;
    const sub = document.getElementById("cal-day-quick-subject")?.value;
    const type = document.getElementById("cal-day-quick-type")?.value;
    const instructions = document.getElementById("cal-day-quick-instructions")?.value?.trim() || "";

    if (!targetDate || !title || !cls || !sub) {
      alert("Veuillez remplir tous les champs obligatoires.");
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "💾 Publier l'évaluation au calendrier";
      }
      return;
    }

    const evalPayload = {
   title: title,
   class_name: cls,
   subject_name: sub,
   eval_date: targetDate,
   type: type,
   instructions: instructions,
   created_by: "Direction",
   school_year: APP_STATE.academicYear
 };
 let newEval = { id: Date.now(), ...evalPayload };
 let saveSuccess = false;
 let isOfflineQueued = false;
 let supabaseErrorMsg = "";

 ensureSupabaseClient();
 if (db && navigator.onLine) {
   try {
     let { data, error } = await db.from("evaluations").insert([evalPayload]).select();
     if (error && /school_year|column/i.test(error.message || "")) {
       const { school_year, ...legacyEval } = evalPayload;
       ({ data, error } = await db.from("evaluations").insert([legacyEval]).select());
     }
     if (error) {
       if (/fetch|network|offline|timeout/i.test(error.message || "")) {
         isOfflineQueued = true;
         queueOfflineAction("INSERT_CALENDAR_EVAL", evalPayload);
       } else {
         supabaseErrorMsg = error.message || "Erreur Supabase";
       }
     } else {
       saveSuccess = true;
       if (data && data.length > 0) newEval = data[0];
     }
   } catch (err) {
     isOfflineQueued = true;
     queueOfflineAction("INSERT_CALENDAR_EVAL", evalPayload);
   }
 } else {
   isOfflineQueued = true;
   queueOfflineAction("INSERT_CALENDAR_EVAL", evalPayload);
 }

 if (!saveSuccess && !isOfflineQueued) {
   if (btnSubmit) {
     btnSubmit.disabled = false;
     btnSubmit.textContent = "💾 Publier l'évaluation au calendrier";
   }
   return alert("❌ Échec de publication dans Supabase :\n" + supabaseErrorMsg);
 }

 APP_STATE.evaluations.push(newEval);
 APP_STATE._raw.evaluations.push(newEval);
 try { localStorage.setItem("riviera_cached_evaluations", JSON.stringify(APP_STATE.evaluations)); } catch (e) {}

    // Rafraîchir le calendrier et la liste du jour dans la modale
    renderCalendar();
    refreshDayModalEvents(targetDate);

    // Réinitialiser les champs de saisie pour une éventuelle autre programmation
    document.getElementById("cal-day-quick-title").value = "";
    document.getElementById("cal-day-quick-instructions").value = "";

    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "💾 Publier l'évaluation au calendrier";
    }

    alert(`✅ Évaluation publiée avec succès pour le ${targetDate} !`);
  });
}

// Fonction appelée lors du clic direct sur une date du calendrier
window.openCalendarDayModal = function(dateStr) {
  const modal = document.getElementById("modal-calendar-day");
  if (!modal) return;

  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  const formattedDate = dateObj.toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  // Titre en clair avec majuscule
  const dateTitleEl = document.getElementById("cal-day-modal-date-text");
  if (dateTitleEl) {
    dateTitleEl.textContent = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  }

  // Initialisation du champ date masqué
  const hiddenDateInput = document.getElementById("cal-day-quick-date");
  if (hiddenDateInput) hiddenDateInput.value = dateStr;

  // Remplissage dynamique des sélecteurs de classes et matières
  const clsSelect = document.getElementById("cal-day-quick-class");
  const subSelect = document.getElementById("cal-day-quick-subject");
  if (clsSelect) {
    clsSelect.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
  }
  if (subSelect) {
    subSelect.innerHTML = APP_STATE.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join("");
  }

  // Nettoyage des champs de texte
  const titleInput = document.getElementById("cal-day-quick-title");
  const instInput = document.getElementById("cal-day-quick-instructions");
  if (titleInput) titleInput.value = "";
  if (instInput) instInput.value = "";

  // Affichage des évaluations existantes pour cette date
  refreshDayModalEvents(dateStr);

  modal.classList.remove("d-none");
};

// Met à jour la liste des évaluations à l'intérieur de la modale du jour
function refreshDayModalEvents(dateStr) {
  const tbody = document.getElementById("cal-day-modal-events-tbody");
  if (!tbody) return;

  const evalsThisDay = APP_STATE.evaluations.filter(e => e.eval_date === dateStr);

  if (evalsThisDay.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">Aucune évaluation prévue pour ce jour.</td></tr>`;
    return;
  }

  tbody.innerHTML = evalsThisDay.map(ev => `
    <tr>
      <td><strong>${ev.title}</strong></td>
      <td><span class="badge badge-primary">${ev.class_name}</span></td>
      <td>${ev.subject_name}</td>
      <td><span class="badge badge-secondary">${ev.type}</span></td>
      <td class="text-center">
        <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteEvaluationFromModal(${ev.id}, '${dateStr}')" title="Supprimer">🗑️</button>
      </td>
    </tr>
  `).join("");
}

// Suppression d'une évaluation depuis la modale du jour
window.deleteEvaluationFromModal = async function(id, dateStr) {
  ensureSupabaseClient();
  if (db && navigator.onLine) {
    try {
      const { error } = await db.from("evaluations").delete().eq("id", id);
      if (error) {
        console.error("❌ Erreur suppression évaluation Supabase :", error);
        if (/fetch|network|offline|timeout/i.test(error.message || "")) {
          queueOfflineAction("DELETE_CALENDAR_EVAL", { id });
        } else {
          alert("❌ Suppression impossible dans Supabase :\n" + error.message);
          return;
        }
      }
    } catch (e) {
      queueOfflineAction("DELETE_CALENDAR_EVAL", { id });
    }
  } else {
    queueOfflineAction("DELETE_CALENDAR_EVAL", { id });
  }

  APP_STATE.evaluations = APP_STATE.evaluations.filter(x => x.id !== id);
  try { localStorage.setItem("riviera_cached_evaluations", JSON.stringify(APP_STATE.evaluations)); } catch (e) {}

  renderCalendar();
  refreshDayModalEvents(dateStr);
};

function renderCalendar() {
  const grid = document.getElementById("calendar-days-grid");
  const title = document.getElementById("calendar-month-year-title");
  if (!grid || !title) return;

  const current = APP_STATE.calendarDate;
  const year = current.getFullYear();
  const month = current.getMonth();
  const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  title.textContent = `${monthNames[month]} ${year}`;

  const firstDay = (new Date(year, month, 1).getDay() || 7) - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  grid.innerHTML = "";

  // Jours du mois précédent
  for (let i = firstDay - 1; i >= 0; i--) {
    grid.innerHTML += `<div class="calendar-day-cell other-month"><span class="cal-day-num">${prevMonthDays - i}</span></div>`;
  }

  // Jours du mois en cours avec écouteur de clic interactif
  const today = new Date();
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = (today.getFullYear() === year && today.getMonth() === month && today.getDate() === d);
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const evalsThisDay = APP_STATE.evaluations.filter(e => e.eval_date === dateStr);
    let pills = evalsThisDay.map(ev => `<span class="cal-event-pill eval" title="${ev.title}">📝 ${ev.class_name}: ${ev.title}</span>`).join("");

    grid.innerHTML += `
      <div class="calendar-day-cell ${isToday ? 'today' : ''}" onclick="openCalendarDayModal('${dateStr}')" title="Cliquer pour afficher et programmer le ${d} ${monthNames[month]} ${year}">
        <span class="cal-day-num">${d}</span>
        ${pills}
      </div>
    `;
  }

  renderEvaluationsTable();
}

function renderEvaluationsTable() {
  const tbody = document.getElementById("evaluations-table-body");
  if (!tbody) return;

  tbody.innerHTML = APP_STATE.evaluations.map(ev => `
    <tr>
      <td><strong>${ev.eval_date}</strong></td>
      <td>08:00</td>
      <td><strong>${ev.title}</strong></td>
      <td><span class="badge badge-secondary">${ev.type}</span></td>
      <td><span class="badge badge-primary">${ev.class_name}</span></td>
      <td>${ev.subject_name}</td>
      <td>${ev.created_by || 'Direction'}</td>
      <td><span class="badge badge-success">Validée</span></td>
      <td class="text-center"><button class="btn btn-sm btn-outline-danger" onclick="deleteEvaluation(${ev.id})">✕</button></td>
    </tr>
  `).join("") || `<tr><td colspan="9" class="text-center text-muted">Aucune évaluation enregistrée.</td></tr>`;
}

window.deleteEvaluation = async function(id) {
  if (confirm("Supprimer cette évaluation ?")) {
    ensureSupabaseClient();
    if (db && navigator.onLine) {
      try {
        const { error } = await db.from("evaluations").delete().eq("id", id);
        if (error) {
          console.error("❌ Erreur suppression évaluation Supabase :", error);
          if (/fetch|network|offline|timeout/i.test(error.message || "")) {
            queueOfflineAction("DELETE_CALENDAR_EVAL", { id });
          } else {
            alert("❌ Suppression impossible dans Supabase :\n" + error.message);
            return;
          }
        }
      } catch (e) {
        queueOfflineAction("DELETE_CALENDAR_EVAL", { id });
      }
    } else {
      queueOfflineAction("DELETE_CALENDAR_EVAL", { id });
    }
    APP_STATE.evaluations = APP_STATE.evaluations.filter(x => x.id !== id);
    try { localStorage.setItem("riviera_cached_evaluations", JSON.stringify(APP_STATE.evaluations)); } catch (e) {}
    renderCalendar();
  }
};

// ==========================================================
// ABSENCES
// ==========================================================
function setupTeacherAttendanceForm() {
  document.getElementById("form-teacher-attendance")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isCurrentYearClosed()) {
      return alert(`⛔ Action impossible : l'année scolaire ${APP_STATE.academicYear} est clôturée.`);
    }
    const btnSubmit = e.target.querySelector("button[type='submit']");
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "⏳ Envoi en cours...";
    }

    const cls = document.getElementById("att-teacher-class-select")?.value;
    const mat = document.getElementById("att-teacher-student-select")?.value;
    const date = document.getElementById("att-teacher-date")?.value;
    const hours = parseInt(document.getElementById("att-teacher-hours")?.value, 10) || 1;
    const reason = document.getElementById("att-teacher-reason")?.value?.trim() || "Non justifiée";

    if (!cls || !mat || !date) {
      alert("Veuillez remplir tous les champs obligatoires (Classe, Élève, Date).");
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "Transmettre l'absence à la Direction";
      }
      return;
    }

    const student = APP_STATE.students.find(s => s.matricule === mat);
    const stdName = student ? `${student.lastName} ${student.firstName}` : mat;

    const record = {
      student_matricule: mat,
      student_name: stdName,
      class_name: cls,
      date: date,
      hours: hours,
      reason: reason,
      recorded_by: APP_STATE.currentUser?.name || "Professeur",
      school_year: APP_STATE.academicYear
    };

    let saveSuccess = true;
    let errorDetail = "";

    ensureSupabaseClient();
    if (db && navigator.onLine) {
      try {
        let { error: attError } = await db.from("attendance").insert([record]);
        if (attError && /school_year|column/i.test(attError.message || "")) {
          const { school_year, ...legacyRec } = record;
          ({ error: attError } = await db.from("attendance").insert([legacyRec]));
        }
        if (attError) {
          saveSuccess = false;
          errorDetail = attError.message;
          queueOfflineAction("INSERT_ATTENDANCE", record);
        } else {
          await db.from("notifications").insert([{
            type: "ABSENCE",
            message: `${stdName} (${cls}) : ${hours}h d'absence signalée(s) le ${date}.`,
            recipient_role: "ADMIN"
          }]);
        }
      } catch (err) {
        saveSuccess = false;
        errorDetail = err.message;
        queueOfflineAction("INSERT_ATTENDANCE", record);
      }
    } else {
      saveSuccess = false;
      queueOfflineAction("INSERT_ATTENDANCE", record);
    }

    // Ajout dans l'état local
    APP_STATE.attendance.unshift(record);
    APP_STATE._raw.attendance.unshift(record);
    try {
      localStorage.setItem("riviera_cached_attendance", JSON.stringify(APP_STATE.attendance));
    } catch (e) {}
    if (APP_STATE.currentUser) saveScopedOfflineSnapshot(APP_STATE.currentUser);

    renderAttendanceTable();

    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "Transmettre l'absence à la Direction";
    }

    if (saveSuccess) {
      alert("✅ Absence transmise et enregistrée dans Supabase !");
      e.target.reset();
    } else {
      alert("⚠️ L'absence a été enregistrée localement, mais Supabase a signalé une erreur : " + errorDetail);
    }
  });
}

function renderAttendanceTable() {
  const tbody = document.getElementById("admin-attendance-tbody");
  const dashStream = document.getElementById("dashboard-absences-stream");

  if (tbody) {
    tbody.innerHTML = APP_STATE.attendance.map(a => `
      <tr>
        <td>${a.date}</td>
        <td><strong>${a.student_name}</strong></td>
        <td><span class="badge badge-secondary">${a.class_name}</span></td>
        <td>${a.hours}h</td>
        <td>${a.reason || '-'}</td>
        <td>${a.recorded_by}</td>
        <td><span class="badge badge-warning">Signalée</span></td>
      </tr>
    `).join("") || `<tr><td colspan="7" class="text-center text-muted">Aucune absence signalée.</td></tr>`;
  }

  if (dashStream) {
    dashStream.innerHTML = APP_STATE.attendance.slice(0, 4).map(a => `
      <li><strong>${a.student_name}</strong> (${a.class_name}) — <span>${a.hours}h d'absence le ${a.date}</span></li>
    `).join("") || `<li class="text-muted">Aucune absence récente.</li>`;
  }
}

// ==========================================================
// SÉLECTEURS ET STATISTIQUES ENSEIGNANT
// ==========================================================
function populateSelectDropdowns() {
  const mCls = document.getElementById("modal-eval-class");
  const mSub = document.getElementById("modal-eval-subject");
  if (mCls) mCls.innerHTML = APP_STATE.classes.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  if (mSub) mSub.innerHTML = APP_STATE.subjects.map(s => `<option value="${escapeHTML(s.name)}">${escapeHTML(s.name)}</option>`).join("");

  const stdFilterCls = document.getElementById("filter-student-class");
  if (stdFilterCls) {
    const prev = stdFilterCls.value;
    stdFilterCls.innerHTML = `<option value="">Toutes les classes</option>` +
      APP_STATE.classes.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
    if (prev && APP_STATE.classes.includes(prev)) stdFilterCls.value = prev;
  }

  const bulCls = document.getElementById("bulletin-filter-class");
  if (bulCls) {
    const prev = bulCls.value;
    bulCls.innerHTML = APP_STATE.classes.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
    if (prev && APP_STATE.classes.includes(prev)) bulCls.value = prev;
  }

  const pCls = document.getElementById("prep-eval-class");
  const pSub = document.getElementById("prep-eval-subject");
  if (pCls) pCls.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
  if (pSub) pSub.innerHTML = APP_STATE.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join("");

  const ttCls = document.getElementById("tt-modal-class");
  const ttSub = document.getElementById("tt-modal-subject");
  const ttTch = document.getElementById("tt-modal-teacher");
  if (ttCls) ttCls.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
  if (ttSub) ttSub.innerHTML = APP_STATE.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join("");
  if (ttTch) ttTch.innerHTML = APP_STATE.teachers.map(t => `<option value="${t.name}">${t.name}</option>`).join("");

  const derCls = document.getElementById("derog-class");
  const derSub = document.getElementById("derog-subject");
  if (derCls) derCls.innerHTML = APP_STATE.classes.map(c => `<option value="${c}">${c}</option>`).join("");
  if (derSub) derSub.innerHTML = APP_STATE.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join("");
}

function populateTeacherSelectors(teacher) {
  const teacherClasses = (teacher.classes || "6e").split(",").map(c => c.trim());
  const teacherSubjects = (teacher.subjects || "Mathématiques").split(",").map(s => s.trim());

  ["teacher-classes-view-select"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const prev = el.value;
      el.innerHTML = teacherClasses.map(c => {
        const count = APP_STATE.students.filter(s => s.class === c).length;
        return `<option value="${escapeHTML(c)}">${escapeHTML(c)} (${count} élève${count > 1 ? "s" : ""})</option>`;
      }).join("");
      if (prev && teacherClasses.includes(prev)) el.value = prev;
    }
  });

  ["teacher-select-class", "att-teacher-class-select", "stats-select-class"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = teacherClasses.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  });

  ["teacher-select-subject", "stats-select-subject"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = teacherSubjects.map(s => `<option value="${s}">${s}</option>`).join("");
  });

  const statsTrimSelect = document.getElementById("stats-select-trimester");
  if (statsTrimSelect) {
    statsTrimSelect.value = APP_STATE.currentTrimester;
  }

  // Écouteurs de changement pour recalcul immédiat des statistiques
  ["stats-select-class", "stats-select-subject", "stats-select-trimester"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.onchange = () => calculateTeacherStats();
    }
  });

  populateTeacherClassStudentsView(teacherClasses[0]);
  filterTeacherGrades();
  calculateTeacherStats();

  document.getElementById("teacher-classes-view-select")?.addEventListener("change", (e) => {
    populateTeacherClassStudentsView(e.target.value);
  });
}

function populateTeacherClassStudentsView(className) {
  const tbody = document.getElementById("teacher-class-students-tbody");
  const students = APP_STATE.students.filter(s => s.class === className);
  const bannerName = document.getElementById("teacher-class-banner-name");
  const bannerCount = document.getElementById("teacher-class-banner-count");
  if (bannerName) bannerName.textContent = className || "—";
  if (bannerCount) bannerCount.textContent = String(students.length);

  if (!tbody) return;
  tbody.innerHTML = students.map((s, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td><strong>${s.matricule}</strong></td>
      <td><strong>${s.lastName}</strong></td>
      <td>${s.firstName}</td>
      <td>${s.sex || '-'}</td>
      <td>${s.dob || '-'}</td>
      <td><span class="badge badge-success">${s.status || 'Passant'}</span></td>
    </tr>
  `).join("") || `<tr><td colspan="7" class="text-center text-muted">Aucun élève dans cette classe.</td></tr>`;

  const attSel = document.getElementById("att-teacher-student-select");
  if (attSel) attSel.innerHTML = students.map(s => `<option value="${s.matricule}">${s.lastName} ${s.firstName} (${s.matricule})</option>`).join("");
}

function updateTeacherDashboardKPIs() {
  const t = APP_STATE.currentUser?.teacherObj;
  if (!t) return;
  const classes = (t.classes || "6e").split(",").map(c => c.trim());
  const myStudents = APP_STATE.students.filter(s => classes.includes(s.class));
  const myEvals = APP_STATE.evalRequests.filter(r => r.teacher_name === t.name && r.status === "EN_ATTENTE");

  document.getElementById("kpi-teacher-classes-count").textContent = classes.length;
  document.getElementById("kpi-teacher-classes-list").textContent = `Classes : ${classes.join(", ")}`;
  document.getElementById("kpi-teacher-students-count").textContent = myStudents.length;
  document.getElementById("kpi-teacher-subjects-count").textContent = t.subjects ? t.subjects.split(",").length : 1;
  document.getElementById("kpi-teacher-subjects-list").textContent = t.subjects || "Général";
  document.getElementById("kpi-teacher-evals-count").textContent = myEvals.length;
}

// MOTEUR RÉACTIF DE CALCUL DES STATISTIQUES PÉDAGOGIQUES
function calculateTeacherStats() {
  const cls = document.getElementById("stats-select-class")?.value || (APP_STATE.classes[0] || "6e");
  const sub = document.getElementById("stats-select-subject")?.value || (APP_STATE.subjects[0]?.name || "Mathématiques");
  const trim = document.getElementById("stats-select-trimester")?.value || APP_STATE.currentTrimester;

  const students = APP_STATE.students.filter(s => s.class === cls);
  const tbody = document.getElementById("stats-students-tbody");

  // Liaison de chaque élève avec ses notes réelles
  const evaluatedList = students.map(s => {
    const g = APP_STATE.grades.find(x => x.student_matricule === s.matricule && x.subject_name === sub && x.trimester === trim);
    const hasGrade = g !== undefined;
    const intVal = g ? (Number(g.interro) || 0) : null;
    const devVal = g ? (Number(g.devoir) || 0) : null;
    const compVal = g ? (Number(g.compo) || 0) : null;
    const moyVal = g ? (Number(g.moy_gene) || 0) : null;

    return {
      student: s,
      hasGrade: hasGrade,
      interro: intVal,
      devoir: devVal,
      compo: compVal,
      moy: moyVal
    };
  });

  const withGrades = evaluatedList.filter(x => x.hasGrade && x.moy !== null);

  // Remplissage des 4 indicateurs KPI
  const avgEl = document.getElementById("stats-class-avg");
  const effEl = document.getElementById("stats-class-eff");
  const maxEl = document.getElementById("stats-class-max");
  const maxStudentEl = document.getElementById("stats-student-max");
  const minEl = document.getElementById("stats-class-min");
  const minStudentEl = document.getElementById("stats-student-min");
  const rateEl = document.getElementById("stats-success-rate");
  const ratioEl = document.getElementById("stats-success-ratio");

  if (withGrades.length === 0) {
    if (avgEl) avgEl.textContent = "--";
    if (effEl) effEl.textContent = `0 noté(s) / ${students.length} élève(s)`;
    if (maxEl) maxEl.textContent = "--";
    if (maxStudentEl) maxStudentEl.textContent = "-";
    if (minEl) minEl.textContent = "--";
    if (minStudentEl) minStudentEl.textContent = "-";
    if (rateEl) rateEl.textContent = "0 %";
    if (ratioEl) ratioEl.textContent = `0 admis sur ${students.length} élève(s)`;

    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">Aucune note saisie pour la classe ${cls} en ${sub} (${trim}).</td></tr>`;
    }
    return;
  }

  // Tri par moyenne décroissante
  withGrades.sort((a, b) => b.moy - a.moy);

  const sumMoy = withGrades.reduce((sum, item) => sum + item.moy, 0);
  const classAvg = sumMoy / withGrades.length;
  const highest = withGrades[0];
  const lowest = withGrades[withGrades.length - 1];
  const admitted = withGrades.filter(x => x.moy >= 10).length;
  const successRate = (admitted / withGrades.length) * 100;

  if (avgEl) avgEl.textContent = classAvg.toFixed(2).replace('.', ',');
  if (effEl) effEl.textContent = `${withGrades.length} noté(s) sur ${students.length} élève(s)`;
  if (maxEl) maxEl.textContent = highest.moy.toFixed(2).replace('.', ',');
  if (maxStudentEl) maxStudentEl.textContent = `${highest.student.lastName} ${highest.student.firstName}`;
  if (minEl) minEl.textContent = lowest.moy.toFixed(2).replace('.', ',');
  if (minStudentEl) minStudentEl.textContent = `${lowest.student.lastName} ${lowest.student.firstName}`;
  if (rateEl) rateEl.textContent = `${successRate.toFixed(1)} %`;
  if (ratioEl) ratioEl.textContent = `${admitted} admis sur ${withGrades.length} noté(s)`;

  // Tableau détaillé du classement
  if (tbody) {
    evaluatedList.sort((a, b) => {
      if (a.hasGrade && !b.hasGrade) return -1;
      if (!a.hasGrade && b.hasGrade) return 1;
      return (b.moy || 0) - (a.moy || 0);
    });

    const allEvaluatedMoys = evaluatedList.filter(it => it.hasGrade && it.moy !== null).map(it => it.moy);

    tbody.innerHTML = evaluatedList.map((item) => {
      const s = item.student;
      const rank = item.hasGrade && item.moy !== null ? computeSchoolRank(item.moy, allEvaluatedMoys) : "-";
      const intStr = item.interro !== null ? item.interro.toFixed(2).replace('.', ',') : "-";
      const devStr = item.devoir !== null ? item.devoir.toFixed(2).replace('.', ',') : "-";
      const compStr = item.compo !== null ? item.compo.toFixed(2).replace('.', ',') : "-";
      const moyStr = item.moy !== null ? item.moy.toFixed(2).replace('.', ',') : "-";
      const app = item.moy !== null ? suggestAppreciation(item.moy) : "-";
      const moyColor = item.moy !== null ? (item.moy >= 10 ? "text-success bold" : "text-danger bold") : "";

      return `
        <tr>
          <td><strong>${rank}</strong></td>
          <td><strong>${s.matricule}</strong></td>
          <td><strong>${s.lastName}</strong> ${s.firstName}</td>
          <td>${intStr}</td>
          <td>${devStr}</td>
          <td>${compStr}</td>
          <td class="${moyColor}">${moyStr}</td>
          <td><span class="badge ${item.moy >= 10 ? 'badge-success' : item.moy !== null ? 'badge-danger' : 'badge-secondary'}">${app}</span></td>
        </tr>
      `;
    }).join("");
  }
}

function renderAllTables() {
  renderStudentsTable();
  renderTeachersTable();
  renderClassesAndSubjectsTables();
  renderAnnouncements();
  renderAdminGradesView();
  renderAttendanceTable();
}

// ==========================================================
// JOURNAL DES ACTIVITÉS
// ==========================================================
const ACTIVITY_LOGS_KEY = "riviera_activity_logs_v1";

function getStoredActivityLogs() {
  try {
    return JSON.parse(localStorage.getItem(ACTIVITY_LOGS_KEY) || "[]");
  } catch (e) {
    return [];
  }
}

async function logActivity(category, action, entityType, entityLabel, oldValue = null, newValue = null) {
  const entry = {
    id: Date.now() + Math.random(),
    user_name: APP_STATE.currentUser?.name || "Système",
    user_role: APP_STATE.currentUser?.role || "system",
    category,
    action,
    entity_type: entityType,
    entity_label: entityLabel,
    old_value: oldValue !== null && oldValue !== undefined ? String(oldValue) : null,
    new_value: newValue !== null && newValue !== undefined ? String(newValue) : null,
    school_year: APP_STATE.academicYear,
    created_at: new Date().toISOString()
  };

  const logs = getStoredActivityLogs();
  logs.unshift(entry);
  try {
    localStorage.setItem(ACTIVITY_LOGS_KEY, JSON.stringify(logs.slice(0, 400)));
  } catch (e) {}

  if (db && navigator.onLine && APP_STATE.currentUser) {
    try {
      await db.from("activity_logs").insert([{
        user_id: APP_STATE.currentUser.authUserId || null,
        user_name: entry.user_name,
        user_role: entry.user_role,
        category: entry.category,
        action: entry.action,
        entity_type: entry.entity_type,
        entity_label: entry.entity_label,
        old_value: entry.old_value,
        new_value: entry.new_value,
        school_year: entry.school_year
      }]);
    } catch (e) {}
  }

  renderActivityLog();
}

function setupActivityLog() {
  document.getElementById("activity-log-search")?.addEventListener("input", renderActivityLog);
  document.getElementById("activity-log-filter-type")?.addEventListener("change", renderActivityLog);
  document.getElementById("btn-refresh-activity-log")?.addEventListener("click", async () => {
    if (db && navigator.onLine && APP_STATE.currentUser?.role === "admin") {
      try {
        const { data, error } = await db.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(250);
        if (!error && Array.isArray(data)) {
          localStorage.setItem(ACTIVITY_LOGS_KEY, JSON.stringify(data));
        }
      } catch (e) {}
    }
    renderActivityLog();
  });
}

function renderActivityLog() {
  const tbody = document.getElementById("activity-log-tbody");
  if (!tbody) return;
  const search = (document.getElementById("activity-log-search")?.value || "").toLowerCase().trim();
  const cat = document.getElementById("activity-log-filter-type")?.value || "";
  const logs = getStoredActivityLogs().filter(item => {
    if (cat && item.category !== cat) return false;
    const text = `${item.user_name} ${item.action} ${item.entity_label} ${item.old_value || ""} ${item.new_value || ""}`.toLowerCase();
    return !search || text.includes(search);
  });

  tbody.innerHTML = logs.slice(0, 150).map(item => `
    <tr>
      <td>${new Date(item.created_at).toLocaleString("fr-FR")}</td>
      <td><strong>${escapeHTML(item.user_name)}</strong> <small class="text-muted">(${escapeHTML(item.user_role)})</small></td>
      <td><span class="badge badge-secondary">${escapeHTML(item.action)}</span></td>
      <td>${escapeHTML(item.entity_type)} : <strong>${escapeHTML(item.entity_label)}</strong></td>
      <td>${escapeHTML(item.old_value || "—")}</td>
      <td>${escapeHTML(item.new_value || "—")}</td>
    </tr>
  `).join("") || `<tr><td colspan="6" class="text-center text-muted">Aucune activité enregistrée.</td></tr>`;
}

// ==========================================================
// GESTION DES ANNÉES SCOLAIRES
// ==========================================================
const SCHOOL_YEARS_KEY = "riviera_school_years_v1";

function getStoredSchoolYears() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SCHOOL_YEARS_KEY) || "null");
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch (e) {}
  return [{ label: APP_STATE.academicYear || "2026-2027", is_active: true, is_closed: false }];
}

function saveStoredSchoolYears(list) {
  try { localStorage.setItem(SCHOOL_YEARS_KEY, JSON.stringify(list)); } catch (e) {}
}

async function setupSchoolYearsManagement() {
  const consultSel = document.getElementById("school-year-consult-select");
  const createBtn = document.getElementById("btn-create-school-year");
  const newLabelInput = document.getElementById("school-year-new-label");
  const loadTransBtn = document.getElementById("btn-load-year-transition");
  const applyTransBtn = document.getElementById("btn-apply-year-transition");

  if (db && navigator.onLine) {
    try {
      const { data, error } = await db.from("school_years").select("*").order("label", { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        saveStoredSchoolYears(data);
        const active = data.find(y => y.is_active) || data[0];
        if (active?.label) APP_STATE.academicYear = active.label;
      }
    } catch (e) {}
  }

  consultSel?.addEventListener("change", () => {
    const chosen = consultSel.value;
    if (!chosen) return;
    APP_STATE.academicYear = chosen;
    applyAcademicYearFilter();
    const badge = document.getElementById("topbar-school-year");
    if (badge) badge.textContent = chosen;
    renderSchoolYearsTable();
    renderAdminStats();
    refreshUI();
  });

  createBtn?.addEventListener("click", async () => {
    if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
    const label = (newLabelInput?.value || "").trim();
    if (!/^\d{4}-\d{4}$/.test(label)) {
      return alert("Format invalide. Utilisez le format AAAA-AAAA (ex: 2027-2028).");
    }
    const years = getStoredSchoolYears();
    if (years.some(y => y.label === label)) return alert(`L'année scolaire ${label} existe déjà.`);

    const newYear = { label, is_active: false, is_closed: false, created_at: new Date().toISOString() };
    if (db && navigator.onLine) {
      try {
        await db.from("school_years").insert([{ label, is_active: false, is_closed: false }]);
      } catch (e) {}
    }
    years.unshift(newYear);
    saveStoredSchoolYears(years);
    if (newLabelInput) newLabelInput.value = "";
    logActivity("ANNEE", "Création année scolaire", "Année scolaire", label, null, "Ouverte");
    renderSchoolYearsTable();
  });

  loadTransBtn?.addEventListener("click", loadYearTransitionRoster);
  applyTransBtn?.addEventListener("click", applyYearTransition);
  document.getElementById("btn-close-student-history")?.addEventListener("click", () => {
    document.getElementById("modal-student-history")?.classList.add("d-none");
  });

  renderSchoolYearsTable();
}

function suggestNextClass(currentClass) {
  const map = { "6e": "5e", "5e": "4e", "4e": "3e", "6ème": "5e", "5ème": "4e", "4ème": "3e" };
  if (map[currentClass]) return map[currentClass];
  const idx = APP_STATE.classes.indexOf(currentClass);
  if (idx >= 0 && idx + 1 < APP_STATE.classes.length) return APP_STATE.classes[idx + 1];
  return currentClass;
}

function loadYearTransitionRoster() {
  const sourceYear = document.getElementById("transition-source-year")?.value;
  const targetYear = document.getElementById("transition-target-year")?.value;
  const tbody = document.getElementById("year-transition-tbody");
  const applyBtn = document.getElementById("btn-apply-year-transition");
  const statusEl = document.getElementById("year-transition-status");
  if (!tbody || !sourceYear || !targetYear) return;
  if (sourceYear === targetYear) {
    return alert("L'année source et l'année cible doivent être différentes.");
  }
  if (isCurrentYearClosed(targetYear)) {
    return alert(`L'année cible ${targetYear} est clôturée.`);
  }

  const sourceStudents = getStudentsForSchoolYear(sourceYear);
  if (!sourceStudents.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">Aucun élève trouvé pour l'année ${escapeHTML(sourceYear)}.</td></tr>`;
    if (applyBtn) applyBtn.disabled = true;
    return;
  }

  const classesList = APP_STATE.classes.length ? APP_STATE.classes : ["6e", "5e", "4e", "3e"];
  tbody.innerHTML = sourceStudents.map(s => {
    const nextCls = suggestNextClass(s.class);
    const opts = classesList.includes(nextCls) ? classesList : [...classesList, nextCls];
    return `
      <tr class="year-transition-row" data-matricule="${escapeHTML(s.matricule)}" data-old-class="${escapeHTML(s.class)}">
        <td><strong>${escapeHTML(s.matricule)}</strong></td>
        <td><strong>${escapeHTML(s.lastName)}</strong> ${escapeHTML(s.firstName)}</td>
        <td><span class="badge badge-secondary">${escapeHTML(s.class)}</span></td>
        <td>
          <select class="input-inline-table transition-decision-select" onchange="onTransitionDecisionChange(this)">
            <option value="PASS" selected>Passe en classe supérieure</option>
            <option value="REPEAT">Redouble</option>
            <option value="LEAVE">Départ / Sortie</option>
          </select>
        </td>
        <td>
          <select class="input-inline-table transition-target-class">
            ${opts.map(c => `<option value="${escapeHTML(c)}" ${c === nextCls ? "selected" : ""}>${escapeHTML(c)}</option>`).join("")}
          </select>
        </td>
      </tr>
    `;
  }).join("");

  if (applyBtn) applyBtn.disabled = false;
  if (statusEl) statusEl.textContent = `${sourceStudents.length} élève(s) chargé(s) depuis ${sourceYear} vers ${targetYear}. Ajustez les passages, redoublements ou départs puis validez.`;
}

window.onTransitionDecisionChange = function(selectEl) {
  const row = selectEl.closest(".year-transition-row");
  const classSel = row?.querySelector(".transition-target-class");
  if (!row || !classSel) return;
  const oldClass = row.dataset.oldClass || "6e";
  if (selectEl.value === "REPEAT") {
    classSel.disabled = false;
    classSel.value = oldClass;
  } else if (selectEl.value === "LEAVE") {
    classSel.disabled = true;
  } else {
    classSel.disabled = false;
    classSel.value = suggestNextClass(oldClass);
  }
};

async function applyYearTransition() {
  if (APP_STATE.currentUser?.role !== "admin") return alert("Action réservée à la Direction.");
  const sourceYear = document.getElementById("transition-source-year")?.value;
  const targetYear = document.getElementById("transition-target-year")?.value;
  const rows = Array.from(document.querySelectorAll(".year-transition-row"));
  const statusEl = document.getElementById("year-transition-status");
  if (!rows.length || !sourceYear || !targetYear || sourceYear === targetYear) return;
  if (isCurrentYearClosed(targetYear)) return alert(`⛔ L'année cible ${targetYear} est clôturée.`);
  if (!confirm(`Confirmez-vous la transition de ${rows.length} élève(s) de ${sourceYear} vers ${targetYear} ? Les anciennes inscriptions et notes restent préservées.`)) return;

  const sourceStudents = getStudentsForSchoolYear(sourceYear);
  const newEnrollments = [];
  let passed = 0, repeated = 0, left = 0;

  rows.forEach(row => {
    const mat = row.dataset.matricule;
    const src = sourceStudents.find(s => s.matricule === mat);
    if (!src) return;
    const decision = row.querySelector(".transition-decision-select")?.value || "PASS";
    const targetCls = row.querySelector(".transition-target-class")?.value || src.class;

    if (decision === "LEAVE") {
      left++;
      newEnrollments.push({
        matricule: src.matricule,
        last_name: src.lastName,
        first_name: src.firstName,
        gender: src.sex || "",
        dob: src.dob || "",
        pob: src.pob || "",
        class_name: src.class,
        school_year: targetYear,
        status: "Parti",
        counsel_decision: "Départ enregistré",
        previous_class: src.class,
        is_archived: true
      });
      return;
    }

    if (decision === "REPEAT") repeated++;
    else passed++;

    newEnrollments.push({
      matricule: src.matricule,
      last_name: src.lastName,
      first_name: src.firstName,
      gender: src.sex || "",
      dob: src.dob || "",
      pob: src.pob || "",
      class_name: targetCls,
      school_year: targetYear,
      status: decision === "REPEAT" ? "Redoublant" : "Passant",
      counsel_decision: decision === "REPEAT" ? "Redouble" : "Admis(e)",
      previous_class: src.class,
      is_archived: false
    });
  });

  if (db && navigator.onLine) {
    try {
      const { error } = await db.from("student_enrollments").upsert(newEnrollments, { onConflict: "matricule,school_year" });
      if (error && !/does not exist/i.test(error.message || "")) {
        return alert("❌ Erreur Supabase lors de la transition : " + error.message);
      }
      // Si l'année cible est l'année active, synchroniser aussi public.students (sans écraser les archives student_enrollments)
      const years = getStoredSchoolYears();
      const targetYearObj = years.find(y => y.label === targetYear);
      if (targetYearObj?.is_active) {
        for (const enr of newEnrollments) {
          await db.from("students").update({
            class_name: enr.class_name,
            status: enr.status,
            counsel_decision: enr.counsel_decision,
            school_year: targetYear
          }).eq("matricule", enr.matricule);
        }
      }
    } catch (e) {}
  }

  newEnrollments.forEach(enr => {
    const mapped = {
      id: Date.now() + Math.random(),
      matricule: enr.matricule,
      lastName: enr.last_name,
      firstName: enr.first_name,
      sex: enr.gender,
      dob: enr.dob,
      pob: enr.pob,
      class: enr.class_name,
      status: enr.status,
      decision: enr.counsel_decision,
      previous_class: enr.previous_class,
      is_archived: enr.is_archived,
      school_year: targetYear
    };
    const idx = APP_STATE._raw.enrollments.findIndex(x => x.matricule === enr.matricule && x.school_year === targetYear);
    if (idx >= 0) APP_STATE._raw.enrollments[idx] = mapped;
    else APP_STATE._raw.enrollments.push(mapped);
  });
  try { localStorage.setItem("riviera_cached_enrollments", JSON.stringify(APP_STATE._raw.enrollments)); } catch (e) {}

  applyAcademicYearFilter();
  renderSchoolYearsTable();
  refreshUI();
  const summary = `${passed} passage(s), ${repeated} redoublement(s), ${left} départ(s)`;
  logActivity("ANNEE", "Transition annuelle", "Année scolaire", `${sourceYear} → ${targetYear}`, null, summary);
  if (statusEl) statusEl.textContent = `✅ Transition enregistrée vers ${targetYear} : ${summary}.`;
  alert(`✅ Transition vers ${targetYear} terminée : ${summary}.`);
}

window.openStudentHistoryModal = function(matricule) {
  const modal = document.getElementById("modal-student-history");
  const title = document.getElementById("student-history-title");
  const tbody = document.getElementById("student-history-tbody");
  if (!modal || !tbody) return;

  const allEnr = (APP_STATE._raw?.enrollments || []).filter(e => e.matricule === matricule);
  const currentStd = APP_STATE.students.find(s => s.matricule === matricule) || (APP_STATE._raw?.students || []).find(s => s.matricule === matricule);
  const fullName = currentStd ? `${currentStd.lastName} ${currentStd.firstName}` : (allEnr[0] ? `${allEnr[0].lastName} ${allEnr[0].firstName}` : matricule);
  if (title) title.textContent = `📚 Parcours scolaire — ${fullName} (${matricule})`;

  const recordsByYear = new Map();
  allEnr.forEach(e => recordsByYear.set(e.school_year, e));
  if (currentStd && !recordsByYear.has(currentStd.school_year || APP_STATE.academicYear)) {
    recordsByYear.set(currentStd.school_year || APP_STATE.academicYear, currentStd);
  }

  const rows = Array.from(recordsByYear.entries()).sort((a, b) => b[0].localeCompare(a[0])).map(([yr, rec]) => {
    const yearGrades = (APP_STATE._raw?.grades || APP_STATE.grades).filter(g => g.student_matricule === matricule && (g.school_year || "2026-2027") === yr);
    const trimAvgs = ["1er Trimestre", "2ème Trimestre", "3ème Trimestre"]
      .map(t => computeStudentTrimAvgForStats(matricule, t, yr))
      .filter(v => v !== null);
    const annualAvg = trimAvgs.length ? (trimAvgs.reduce((a, b) => a + b, 0) / trimAvgs.length).toFixed(2) : "—";
    const absHours = (APP_STATE._raw?.attendance || APP_STATE.attendance)
      .filter(a => a.student_matricule === matricule && (a.school_year || "2026-2027") === yr)
      .reduce((sum, a) => sum + (Number(a.hours) || 0), 0);

    return `
      <tr>
        <td><strong>${escapeHTML(yr)}</strong></td>
        <td><span class="badge badge-secondary">${escapeHTML(rec.class || "—")}</span></td>
        <td><span class="badge ${rec.status === "Parti" ? "badge-danger" : rec.status === "Redoublant" ? "badge-warning" : "badge-success"}">${escapeHTML(rec.status || "Passant")}</span></td>
        <td>${yearGrades.length} note(s)</td>
        <td><strong>${annualAvg}</strong></td>
        <td>${absHours} h</td>
      </tr>
    `;
  });

  tbody.innerHTML = rows.join("") || `<tr><td colspan="6" class="text-center text-muted">Aucun historique disponible pour cet élève.</td></tr>`;
  modal.classList.remove("d-none");
};

window.activateSchoolYear = async function(label) {
  if (APP_STATE.currentUser?.role !== "admin") return;
  const years = getStoredSchoolYears().map(y => ({ ...y, is_active: y.label === label }));
  saveStoredSchoolYears(years);
  APP_STATE.academicYear = label;
  const badge = document.getElementById("topbar-school-year");
  if (badge) badge.textContent = label;
  if (db && navigator.onLine) {
    try {
      await db.from("school_years").update({ is_active: false }).neq("label", label);
      await db.from("school_years").update({ is_active: true }).eq("label", label);
    } catch (e) {}
  }
  logActivity("ANNEE", "Activation année scolaire", "Année scolaire", label, null, "Active");
  renderSchoolYearsTable();
  refreshUI();
};

window.toggleSchoolYearClosed = async function(label) {
  if (APP_STATE.currentUser?.role !== "admin") return;
  const years = getStoredSchoolYears();
  const target = years.find(y => y.label === label);
  if (!target) return;
  const nextClosed = !target.is_closed;
  if (!confirm(nextClosed
    ? `⚠️ Clôturer et archiver l'année ${label} ? Les données (élèves, notes, bulletins, paiements) seront préservées en lecture seule.`
    : `Ré-ouvrir l'année scolaire ${label} ?`)) {
    return;
  }
  target.is_closed = nextClosed;
  saveStoredSchoolYears(years);
  if (db && navigator.onLine) {
    try {
      await db.from("school_years").update({ is_closed: nextClosed, closed_at: nextClosed ? new Date().toISOString() : null }).eq("label", label);
    } catch (e) {}
  }
  logActivity("ANNEE", nextClosed ? "Clôture année scolaire" : "Réouverture année scolaire", "Année scolaire", label, nextClosed ? "Ouverte" : "Clôturée", nextClosed ? "Clôturée" : "Ouverte");
  renderSchoolYearsTable();
};

function renderSchoolYearsTable() {
  const tbody = document.getElementById("school-years-tbody");
  const consultSel = document.getElementById("school-year-consult-select");
  const srcSel = document.getElementById("transition-source-year");
  const tgtSel = document.getElementById("transition-target-year");
  const statusBanner = document.getElementById("school-year-status-banner");
  const topBadge = document.getElementById("topbar-school-year");
  const years = getStoredSchoolYears().sort((a, b) => b.label.localeCompare(a.label));

  if (topBadge) topBadge.textContent = APP_STATE.academicYear;
  if (consultSel) {
    consultSel.innerHTML = years.map(y => `<option value="${escapeHTML(y.label)}">${escapeHTML(y.label)}${y.is_active ? " (Active)" : ""}${y.is_closed ? " — Archivée" : ""}</option>`).join("");
    consultSel.value = APP_STATE.academicYear;
  }
  [srcSel, tgtSel].forEach((sel, idx) => {
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = years.map(y => `<option value="${escapeHTML(y.label)}">${escapeHTML(y.label)}</option>`).join("");
    if (prev && years.some(y => y.label === prev)) sel.value = prev;
    else if (years[idx]) sel.value = years[idx].label;
  });

  const currentObj = years.find(y => y.label === APP_STATE.academicYear);
  if (statusBanner) {
    statusBanner.textContent = currentObj?.is_closed
      ? `🔒 Vous consultez l'archive de l'année scolaire ${APP_STATE.academicYear} (lecture seule).`
      : `📆 Année consultée : ${APP_STATE.academicYear} (${currentObj?.is_active ? "année active" : "ouverte"}).`;
  }

  if (!tbody) return;
  tbody.innerHTML = years.map(y => {
    const stdCount = getStudentsForSchoolYear(y.label).length;
    const grdCount = (APP_STATE._raw?.grades?.length ? APP_STATE._raw.grades : APP_STATE.grades).filter(g => (g.school_year || "2026-2027") === y.label).length;
    return `
      <tr>
        <td><strong>${escapeHTML(y.label)}</strong></td>
        <td>
          ${y.is_active ? `<span class="badge badge-success">Active</span>` : ""}
          ${y.is_closed ? `<span class="badge badge-danger">Clôturée / Archivée</span>` : `<span class="badge badge-secondary">Ouverte</span>`}
        </td>
        <td>${stdCount}</td>
        <td>${grdCount}</td>
        <td style="white-space: nowrap;">
          ${!y.is_active ? `<button type="button" class="btn btn-sm btn-primary" onclick="activateSchoolYear('${escapeHTML(y.label)}')">Activer</button>` : ""}
          <button type="button" class="btn btn-sm btn-outline-danger" onclick="toggleSchoolYearClosed('${escapeHTML(y.label)}')">${y.is_closed ? "🔓 Ré-ouvrir" : "🔒 Clôturer"}</button>
        </td>
      </tr>
    `;
  }).join("");
}

// ==========================================================
// STATISTIQUES SCOLAIRES (DIRECTION)
// ==========================================================
function setupAdminStats() {
  ["admin-stats-year", "admin-stats-trimester", "admin-stats-class"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", renderAdminStats);
  });
}

function computeStudentTrimAvgForStats(matricule, trimester, schoolYear) {
  const sourceGrades = APP_STATE._raw?.grades?.length ? APP_STATE._raw.grades : APP_STATE.grades;
  const sGrades = sourceGrades.filter(g =>
    g.student_matricule === matricule &&
    g.trimester === trimester &&
    (g.school_year || "2026-2027") === schoolYear
  );
  if (!sGrades.length) return null;
  let pts = 0;
  let cfs = 0;
  sGrades.forEach(g => {
    const sub = APP_STATE.subjects.find(s => s.name === g.subject_name);
    const coef = Number(g.coef) > 0 ? Number(g.coef) : (sub ? Number(sub.coef) : 0);
    const moy = Number(g.moy_gene);
    if (coef > 0 && Number.isFinite(moy)) {
      pts += moy * coef;
      cfs += coef;
    }
  });
  return cfs > 0 ? pts / cfs : null;
}

function renderAdminStats() {
  const yearSel = document.getElementById("admin-stats-year");
  const trimSel = document.getElementById("admin-stats-trimester");
  const classSel = document.getElementById("admin-stats-class");
  if (!yearSel || !trimSel || !classSel) return;

  const years = getStoredSchoolYears().map(y => y.label);
  const prevYear = yearSel.value || APP_STATE.academicYear;
  yearSel.innerHTML = years.map(y => `<option value="${escapeHTML(y)}">${escapeHTML(y)}</option>`).join("");
  yearSel.value = years.includes(prevYear) ? prevYear : APP_STATE.academicYear;

  const prevClass = classSel.value;
  classSel.innerHTML = `<option value="">Toutes les classes</option>` +
    APP_STATE.classes.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  if (prevClass && APP_STATE.classes.includes(prevClass)) classSel.value = prevClass;

  const schoolYear = yearSel.value || APP_STATE.academicYear;
  const trimester = trimSel.value || APP_STATE.currentTrimester;
  const filterClass = classSel.value || "";
  const threshold = Number(document.getElementById("merit-pass-threshold")?.value) || 10;

  const getStudentPeriodAvg = (matricule) => {
    if (trimester !== "ANNUEL") return computeStudentTrimAvgForStats(matricule, trimester, schoolYear);
    const trimAvgs = ["1er Trimestre", "2ème Trimestre", "3ème Trimestre"]
      .map(t => computeStudentTrimAvgForStats(matricule, t, schoolYear))
      .filter(v => v !== null);
    return trimAvgs.length ? trimAvgs.reduce((a, b) => a + b, 0) / trimAvgs.length : null;
  };

  const targetStudents = getStudentsForSchoolYear(schoolYear).filter(s =>
    !filterClass || s.class === filterClass
  );
  const evaluated = targetStudents
    .map(s => ({ student: s, avg: getStudentPeriodAvg(s.matricule) }))
    .filter(item => item.avg !== null);

  const admitted = evaluated.filter(i => i.avg >= threshold).length;
  const failed = evaluated.length - admitted;
  const globalAvg = evaluated.length ? evaluated.reduce((sum, i) => sum + i.avg, 0) / evaluated.length : null;
  const passRate = evaluated.length ? (admitted / evaluated.length) * 100 : 0;

  document.getElementById("admin-stat-global-avg").textContent = globalAvg !== null ? `${globalAvg.toFixed(2)} / 20` : "--";
  document.getElementById("admin-stat-evaluated-count").textContent = `${evaluated.length} élève(s) évalué(s) sur ${targetStudents.length}`;
  document.getElementById("admin-stat-pass-rate").textContent = `${passRate.toFixed(1)} %`;
  document.getElementById("admin-stat-threshold-label").textContent = `Seuil ≥ ${threshold}/20`;
  document.getElementById("admin-stat-admitted-count").textContent = String(admitted);
  document.getElementById("admin-stat-failed-count").textContent = String(failed);

  const classesTbody = document.getElementById("admin-stats-classes-tbody");
  if (classesTbody) {
    const classList = filterClass ? [filterClass] : APP_STATE.classes;
    classesTbody.innerHTML = classList.map(cls => {
      const stds = getStudentsForSchoolYear(schoolYear).filter(s => s.class === cls);
      const evals = stds.map(s => getStudentPeriodAvg(s.matricule)).filter(v => v !== null);
      const adm = evals.filter(v => v >= threshold).length;
      const ech = evals.length - adm;
      const moy = evals.length ? evals.reduce((a, b) => a + b, 0) / evals.length : null;
      const rate = evals.length ? (adm / evals.length) * 100 : 0;
      return `
        <tr>
          <td><strong>${escapeHTML(cls)}</strong></td>
          <td>${evals.length} / ${stds.length}</td>
          <td><strong>${moy !== null ? moy.toFixed(2) : "—"}</strong></td>
          <td class="text-success">${adm}</td>
          <td class="text-danger">${ech}</td>
          <td>
            <strong>${rate.toFixed(1)} %</strong>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width: ${Math.min(100, rate).toFixed(1)}%;"></div></div>
          </td>
        </tr>
      `;
    }).join("") || `<tr><td colspan="6" class="text-center text-muted">Aucune classe.</td></tr>`;
  }

  const evoTbody = document.getElementById("admin-stats-evolution-tbody");
  if (evoTbody) {
    evoTbody.innerHTML = ["1er Trimestre", "2ème Trimestre", "3ème Trimestre"].map(tName => {
      const evals = targetStudents.map(s => computeStudentTrimAvgForStats(s.matricule, tName, schoolYear)).filter(v => v !== null);
      const adm = evals.filter(v => v >= threshold).length;
      const ech = evals.length - adm;
      const moy = evals.length ? evals.reduce((a, b) => a + b, 0) / evals.length : null;
      const rate = evals.length ? (adm / evals.length) * 100 : 0;
      return `
        <tr>
          <td><strong>${escapeHTML(tName)}</strong></td>
          <td>${evals.length}</td>
          <td><strong>${moy !== null ? moy.toFixed(2) : "—"}</strong></td>
          <td class="text-success">${adm}</td>
          <td class="text-danger">${ech}</td>
          <td>
            <strong>${rate.toFixed(1)} %</strong>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width: ${Math.min(100, rate).toFixed(1)}%;"></div></div>
          </td>
        </tr>
      `;
    }).join("");
  }
}

// ==========================================================
// SERVICE WORKER PWA
// ==========================================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("✅ PWA Riviera II : Prêt"))
      .catch((err) => console.warn("Erreur PWA :", err));
  });
}
