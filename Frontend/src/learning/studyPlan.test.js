import { studyPlan, learningSummary } from "./studyPlan";
import { courses } from "./catalog";

test("stable old progress keys, unique authored IDs and all new lessons",()=>{
  expect(courses.map(c=>c.lessons.slice(0,3).map(l=>l.answer))).toEqual([[0,1,2],[1,0,2],[0,1,2]]);
  expect(new Set(courses.flatMap(c=>c.lessons.map(l=>l.id))).size).toBe(12);
  expect(learningSummary({"linux-devops-0":true,"fake-0":true,"web-development-0":"true"})).toEqual({done:1,total:12,finished:0,started:1});
});
test("plan respects goal, budget, prerequisites, completion and invalid selections",()=>{
  const p={"linux-devops-0":true,"linux-devops-1":true,"linux-devops-2":true};
  expect(studyPlan(p,"DevOps",5)).toEqual([]);
  expect(studyPlan(p,"DevOps",10).map(x=>x.lessonId)).toEqual(["health-check-lab"]);
  expect(studyPlan({},"Data",20).map(x=>x.lessonId)).toEqual(["tables-keys","query-filters","transactions"]);
  expect(studyPlan({},"bogus",10)).toEqual([]);
  expect(studyPlan({},"Any skill",1)).toEqual([]);
  const all=Object.fromEntries(courses.flatMap(c=>c.lessons.map((_,i)=>[c.id+"-"+i,true])));
  expect(studyPlan(all,"Any skill",30)).toEqual([]);
});
