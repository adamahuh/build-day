import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };

export async function get(path) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers });
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json();
}

// Fire-and-forget insert (used for logo clicks). Never throws.
export async function post(table, row) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify(row),
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}
