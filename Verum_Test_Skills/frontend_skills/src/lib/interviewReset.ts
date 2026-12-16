/* Сброс локального прогресса собеседования при заходе по новой ссылке вакансии.
   Токен, тема и профиль не затрагиваются. */
const SESSION_KEY = /(interview|session|attempt|progress|answers|stage|test_state|test_stack|test_lang|test_level)/i;
const PROTECTED = /(token|auth|jwt|theme|user|profile|cookie|verum_recs)/i;

export function clearInterviewCache() {
  try {
    for (const store of [localStorage, sessionStorage]) {
      const doomed: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && SESSION_KEY.test(k) && !PROTECTED.test(k)) doomed.push(k);
      }
      doomed.forEach((k) => store.removeItem(k));
    }
  } catch { /* noop */ }
}

let lastSlug = "";
function check() {
  const m = window.location.pathname.match(/^\/v\/([^/?#]+)/);
  if (!m || m[1] === lastSlug) return;
  lastSlug = m[1];
  clearInterviewCache();
}

check();
window.addEventListener("popstate", check);
for (const fn of ["pushState", "replaceState"] as const) {
  const orig = history[fn];
  history[fn] = function (this: History, ...args: any[]) {
    const r = orig.apply(this, args as any);
    check();
    return r;
  } as typeof history[typeof fn];
}
