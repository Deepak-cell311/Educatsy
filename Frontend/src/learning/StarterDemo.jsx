import { useRef, useState } from "react";
import { courses } from "./catalog";
import { retrieveAnswer } from "./assistant";
import PracticeLab from "./PracticeLab";
import ReviewCoach from "./ReviewCoach";
import DemoAssessment from "./DemoAssessment";

// This entry point deliberately does not import the main app, account provider,
// storage helpers or API clients. Everything here lives in React memory.
function DemoLesson({ course, index, done, complete }) {
  const lesson = course.lessons[index];
  const [answer, setAnswer] = useState(null);
  const correct = answer === lesson.answer;
  return (
    <article className="al-lesson-main ad-lesson">
      <p className="ad-eyebrow">LESSON {index+1} OF {course.lessons.length} · {lesson.minutes} MIN</p>
      <h2>{lesson.title}</h2>
      <p className="al-lesson-text">{lesson.text}</p>
      {lesson.lab && <PracticeLab lab={lesson.lab} />}
      <section className="al-quiz" aria-label="Knowledge check">
        <h3>Knowledge check</h3><p>{lesson.question}</p>
        {lesson.options.map((option,i)=><button key={option} type="button" className={answer===i?"ad-selected":""} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{option}</button>)}
        {answer!==null && <p role="status">{correct?"Correct. "+lesson.why:"Not quite. Try the targeted practice below."}</p>}
        {answer!==null && !correct && <ReviewCoach lessonId={lesson.id} />}
      </section>
      <button className="al-button" type="button" disabled={!correct||done} onClick={complete}>{done?"Lesson completed":"Mark demo lesson complete"}</button>
    </article>
  );
}
function DemoAssistant({ openLesson }) {
  const [question,setQuestion]=useState("");
  const [result,setResult]=useState(null);
  const ask=(value)=>{
    if(!value.trim()) return;
    const reply=retrieveAnswer(value);
    const match=reply.link?.match(/^\/learn\/([^?]+)\?lesson=(\d+)$/);
    // General main-app help can describe account capabilities. Never expose a
    // login/contact link in this isolated entry or imply a demo account exists.
    if(match) setResult({...reply,source:{courseId:match[1],index:Number(match[2])-1}});
    else setResult({title:reply.title==="I’m not sure"?"I’m not sure":"Demo help",answer:"This demo contains the three free starter paths. It does not sign in, save account data, accept payments or contact support. Ask a specific lesson topic such as chmod or SQL transactions."});
    setQuestion("");
  };
  return <section className="ad-assistant" aria-label="Demo learning assistant">
    <p className="ad-eyebrow">LOCAL LEARNING ASSISTANT</p>
    <h2>Ask Aaroh Assist</h2>
    <p>Retrieves authored lesson material on your device. No external AI API or saved chat.</p>
    <div className="ad-suggestions">{["What is chmod?", "What is a database transaction?"].map(q=><button key={q} type="button" onClick={()=>ask(q)}>{q}</button>)}</div>
    <form className="ad-question" onSubmit={e=>{e.preventDefault();ask(question);}}>
      <label htmlFor="demo-question">Ask a lesson question</label>
      <div><input id="demo-question" value={question} maxLength={300} onChange={e=>setQuestion(e.target.value)} placeholder="e.g. What is chmod?" /><button className="al-button" disabled={!question.trim()}>Ask</button></div>
    </form>
    {result && <div className="ad-reply" aria-live="polite"><h3>{result.title}</h3><p>{result.answer}</p>{result.source&&<button className="al-button al-outline" type="button" onClick={()=>openLesson(result.source.courseId,result.source.index)}>Open lesson source</button>}</div>}
    <small>No personal details, passwords or payment information, please.</small>
  </section>;
}
export default function StarterDemo() {
  const [courseId,setCourseId]=useState(courses[0].id);
  const [index,setIndex]=useState(0);
  const [progress,setProgress]=useState({});
  const [generation,setGeneration]=useState(0);
  const lessonRegion=useRef(null);
  const course=courses.find(c=>c.id===courseId);
  const key=courseId+"/"+course.lessons[index].id;
  const total=courses.reduce((sum,c)=>sum+c.lessons.length,0);
  const openLesson=(id,i,focusLesson=false)=>{
    const selected=courses.find(c=>c.id===id);
    if(!selected||!Number.isInteger(i)||i<0||i>=selected.lessons.length) return;
    setCourseId(id);setIndex(i);
    if(focusLesson) lessonRegion.current?.focus();
  };
  const reset=()=>{setProgress({});setCourseId(courses[0].id);setIndex(0);setGeneration(g=>g+1);};
  return <div className="al-app ad-app">
    <header className="ad-top"><div className="al-wrap ad-top-row">
      <div className="al-logo"><span className="al-logo-mark">A</span><span>Aaroh<span>Learn</span><small>INTERACTIVE STARTER DEMO</small></span></div>
      <button className="al-button al-outline" type="button" onClick={reset}>Reset demo</button>
    </div></header>
    <main className="al-wrap ad-main">
      <div className="ad-intro"><div><p className="ad-eyebrow">EXPLORE THE LEARNING EXPERIENCE</p><h1>Learn by doing.</h1><p>Try original lessons, hands-on simulations and feedback without creating an account.</p></div><div className="ad-stat"><strong>{Object.keys(progress).length}/{total}</strong><span>Demo lessons completed</span></div></div>
      <aside className="ad-note">Independent demo · No account or network API calls · Progress is temporary and resets when you reload or select Reset demo.</aside>
      <nav aria-label="Starter paths" className="ad-paths">{courses.map(c=><button key={c.id} type="button" aria-pressed={c.id===courseId} onClick={()=>openLesson(c.id,0)}><small>{c.category} · {c.lessons.length} lessons</small><strong>{c.title}</strong><span>{c.description}</span></button>)}</nav>
      <div className="al-lesson-layout ad-layout" ref={lessonRegion} tabIndex={-1} aria-label="Selected starter lesson">
        <nav className="al-lesson-menu" aria-label="Lessons"><h2>{course.title}</h2>{course.lessons.map((l,i)=><button key={l.id} type="button" className={index===i?"active":""} aria-current={index===i?"step":undefined} onClick={()=>openLesson(course.id,i)}>{i+1}. {l.title}{progress[course.id+"/"+l.id]?" ✓":""}</button>)}</nav>
        <DemoLesson key={generation+":"+key} course={course} index={index} done={Boolean(progress[key])} complete={()=>setProgress(prev=>({...prev,[key]:true}))}/>
      </div>
      <DemoAssessment key={"assessment:"+generation} openLesson={openLesson}/>
      <DemoAssistant key={generation} openLesson={openLesson}/>
    </main>
    <footer className="ad-footer">AarohLearn · Demonstration with authored content and fictional lab data.</footer>
  </div>;
}
