import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../context/authprovider";
import { courses } from "./catalog";
import { retrieveAnswer } from "./assistant";
import { readProgress, completed, markComplete } from "./progress";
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
function Header() {
  const { authUser, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const mobileToggle = useRef(null);
  const current = pathname.toLowerCase();
  const inProgress = new URLSearchParams(search).get("view") === "progress";
  const routes = [
    { to: "/", label: "Home", active: current === "/" || current === "/home" },
    { to: "/explore", label: "Explore", active: (current === "/explore" && !inProgress) || current.startsWith("/learn/") },
    { to: "/explore?view=progress", label: "My learning", active: current === "/explore" && inProgress },
    { to: "/support", label: "AI Assist", active: current === "/support" },
    { to: "/Courses", label: "Video courses", active: current === "/courses" },
  ];
  useEffect(() => setOpen(false), [pathname, search]);
  const close = () => setOpen(false);
  const onKeyDown = event => {
    if (event.key === "Escape" && open) {
      close();
      mobileToggle.current?.focus();
    }
  };
  return (
    <header className="al-header" onKeyDown={onKeyDown}>
      <div className="al-wrap al-nav">
        <Logo />
        <button ref={mobileToggle} className="al-menu" type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-controls="al-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="m6 6 12 12M18 6 6 18"/> : <path d="M4 6h16M4 12h16M4 18h16"/>}
          </svg>
        </button>
        <div id="al-navigation" className={open ? "al-nav-panel open" : "al-nav-panel"}>
          <nav aria-label="Main navigation" className="al-nav-links">
            {routes.map(route => <Link key={route.to} to={route.to} aria-current={route.active ? "page" : undefined} onClick={close}>{route.label}</Link>)}
          </nav>
          <div className="al-account">
            {authUser ? (
              <button className="al-button al-outline" onClick={() => { close(); logout(); }}>Sign out</button>
            ) : (
              <>
                <Link to="/login" className="al-signin" onClick={close}>Sign in</Link>
                <Link to="/signup" className="al-button" onClick={close}>Get started</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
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
        className={"al-card-art " + course.color}
      >
        <span className="al-art-label">{course.category.toUpperCase()}</span>
        <span className="al-card-symbol" aria-hidden="true">
          {course.symbol}
        </span>
        <span className="al-art-bottom">AAROH • LEARNING PATH</span>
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
          <Link to={"/learn/" + course.id}>
            {done ? "Continue" : "Start learning"} →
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
          <p className="al-kicker">BROWSE PATHS</p>
          <h2>Build skills that stay with you.</h2>
          <p className="al-subtitle">
            Start with original, bite-sized lessons and practical knowledge
            checks. No payment required.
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
          <p>Local knowledge assistant · No external AI API</p>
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
function LessonPage({ progress, setProgress }) {
  const { id } = useParams();
  const course = courses.find((item) => item.id === id);
  const [selected, setSelected] = useState(0),
    [choice, setChoice] = useState(null);
  if (!course)
    return (
      <main className="al-wrap al-page">
        <h1>Learning path not found</h1>
        <Link to="/explore">Browse learning paths</Link>
      </main>
    );
  const lesson = course.lessons[selected];
  const done = completed(progress, course, selected);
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
              key={item.title}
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
          <p className="al-muted">Progress is local to this browser.</p>
        </aside>
        <article className="al-lesson-main">
          <span className="al-pill">
            LESSON {selected + 1} OF {course.lessons.length}
          </span>
          <h2>{lesson.title}</h2>
          <p className="al-lesson-text">{lesson.text}</p>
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
                  : "Not quite. Read the lesson and try again."}
              </p>
            )}
            <button
              className="al-button"
              disabled={choice !== lesson.answer || done}
              onClick={() =>
                setProgress(markComplete(progress, course, selected))
              }
            >
              {done ? "Lesson completed ✓" : "Mark complete"}
            </button>
            {done && selected < course.lessons.length - 1 && (
              <button
                className="al-button al-outline"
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
function Landing({ progress }) {
  return (
    <main>
      <section className="al-wrap al-hero">
        <div>
          <span className="al-pill">✦ &nbsp; YOUR LEARNING, YOUR PACE</span>
          <h1>
            Small lessons.
            <br /> <em>Big career moves.</em>
          </h1>
          <p>
            Learn technology with clear pathways, real concepts, quick practice
            and a knowledge assistant that helps you stay on track.
          </p>
          <div className="al-hero-actions">
            <Link className="al-button" to="/explore">
              Explore free paths →
            </Link>
            <Link className="al-button al-outline" to="/support">
              Ask Aaroh Assist ✦
            </Link>
          </div>
          <div className="al-hero-proof">
            <span>✓ Original lessons</span>
            <span>✓ Free starter tracks</span>
            <span>✓ No paid AI API</span>
          </div>
        </div>
        <div className="al-hero-graphic">
          <div className="al-graphic-top">
            <span>YOUR LEARNING SPACE</span>
            <span className="al-dot">●</span>
          </div>
          <div className="al-graphic-title">
            <span className="al-graphic-icon" aria-hidden="true">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 17l7-7 4 4 5-8M15 6h5v5" />
              </svg>
            </span>
            <div>
              <small>START HERE</small>
              <strong>Learn. Practice. Repeat.</strong>
            </div>
          </div>
          <div className="al-mini">
            <span>01</span>
            <div>
              <b>Choose a path</b>
              <small>Find skills that fit your goals</small>
            </div>
            <span>→</span>
          </div>
          <div className="al-mini">
            <span>02</span>
            <div>
              <b>Check your understanding</b>
              <small>Quick quizzes after each lesson</small>
            </div>
            <span>→</span>
          </div>
          <div className="al-mini">
            <span>03</span>
            <div>
              <b>Ask for a little help</b>
              <small>Explore the local knowledge assistant</small>
            </div>
            <span>✦</span>
          </div>
          <div className="al-graphic-bottom">
            <span>3 learning paths</span>
            <span>9 starter lessons</span>
          </div>
        </div>
      </section>
      <div className="al-band">
        <div className="al-wrap">
          <span>
            <b>01</b> &nbsp; Learn foundations
          </span>
          <span>
            <b>02</b> &nbsp; Practice with feedback
          </span>
          <span>
            <b>03</b> &nbsp; Build confidence
          </span>
        </div>
      </div>
      <Catalog progress={progress} />
      <section className="al-wrap al-assist-section">
        <div>
          <p className="al-kicker">STUDY SUPPORT</p>
          <h2>Stuck on a concept?</h2>
          <p className="al-subtitle">
            Our local retrieval assistant points you to relevant help and lesson
            content. No invented answers or private account access.
          </p>
          <Link className="al-button" to="/support">
            Open assistant →
          </Link>
        </div>
        <Assistant compact />
      </section>
    </main>
  );
}
export default function LearningApp() {
  const location = useLocation();
  const [progress, setProgress] = useState(readProgress);
  const path = location.pathname.toLowerCase();
  const onlyStarted =
    new URLSearchParams(location.search).get("view") === "progress";
  return (
    <div className="al-app">
      <Header />
      {path.startsWith("/learn/") ? (
        <LessonPage
          key={location.pathname}
          progress={progress}
          setProgress={setProgress}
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
              Free starter lessons with knowledge checks and browser-local
              progress.
            </p>
          </div>
          {onlyStarted && (
            <Link className="al-back al-wrap" to="/explore">
              ← Browse all paths
            </Link>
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
        <Landing progress={progress} />
      )}
      <footer className="al-footer">
        <div className="al-wrap">
          <Logo />
          <p>
            Independent learning beta. Original starter lessons, no fabricated
            reviews or credentials.
          </p>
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
