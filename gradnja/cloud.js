import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config.js";

const TABLES = ["phases", "invoices", "offers", "documents", "contacts", "diary", "files", "plans"];
let hooks = null;
let client = null;
let user = null;
let timer = 0;
let running = false;
let again = false;
let configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export function isConfigured() { return configured; }
export function currentUser() { return user; }

export function configureCloud(api) { hooks = api; }

export function queueCloud() {
  if (!configured || !client || !user) return;
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow().catch(error => fail(error)); }, 400);
}

export async function startCloud() {
  if (!configured) {
    status("Samo v telefonu", "local");
    return;
  }
  try {
    const { createClient } = await import("./vendor/supabase.js");
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
    });
    client.auth.onAuthStateChange((event, session) => {
      user = session?.user || null;
      if (event === "SIGNED_OUT") status("Ni prijavljen", "signedout");
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED")) queueCloud();
    });
    const { data } = await client.auth.getSession();
    user = data.session?.user || null;
    if (!navigator.onLine) { status("Brez povezave", "offline"); return; }
    if (!user) { status("Ni prijavljen", "signedout"); return; }
    await syncNow();
  } catch (error) {
    console.error(error);
    status("Napaka pri sinhronizaciji", "error");
  }
  window.addEventListener("online", () => queueCloud());
  window.addEventListener("offline", () => status("Brez povezave", "offline"));
}

export async function signInGoogle() {
  if (!client) return { error: "Oblak še ni nastavljen." };
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: appUrl() }
  });
  if (error) return { error: "Google prijava ni uspela. Preveri, da je ponudnik vključen, ali uporabi e-pošto." };
  return {};
}

export async function signInEmail(email) {
  if (!client) return { error: "Oblak še ni nastavljen." };
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: appUrl() }
  });
  if (error) return { error: "Povezave ni bilo mogoče poslati. Preveri naslov." };
  return {};
}

export async function signOutCloud() {
  if (!client) return;
  await client.auth.signOut();
  user = null;
  status("Ni prijavljen", "signedout");
  hooks?.refresh?.();
}

function appUrl() {
  return new URL("./", location.href).href;
}
function status(text, kind) { hooks?.status?.(text, kind); }
function fail(error) {
  console.error(error);
  if (!navigator.onLine) status("Brez povezave", "offline");
  else status("Napaka pri sinhronizaciji", "error");
}
function time(value) { const n = Date.parse(value || ""); return Number.isFinite(n) ? n : 0; }
function payloadOf(record) {
  const copy = Object.assign({}, record);
  delete copy.blob;
  delete copy.dirty;
  delete copy.updated_at;
  return copy;
}

async function syncNow() {
  if (!client || !user) return;
  if (!navigator.onLine) { status("Brez povezave", "offline"); return; }
  if (running) { again = true; return; }
  running = true;
  status("Shranjujem…", "syncing");
  try {
    const { data: remoteProjects, error } = await client.from("projects").select("id").limit(1);
    if (error) throw error;
    if (!remoteProjects?.length && hooks.data().project) await markAllDirty();
    await pullAll();
    await pushAll();
    status("Shranjeno v oblak", "saved");
  } catch (error) {
    fail(error);
  } finally {
    running = false;
    if (again) { again = false; queueCloud(); }
  }
}

async function markAllDirty() {
  const now = new Date().toISOString();
  const data = hooks.data();
  if (data.project) {
    data.project.updated_at = now;
    data.project.dirty = true;
    await hooks.put("meta", data.project);
  }
  for (const store of TABLES) {
    for (const row of data[store] || []) {
      row.updated_at = now;
      row.dirty = true;
      await hooks.put(store, row);
    }
  }
}

async function pullAll() {
  await pullTable("projects", "meta");
  for (const store of TABLES) await pullTable(store, store);
  hooks.refresh?.();
}

async function pullTable(table, store) {
  const { data: rows, error } = await client.from(table).select("id,payload,updated_at,deleted_at");
  if (error) throw error;
  const data = hooks.data();
  for (const row of rows || []) {
    const local = store === "meta" ? (data.project && data.project.id === row.id ? data.project : null) : (data[store] || []).find(item => item.id === row.id);
    if (local?.dirty) continue;
    if (row.deleted_at) {
      if (store === "meta") {
        if (local && !local.dirty) {
          data.project = null;
          await hooks.drop("meta", "project");
        }
      } else if (local) await hooks.remove(store, row.id, { remote: true });
      continue;
    }
    if (local && time(local.updated_at) >= time(row.updated_at)) continue;
    const record = Object.assign({}, row.payload || {}, { id: row.id, updated_at: row.updated_at, dirty: false });
    if (store === "files") {
      if (local?.blob) record.blob = local.blob;
      else {
        const blob = await downloadFile(row.id);
        if (blob) record.blob = blob;
      }
    }
    if (store === "meta") {
      data.project = record;
      await hooks.put("meta", record);
    } else {
      await hooks.save(store, record, { remote: true });
    }
  }
}

async function pushAll() {
  const data = hooks.data();
  if (data.project?.dirty) {
    await upsert("projects", data.project.id || "project", data.project, null);
    data.project.dirty = false;
    await hooks.put("meta", data.project);
  }
  for (const store of TABLES) {
    for (const row of [...(data[store] || [])]) {
      if (!row.dirty) continue;
      if (store === "files" && row.blob) await uploadFile(row);
      await upsert(store, row.id, row, null);
      row.dirty = false;
      await hooks.put(store, row);
    }
  }
  const tombs = await hooks.tombs();
  for (const tomb of tombs) {
    const table = tomb.store === "meta" ? "projects" : tomb.store;
    await upsert(table, tomb.rowId, { id: tomb.rowId, updated_at: tomb.updated_at }, tomb.updated_at);
    await hooks.drop("tombstones", tomb.id);
  }
}

async function upsert(table, id, record, deletedAt) {
  const { error } = await client.from(table).upsert({
    id,
    user_id: user.id,
    payload: deletedAt ? {} : payloadOf(record),
    updated_at: record.updated_at || new Date().toISOString(),
    deleted_at: deletedAt
  }, { onConflict: "user_id,id" });
  if (error) throw error;
}

async function uploadFile(file) {
  const path = user.id + "/" + file.id;
  const { error } = await client.storage.from("gradnja-files").upload(path, file.blob, {
    upsert: true,
    contentType: file.mime || "application/octet-stream"
  });
  if (error) throw error;
}

async function downloadFile(id) {
  const { data, error } = await client.storage.from("gradnja-files").download(user.id + "/" + id);
  if (error || !data) return null;
  return data;
}
