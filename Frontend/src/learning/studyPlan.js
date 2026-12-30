import { courses } from "./catalog";
import { completed } from "./progress";

export const goals = ["Any skill", "DevOps", "Development", "Data"];
export const budgets = [5, 10, 20, 30];

export function learningSummary(progress) {
  const totals = courses.map(course => ({
    course,
    done: course.lessons.filter((_, index) => completed(progress, course, index)).length,
  }));
  return {
    done: totals.reduce((n, item) => n + item.done, 0),
    total: courses.reduce((n, course) => n + course.lessons.length, 0),
    finished: totals.filter(item => item.done === item.course.lessons.length).length,
    started: totals.filter(item => item.done > 0 && item.done < item.course.lessons.length).length,
  };
}

// Deterministic recommendation: use explicit goal, actual incomplete lessons,
// and an estimated time budget. Never infer ability or claim a learned model.
export function studyPlan(progress, goal, budget) {
  if (!goals.includes(goal) || !budgets.includes(budget)) return [];
  const queues = courses.filter(course => goal === "Any skill" || course.category === goal)
    .map(course => ({
      course,
      remaining: course.lessons.map((lesson, index) => ({lesson,index}))
        .filter(item => !completed(progress, course, item.index)),
      started: course.lessons.some((_, index) => completed(progress, course, index)),
    }));
  const result = [];
  let minutes = budget;
  // Only a course's first incomplete lesson is eligible. Prefer resuming an
  // unfinished course, then authored catalog order. Never skip a prerequisite
  // just because a later lesson is shorter.
  while (minutes > 0) {
    const available = minutes;
    const eligible = queues.filter(q => q.remaining.length && q.remaining[0].lesson.minutes <= available);
    const selected = eligible.find(q => q.started) || eligible[0];
    if (!selected) break;
    const item = selected.remaining.shift();
    result.push({
      courseId: selected.course.id,
      courseTitle: selected.course.title,
      lessonId: item.lesson.id,
      lessonTitle: item.lesson.title,
      index: item.index,
      minutes: item.lesson.minutes,
      reason: selected.started ? "Next unfinished lesson in your course" : "First unfinished lesson in this path",
    });
    selected.started = true;
    minutes -= item.lesson.minutes;
  }
  return result;
}
