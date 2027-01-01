import { courses } from "./catalog";
import { coaching } from "./coaching";

test("every authored lesson has exactly one distinct valid optional practice question", () => {
  const lessons = courses.flatMap(course => course.lessons);
  expect(Object.keys(coaching).sort()).toEqual(lessons.map(lesson=>lesson.id).sort());
  for (const lesson of lessons) {
    const item = coaching[lesson.id];
    expect(item.question).not.toBe(lesson.question);
    expect(item.options).toHaveLength(3);
    expect(new Set(item.options).size).toBe(3);
    expect(Number.isInteger(item.answer)).toBe(true);
    expect(item.options[item.answer]).toBeTruthy();
    expect(item.hint).toBeTruthy();
    expect(item.explanation).toBeTruthy();
  }
});
