const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function authHeaders(): Record<string, string> {
  for (const k of ["token", "access_token", "verum_token", "jwt"]) {
    const t = localStorage.getItem(k);
    if (t) return { Authorization: `Bearer ${t.replace(/^"|"$/g, "")}` };
  }
  return {};
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: { ...authHeaders() },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export const feedApi = {
  stack: (stack: string, limit = 5) =>
    get<{ items: any[]; generated_at: string; ai_curated: boolean }>(
      `/api/feed/stack?stack=${encodeURIComponent(stack)}&limit=${limit}`
    ),
  guides: () =>
    get<{ materials: Record<string, any[]>; weak_axes: string[] }>(`/api/feed/guides`),
};
