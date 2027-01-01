import { useRef, useState } from "react";
import { courses } from "./catalog";
import { demoAssessment } from "./demoAssessment";

export default function DemoAssessment({ openLesson }) {
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef(null);
  const review = useRef(null);
  const count = Object.keys(answers).length;
  const score = demoAssessment.filter(q => answers[q.id] === q.answer).length;
  const reset = () => {
    setAnswers({});
    setSubmitted(false);
    heading.current?.focus();
  };
  const submit = (event) => {
    event.preventDefault();
    if (submitted || count !== demoAssessment.length) return;
    setSubmitted(true);
    // The live score and review region always exist; focusing it announces the result.
    review.current?.focus();
  };
  return <section className="ad-assessment" aria-labelledby="demo-assessment-title">
    <p className="ad-eyebrow">PRACTICE ASSESSMENT</p>
    <h2 id="demo-assessment-title" ref={heading} tabIndex={-1}>Check what you know</h2>
    <p>Six real-world scenarios across all three starter tracks. Review the reasoning and revisit any missed lesson. This score is for practice only.</p>
    {!started && <button className="al-button" type="button" onClick={()=>{setStarted(true);heading.current?.focus();}}>Start assessment</button>}
    {started && <div className="ad-assessment-progress"><span aria-live="polite">{count} of {demoAssessment.length} answered</span><progress aria-label="Assessment questions answered" value={count} max={demoAssessment.length} /></div>}
    {started && !submitted && <form onSubmit={submit}>
      {demoAssessment.map((q,i)=><fieldset key={q.id} className="ad-assessment-question">
        <legend>{i+1}. {q.question}</legend>
        {q.options.map((option,j)=><label key={option} className={answers[q.id]===j?"ad-assessment-choice selected":"ad-assessment-choice"}><input type="radio" name={q.id} checked={answers[q.id]===j} onChange={()=>setAnswers(prev=>({...prev,[q.id]:j}))}/><span>{option}</span></label>)}
      </fieldset>)}
      <button className="al-button" type="submit" disabled={count!==demoAssessment.length}>Check assessment</button>
    </form>}
    <div ref={review} tabIndex={-1} aria-live="polite" className="ad-assessment-review">
      {submitted && <><h3>Practice score: {score}/{demoAssessment.length}</h3>
        <p>{score===demoAssessment.length?"All scenarios matched. Try again to reinforce your understanding.":"Review the missed scenarios before trying again."}</p>
        {demoAssessment.map((q,i)=>{
          const course = courses.find(c=>c.id===q.courseId);
          const index = course?.lessons.findIndex(l=>l.id===q.lessonId) ?? -1;
          const correct = answers[q.id]===q.answer;
          return <article key={q.id} className="ad-assessment-result"><h4>{i+1}. {correct?"Correct":"Needs review"}</h4><p>{q.question}</p><p><strong>Your answer:</strong> {q.options[answers[q.id]]}</p>{!correct&&<p><strong>Correct answer:</strong> {q.options[q.answer]}</p>}<p>{q.explanation}</p>{!correct&&index>=0&&<button className="al-button al-outline" type="button" onClick={()=>openLesson(course.id,index,true)}>Review {course.lessons[index].title}</button>}</article>;
        })}
        <button type="button" className="al-button" onClick={reset}>Try assessment again</button></>}
    </div>
  </section>;
}
