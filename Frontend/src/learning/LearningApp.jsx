import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { useAuth } from "../context/authprovider";
import { courses } from "./catalog";
import { retrieveAnswer } from "./assistant";
import { readProgress, completed, markComplete } from "./progress";
import PracticeLab from "./PracticeLab";
import ReviewCoach from "./ReviewCoach";
import { goals, budgets, studyPlan, learningSummary } from "./studyPlan";
import { readStudy, persistStudy, validPreferences, validBookmarks } from "./studyStorage";
import "./learning.css";

const categories = ["All", "Development", "DevOps", "Data"];
function Logo() {
  return (
    <Link to="/" className="al-logo">
      <span className="al-logo-mark">A</span>
      <span>
        Aaroh<span>Learn</span>
        <small>LEARN WITH PURPOSE</small>
      </span>
    </Link>
  );
}
export function Header() {
  const { authUser, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const mobileToggle = useRef(null);
  const current = pathname.toLowerCase();
  const inProgress = new URLSearchParams(search).get("view") === "progress";
  const routes = [
    { to: "/", label: "Home", active: current === "/" || current === "/home" },
    {
      to: "/explore",
      label: "Explore",
      active:
        (current === "/explore" && !inProgress) ||
        current.startsWith("/learn/"),
    },
    {
      to: "/explore?view=progress",
      label: "My learning",
      active: current === "/explore" && inProgress,
    },
    { to: "/support", label: "AI Assist", active: current === "/support" },
    { to: "/Courses", label: "Video courses", active: current === "/courses" || current.startsWith("/course/") },
  ];
  useEffect(() => setOpen(false), [pathname, search]);
  const close = () => setOpen(false);
  const onKeyDown = (event) => {
    if (event.key === "Escape" && open) {
      close();
      mobileToggle.current?.focus();
    }
  };
  return (
    <header className="al-header" onKeyDown={onKeyDown}>
      <div className="al-wrap al-nav">
        <Logo />
        <button
          ref={mobileToggle}
          className="al-menu"
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-controls="al-navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
        <div
          id="al-navigation"
          className={open ? "al-nav-panel open" : "al-nav-panel"}
        >
          <nav aria-label="Main navigation" className="al-nav-links">
            {routes.map((route) => (
              <Link
                key={route.to}
                to={route.to}
                aria-current={route.active ? "page" : undefined}
                onClick={close}
              >
                {route.label}
              </Link>
            ))}
          </nav>
          <div className="al-account">
            {authUser ? (
              <button
                className="al-button al-outline"
                onClick={() => {
                  close();
                  logout();
                }}
              >
                Sign out
              </button>
            ) : (
              <>
                <Link to="/login" className="al-signin" onClick={close}>
                  Sign in
                </Link>
                <Link to="/signup" className="al-button" onClick={close}>
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
const lessonPreviews = {
  "linux-devops": {
    type: "Terminal",
    lines: ["$ pwd", "/home/learner", "$ mkdir logs", "$ touch logs/app.log"],
  },
  "web-development": {
    type: "HTML",
    lines: [
      "<main>",
      "  <h1>Learning paths</h1>",
      "  <button>Start</button>",
      "</main>",
    ],
  },
  "data-foundations": {
    type: "SQL",
    lines: [
      "SELECT name",
      "FROM learners",
      "WHERE active = true",
      "ORDER BY name;",
    ],
  },
};
function nextLesson(course, progress) {
  const index = course.lessons.findIndex(
    (_, i) => !completed(progress, course, i),
  );
  return index < 0 ? 0 : index;
}
function CoursePreview({ course }) {
  const preview = lessonPreviews[course.id];
  return (
    <div className={"al-preview " + course.color} aria-hidden="true">
      <div className="al-preview-bar">
        <span>● ● ●</span>
        <span>{preview.type}</span>
      </div>
      <pre>
        {preview.lines.map((line, index) => (
          <span key={line}>
            <i>{String(index + 1).padStart(2, "0")}</i>
            {line}
          </span>
        ))}
      </pre>
    </div>
  );
}
function CourseCard({ course, progress }) {
  const done = course.lessons.filter((_, i) =>
    completed(progress, course, i),
  ).length;
  return (
    <article className="al-card">
      <Link
        to={"/learn/" + course.id}
        aria-label={"Open " + course.title}
        className="al-course-preview-link"
      >
        <CoursePreview course={course} />
      </Link>
      <div className="al-card-body">
        <div className="al-meta">
          <span>{course.level}</span>
          <span>•</span>
          <span>{course.lessons.length} lessons</span>
          <span className="al-free">Free</span>
        </div>
        <h3>
          <Link to={"/learn/" + course.id}>{course.title}</Link>
        </h3>
        <p>{course.description}</p>
        <div className="al-progress">
          <span style={{ width: (done / course.lessons.length) * 100 + "%" }} />
        </div>
        <div className="al-card-footer">
          <span>
            {done}/{course.lessons.length} completed
          </span>
          <Link
            to={
              "/learn/" +
              course.id +
              "?lesson=" +
              (nextLesson(course, progress) + 1)
            }
          >
            {done === course.lessons.length
              ? "Review lessons"
              : done
                ? "Continue"
                : "Start learning"}{" "}
            →
          </Link>
        </div>
      </div>
    </article>
  );
}
function Catalog({ progress, heading = true, onlyStarted = false }) {
  const [category, setCategory] = useState("All"),
    [query, setQuery] = useState("");
  const filtered = courses.filter(
    (course) =>
      (!onlyStarted ||
        course.lessons.some((_, i) => completed(progress, course, i))) &&
      (category === "All" || course.category === category) &&
      (course.title + " " + course.category + " " + course.description)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="al-wrap al-catalog" id="course-library">
      {heading && (
        <>
          <h2>Available courses</h2>
          <p className="al-subtitle">
            Choose a foundation course, learn the concepts, and check your
            understanding.
          </p>
        </>
      )}
      <div className="al-controls">
        <div className="al-filters" aria-label="Course categories">
          {categories.map((c) => (
            <button
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <label className="al-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            aria-label="Search courses"
            placeholder="Search learning paths"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <p className="al-count" role="status">
        {filtered.length} learning {filtered.length === 1 ? "path" : "paths"}
      </p>
      <div className="al-grid">
        {filtered.map((course) => (
          <CourseCard key={course.id} course={course} progress={progress} />
        ))}
      </div>
      {!filtered.length && (
        <p className="al-empty">
          {onlyStarted
            ? "No started paths yet. Complete a starter lesson to see it here."
            : "No matching paths. Try a different search or category."}
        </p>
      )}
    </section>
  );
}
function Assistant({ compact = false }) {
  const [question, setQuestion] = useState(""),
    [messages, setMessages] = useState([]);
  const chatRef = useRef(null);
  useEffect(() => {
    const chat = chatRef.current;
    if (chat && messages.length) chat.scrollTop = chat.scrollHeight;
  }, [messages]);
  const ask = (value) => {
    if (!value.trim()) return;
    setMessages((prev) => [
      ...prev.slice(-7),
      { question: value, reply: retrieveAnswer(value) },
    ]);
    setQuestion("");
  };
  return (
    <section
      className={"al-assistant " + (compact ? "compact" : "")}
      aria-label="AI support assistant"
    >
      <div className="al-assistant-heading">
        <span className="al-bot" aria-hidden="true">
          ✦
        </span>
        <div>
          <h2>Aaroh Assist</h2>
          <p>Answers from the learning library</p>
        </div>
      </div>
      <div ref={chatRef} className="al-chat" aria-live="polite">
        <div className="al-reply">
          <strong>Hi, I’m Aaroh Assist.</strong>
          <p>
            Ask about courses, account help, progress or a lesson topic. I use
            the starter library and will tell you when I’m unsure.
          </p>
        </div>
        {messages.map((message, index) => (
          <React.Fragment key={index}>
            <p className="al-question">{message.question}</p>
            <div className="al-reply">
              <strong>{message.reply.title}</strong>
              <p>{message.reply.answer}</p>
              {message.reply.link && (
                <Link to={message.reply.link}>Open source / help →</Link>
              )}
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="al-suggestions">
        {[
          "How do I change my password?",
          "How is progress saved?",
          "What is chmod?",
        ].map((q) => (
          <button type="button" key={q} onClick={() => ask(q)}>
            {q}
          </button>
        ))}
      </div>
      <form
        className="al-chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          ask(question);
        }}
      >
        <input
          aria-label="Ask Aaroh Assist"
          maxLength={300}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask a question…"
        />
        <button className="al-button" disabled={!question.trim()}>
          Send
        </button>
      </form>
      <p className="al-muted">
        No chat saved. Please don't include private or payment details.
      </p>
    </section>
  );
}
function LessonPage({ progress, saveProgress, accountMode, accountLoading, bookmarks, saveBookmark }) {
  const { id } = useParams();
  const course = courses.find((item) => item.id === id);
  const { search } = useLocation();
  const requested = Number(new URLSearchParams(search).get("lesson"));
  const initial =
    Number.isInteger(requested) &&
    requested >= 1 &&
    requested <= (course?.lessons.length ?? 0)
      ? requested - 1
      : 0;
  const [selected, setSelected] = useState(initial),
    [choice, setChoice] = useState(null);
  const [saving,setSaving] = useState(false), [saveError,setSaveError] = useState("");
  const [bookmarkBusy,setBookmarkBusy] = useState(false), [bookmarkMessage,setBookmarkMessage] = useState("");
  if (!course)
    return (
      <main className="al-wrap al-page">
        <h1>Learning path not found</h1>
        <Link to="/explore">Browse learning paths</Link>
      </main>
    );
  const lesson = course.lessons[selected];
  const done = completed(progress, course, selected);
  const save = () => {
    setSaveError("");
    if (accountMode) {
      setSaving(true);
      saveProgress(course,selected,choice).catch(e=>setSaveError(e.message)).finally(()=>setSaving(false));
    } else saveProgress(course,selected,choice);
  };
  return (
    <main className="al-wrap al-page">
      <Link className="al-back" to="/explore">
        ← All learning paths
      </Link>
      <p className="al-kicker">
        {course.category} · {course.level}
      </p>
      <h1>{course.title}</h1>
      <p className="al-subtitle">{course.description}</p>
      <div className="al-lesson-layout">
        <aside className="al-lesson-menu">
          <h2>Course content</h2>
          {course.lessons.map((item, index) => (
            <button
              key={item.id}
              disabled={saving || bookmarkBusy}
              className={selected === index ? "active" : ""}
              onClick={() => {
                setSelected(index);
                setChoice(null);
              }}
            >
              <span>
                {completed(progress, course, index)
                  ? "✓"
                  : String(index + 1).padStart(2, "0")}
              </span>
              {item.title}
            </button>
          ))}
          <p className="al-muted">{accountMode ? "Progress is saved to your account." : "Guest progress is local to this browser."}</p>
        </aside>
        <article className="al-lesson-main">
          <span className="al-pill">
            LESSON {selected + 1} OF {course.lessons.length}
          </span>
          <h2>{lesson.title}</h2>
          <div className="al-bookmark-control">
            <button className="al-button al-outline" type="button" disabled={bookmarkBusy} aria-pressed={bookmarks.includes(course.id+"-"+selected)}
              onClick={async()=>{
                setBookmarkBusy(true);setBookmarkMessage("");
                try { await saveBookmark({courseId:course.id,lessonIndex:selected,saved:!bookmarks.includes(course.id+"-"+selected)}); }
                catch(e) { setBookmarkMessage(e.message); }
                finally { setBookmarkBusy(false); }
              }}>{bookmarks.includes(course.id+"-"+selected) ? "Remove saved lesson" : "Save lesson"}</button>
            {bookmarkMessage && <p role="alert" className="al-auth-error">{bookmarkMessage}</p>}
          </div>
          <p className="al-lesson-text">{lesson.text}</p>
          {lesson.lab && <PracticeLab key={lesson.id} lab={lesson.lab} />}
          <div className="al-quiz">
            <p className="al-kicker">QUICK KNOWLEDGE CHECK</p>
            <h3>{lesson.question}</h3>
            {lesson.options.map((option, index) => (
              <button
                className={
                  choice === index
                    ? index === lesson.answer
                      ? "correct"
                      : "incorrect"
                    : ""
                }
                key={option}
                onClick={() => setChoice(index)}
              >
                {option}
              </button>
            ))}
            {choice !== null && (
              <p role="status">
                {choice === lesson.answer
                  ? "Correct! " + lesson.why
                  : "Not quite. Try the targeted practice below, then retry this check."}
              </p>
            )}
            {choice !== null && choice !== lesson.answer && <ReviewCoach key={lesson.id} lessonId={lesson.id} />}
            <button
              className="al-button"
              disabled={choice !== lesson.answer || done || saving || accountLoading}
              onClick={save}
            >
              {done ? "Lesson completed ✓" : saving ? "Saving…" : "Mark complete"}
            </button>
            {saveError && <p role="alert" className="al-auth-error">{saveError}</p>}
            {done && selected < course.lessons.length - 1 && (
              <button
                className="al-button al-outline"
                disabled={bookmarkBusy}
                onClick={() => {
                  setSelected(selected + 1);
                  setChoice(null);
                }}
              >
                Next lesson →
              </button>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
function StudyDashboard({ progress, accountMode, preferences, bookmarks, savePreferences }) {
  const [goal,setGoal]=useState(preferences.goal), [budget,setBudget]=useState(preferences.minutes);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false);
  const saved=bookmarks.flatMap(key=>{
    const course=courses.find(c=>key.startsWith(c.id+"-"));
    const index=Number(key.slice(key.lastIndexOf("-")+1));
    return course?.lessons[index] ? [{course,index,lesson:course.lessons[index]}] : [];
  });
  const summary=learningSummary(progress);
  const plan=studyPlan(progress,goal,budget);
  const used=plan.reduce((sum,item)=>sum+item.minutes,0);
  return <section className="al-wrap al-study" aria-label="Study planner">
    <div className="al-study-stats">
      <div><strong>{summary.done}/{summary.total}</strong><span>Lessons completed</span></div>
      <div><strong>{summary.started}</strong><span>Paths in progress</span></div>
      <div><strong>{summary.finished}/{courses.length}</strong><span>Paths completed</span></div>
    </div>
    <div className="al-study-plan">
      <h2>Plan your next study session</h2>
      <p>Select your learning goal and available time. Suggestions use your {accountMode?"account":"guest"} progress and estimated lesson durations, not an assessment of your ability.</p>
      <div className="al-lab-controls">
        <label>Learning goal<select aria-label="Learning goal" value={goal} disabled={busy} onChange={e=>setGoal(e.target.value)}>{goals.map(g=><option key={g}>{g}</option>)}</select></label>
        <label>Available minutes<select aria-label="Available minutes" value={budget} disabled={busy} onChange={e=>setBudget(Number(e.target.value))}>{budgets.map(b=><option key={b}>{b}</option>)}</select></label>
      </div>
      <button type="button" className="al-button al-outline" disabled={busy || (goal===preferences.goal && budget===preferences.minutes)}
        onClick={async()=>{
          setBusy(true);setMessage("");setFailed(false);
          try {await savePreferences({goal,minutes:budget});setMessage("Study preferences saved.");}
          catch(e) {setFailed(true);setMessage(e.message);}
          finally{setBusy(false);}
        }}>{busy?"Saving…":"Save study preferences"}</button>
      {message && <p role={failed?"alert":"status"}>{message}</p>}
      <p className="al-plan-time">{used} of {budget} estimated minutes</p>
      {plan.length ? <ol className="al-plan-list">{plan.map(item=><li key={item.courseId+"-"+item.lessonId}>
        <div><Link to={"/learn/"+item.courseId+"?lesson="+(item.index+1)}>{item.lessonTitle}</Link><small>{item.courseTitle} · {item.reason}</small></div><span>{item.minutes} min</span>
      </li>)}</ol> : <p>No unfinished lesson fits this goal and time. Choose more time or another goal, or review completed lessons.</p>}
      <p className="al-muted">Recommendations are rule-based and recalculate from current progress. Save your choices to {accountMode?"your account":"this browser"} for next time.</p>
    </div>
    <div className="al-study-plan">
      <h2>Saved lessons</h2>
      <p>Return directly to lessons you bookmarked. {accountMode?"Saved to your account.":"Guest bookmarks stay on this browser."}</p>
      {saved.length ? <ul className="al-plan-list">{saved.map(({course,index,lesson})=><li key={course.id+"-"+index}><div><Link to={"/learn/"+course.id+"?lesson="+(index+1)}>{lesson.title}</Link><small>{course.title}</small></div></li>)}</ul> : <p>No saved lessons yet. Open a lesson and select Save lesson.</p>}
    </div>
  </section>;
}
function Landing({ progress, accountMode }) {
  const total = courses.reduce((sum, course) => sum + course.lessons.length, 0);
  const completedCount = courses.reduce(
    (sum, course) =>
      sum +
      course.lessons.filter((_, i) => completed(progress, course, i)).length,
    0,
  );
  const startedCourse = courses.find(
    (course) =>
      course.lessons.some((_, i) => completed(progress, course, i)) &&
      course.lessons.some((_, i) => !completed(progress, course, i)),
  );
  const featured = startedCourse ?? courses[0];
  const lessonIndex = nextLesson(featured, progress);
  return (
    <main className="al-learning-home">
      <section className="al-wrap al-home-intro">
        <div className="al-home-heading">
          <div>
            <p className="al-home-breadcrumb">Learning hub</p>
            <h1>Explore technology courses</h1>
            <p>
              Short lessons, examples and knowledge checks. Start free and learn
              at your own pace.
            </p>
          </div>
          <Link to="/explore?view=progress" className="al-button al-outline">
            My learning →
          </Link>
        </div>
        <div className="al-home-feature-grid">
          <article className="al-feature-course">
            <div className="al-feature-info">
              <p className="al-feature-label">
                {startedCourse
                  ? "CONTINUE LEARNING"
                  : "FEATURED STARTER COURSE"}
              </p>
              <h2>{featured.title}</h2>
              <p>{featured.description}</p>
              <div className="al-feature-lesson">
                <span aria-hidden="true" className="al-play-mark">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 4h6a3 3 0 0 1 3 3v13a4 4 0 0 0-3-1H4zM20 4h-4a3 3 0 0 0-3 3v13a4 4 0 0 1 3-1h4z" />
                  </svg>
                </span>
                <div>
                  <small>
                    Lesson {lessonIndex + 1} of {featured.lessons.length}
                  </small>
                  <strong>{featured.lessons[lessonIndex].title}</strong>
                </div>
              </div>
              <Link
                className="al-button"
                to={"/learn/" + featured.id + "?lesson=" + (lessonIndex + 1)}
              >
                {startedCourse ? "Resume lesson" : "Begin course"} →
              </Link>
            </div>
            <div className="al-feature-preview">
              <CoursePreview course={featured} />
              <p>Example from the course · {featured.category}</p>
            </div>
          </article>
          <aside className="al-home-summary">
            <div>
              <p className="al-summary-label">YOUR LEARNING</p>
              <h2>Progress</h2>
            </div>
            <p className="al-summary-count">
              <strong>{completedCount}</strong> / {total} lessons completed
            </p>
            <div className="al-progress">
              <span style={{ width: (100 * completedCount) / total + "%" }} />
            </div>
            <p className="al-summary-description">
              {accountMode ? "Progress is synced to your account." : "Guest progress is saved in this browser."}
            </p>
            <Link to="/explore?view=progress" className="al-summary-link">
              View started courses →
            </Link>
            <hr />
            <div className="al-help-mini">
              <span className="al-bot" aria-hidden="true">
                ✦
              </span>
              <div>
                <strong>Need help?</strong>
                <p>Ask Aaroh Assist about a lesson or account support.</p>
                <Link to="/support">Open assistant →</Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
      <Catalog progress={progress} />
      <section className="al-wrap al-assist-section al-home-help">
        <div>
          <h2>Course and account support</h2>
          <p className="al-subtitle">
            Ask about the starter lessons, access and progress. The assistant
            retrieves answers from the authored library and says when it is
            unsure.
          </p>
          <Link className="al-button al-outline" to="/support">
            Support center →
          </Link>
        </div>
        <Assistant compact />
      </section>
    </main>
  );
}
export default function LearningApp() {
  const location = useLocation();
  const [guestProgress, setGuestProgress] = useState(readProgress);
  const [guestStudy,setGuestStudy]=useState(readStudy);
  const {authUser,authStatus,accountProgress,accountError,completeLesson,accountPreferences,accountBookmarks,savePreferences,saveBookmark} = useAuth();
  const accountMode = Boolean(authUser);
  const accountLoading = authStatus === "loading";
  const progress = accountMode ? accountProgress || {} : accountLoading ? {} : guestProgress;
  const saveProgress = (course,index,choice) => accountMode
    ? completeLesson(course.id,index,choice)
    : setGuestProgress(previous=>markComplete(previous,course,index));
  const preferences=accountMode ? validPreferences(accountPreferences) : guestStudy.preferences;
  const bookmarks=accountMode ? validBookmarks(accountBookmarks) : guestStudy.bookmarks;
  const saveStudyPreferences=async value=>{
    if(accountMode) return savePreferences(value);
    const updated={...guestStudy,preferences:validPreferences(value)};
    setGuestStudy(persistStudy(updated));
  };
  const updateBookmark=async ({courseId,lessonIndex,saved})=>{
    if(accountMode) return saveBookmark({courseId,lessonIndex,saved});
    const key=courseId+"-"+lessonIndex;
    const updated={...guestStudy,bookmarks:saved?validBookmarks([...guestStudy.bookmarks,key]):guestStudy.bookmarks.filter(k=>k!==key)};
    setGuestStudy(persistStudy(updated));
  };
  const path = location.pathname.toLowerCase();
  const onlyStarted =
    new URLSearchParams(location.search).get("view") === "progress";
  return (
    <div className="al-app">
      <Header />
      {accountError && <p className="al-wrap al-auth-error" role="alert">{accountError}</p>}
      {authStatus === "unavailable" && <p className="al-wrap al-muted">Account service unavailable. Guest lessons are still available; sign in again before saving account progress.</p>}
      {accountLoading ? (
        <main className="al-wrap al-page"><p role="status">Checking your account…</p></main>
      ) : path.startsWith("/learn/") ? (
        <LessonPage
          key={location.pathname + location.search + (authUser?._id || ":guest")}
          progress={progress}
          saveProgress={saveProgress}
          accountMode={accountMode}
          accountLoading={accountLoading}
          bookmarks={bookmarks}
          saveBookmark={updateBookmark}
        />
      ) : path === "/explore" ? (
        <main>
          <div className="al-wrap al-page-heading">
            <p className="al-kicker">LEARNING LIBRARY</p>
            <h1>
              {onlyStarted
                ? "Your learning progress."
                : "Explore your next skill."}
            </h1>
            <p className="al-subtitle">
              Free starter lessons with knowledge checks. {accountMode ? "Your account progress syncs across devices." : "Guest progress stays on this browser."}
            </p>
          </div>
          {onlyStarted && <StudyDashboard key={authUser?._id || ":guest"} progress={progress} accountMode={accountMode} preferences={preferences} bookmarks={bookmarks} savePreferences={saveStudyPreferences} />}
          {onlyStarted && (
            <div className="al-wrap al-progress-nav"><Link className="al-back" to="/explore">
              ← Browse all paths
            </Link></div>
          )}
          <Catalog
            progress={progress}
            heading={false}
            onlyStarted={onlyStarted}
          />
        </main>
      ) : path === "/support" ? (
        <main className="al-wrap al-page al-help">
          <p className="al-kicker">SUPPORT CENTER</p>
          <h1>How can we help?</h1>
          <p className="al-subtitle">
            Ask about the library, study concepts or account help. This is a
            local retrieval assistant, not a human support agent.
          </p>
          <Assistant />
        </main>
      ) : (
        <Landing progress={progress} accountMode={accountMode} />
      )}
      <footer className="al-footer">
        <div className="al-wrap">
          <Logo />
          <p>Independent learning platform. Starter lessons are free.</p>
          <div>
            <Link to="/explore">Courses</Link>
            <Link to="/support">Support</Link>
            <Link to="/Contact">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
