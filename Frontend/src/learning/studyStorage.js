import { courses } from "./catalog";
import { goals, budgets } from "./studyPlan";
const key = "aarohlearn-guest-study-v1";
export const defaultStudy = {goal:"Any skill",minutes:20};
export function validPreferences(value) {
  return goals.includes(value?.goal) && budgets.includes(value?.minutes) ? {goal:value.goal,minutes:value.minutes} : {...defaultStudy};
}
export function validBookmarks(value) {
  if (!Array.isArray(value)) return [];
  const allowed = new Set(courses.flatMap(c=>c.lessons.map((_,i)=>c.id+"-"+i)));
  return [...new Set(value.filter(k=>allowed.has(k)))];
}
export function readStudy() {
  try {
    const data=JSON.parse(localStorage.getItem(key));
    return {preferences:validPreferences(data?.preferences),bookmarks:validBookmarks(data?.bookmarks)};
  } catch { return {preferences:{...defaultStudy},bookmarks:[]}; }
}
export function persistStudy(value) {
  // A failed storage write must not look persistent.
  localStorage.setItem(key,JSON.stringify(value));
  return value;
}
