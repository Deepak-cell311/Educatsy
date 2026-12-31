const KEY = "aarohlearn-demo-progress-v1";
export function readProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}
export function completed(progress, course, index) {
  return progress[course.id + "-" + index] === true;
}
export function markComplete(progress, course, index) {
  const next = { ...progress, [course.id + "-" + index]: true };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* in-memory progress still works */
  }
  return next;
}
