import { useAppStore } from "@/store/useAppStore";

export function logoutNow() {
  const st: any = useAppStore.getState();
  if (typeof st.logout === "function") st.logout();
  else if (typeof st.signOut === "function") st.signOut();
  else if (typeof st.clearUser === "function") st.clearUser();
  else if (typeof st.setUser === "function") st.setUser(null);
  try {
    ["token", "access_token", "verum_token", "jwt"].forEach((k) => localStorage.removeItem(k));
  } catch { /* noop */ }
  window.location.href = "/";
}

export async function deleteAccountNow() {
  const { authApi } = await import("@/api");
  const api: any = authApi as any;
  const fn = api.deleteAccount || api.deleteMe || api.deleteProfile;
  if (typeof fn === "function") await fn.call(api);
  logoutNow();
}
