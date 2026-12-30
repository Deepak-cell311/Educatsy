import { courses } from "./catalog";

// Local retrieval over authored FAQ and lesson passages. No network calls,
// user training, generated claims, account access or chat transcript storage.
const faq = [
  {
    id: "account",
    title: "Account and password help",
    keywords: "login sign in password reset forgot account signup registration",
    answer:
      "Use Sign in or Create account for the existing account service. Forgotten-password recovery is unavailable. If you know your current password, use Change your password. Never share passwords in this chat.",
    link: "/forgetPassword",
  },
  {
    id: "courses",
    title: "Browse courses",
    keywords: "course discover find enroll study path catalog learning",
    answer:
      "Explore the three free starter paths in the learning library. Each has four authored lessons, including an interactive lab and knowledge checks. Legacy video courses remain under Video courses.",
    link: "/explore",
  },
  {
    id: "payment",
    title: "Pricing and payments",
    keywords:
      "price cost fee refund payment subscription billing purchase money",
    answer:
      "The starter library is free. This beta does not sell courses, accept payments or issue refunds. Do not enter payment information here.",
    link: "/explore",
  },
  {
    id: "progress",
    title: "Learning progress",
    keywords:
      "progress saved complete completion dashboard device history reset",
    answer:
      "Guest lessons stay in this browser. Sign in to save new completed starter lessons to your account and resume across devices. Guest progress is separate and is not automatically imported.",
    link: "/explore",
  },
  {
    id: "help",
    title: "Support and contact",
    keywords: "support contact help human ticket issue bug problem",
    answer:
      "Use the contact page for the existing contact form. This assistant answers only from the local help and lesson library. It cannot create tickets or access account records.",
    link: "/Contact",
  },
  ...courses.flatMap((course) =>
    course.lessons.map((lesson, index) => ({
      id: course.id + "-" + index,
      title: course.title + " — " + lesson.title,
      keywords: course.title + " " + lesson.title + " " + lesson.text,
      answer: lesson.text,
      link: "/learn/" + course.id + "?lesson=" + (index + 1),
    })),
  ),
];
const stop = new Set(
  "a an and are can could for from how i in is it me my of on or please should tell the to what when where which with would you your hai ka kya ke kaise mein batao".split(
    " ",
  ),
);
const terms = (text) =>
  (
    String(text)
      .toLowerCase()
      .match(/[a-z0-9]+/g) || []
  ).filter((w) => w.length > 1 && !stop.has(w));
const documents = faq.map((item) => terms(item.title + " " + item.keywords));
const df = new Map();
documents.forEach((doc) =>
  new Set(doc).forEach((w) => df.set(w, (df.get(w) || 0) + 1)),
);
const vector = (words) => {
  const v = new Map();
  words.forEach((word) => {
    if (df.has(word)) v.set(word, (v.get(word) || 0) + 1);
  });
  v.forEach((count, word) =>
    v.set(
      word,
      (1 + Math.log(count)) *
        (1 + Math.log((documents.length + 1) / (df.get(word) + 1))),
    ),
  );
  return v;
};
function similarity(a, b) {
  let dot = 0,
    aa = 0,
    bb = 0;
  a.forEach((v, w) => {
    dot += v * (b.get(w) || 0);
    aa += v * v;
  });
  b.forEach((v) => (bb += v * v));
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}
const corpus = documents.map(vector);
export function retrieveAnswer(question) {
  if (typeof question !== "string" || !question.trim() || question.length > 300)
    return {
      title: "Ask a shorter question",
      answer: "Enter a question of 1–300 characters.",
      link: null,
    };
  const q = vector(terms(question));
  const candidates = corpus
    .map((doc, index) => ({ index, score: similarity(q, doc) }))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const best = candidates[0];
  // Account/payment questions must not receive individualized or invented answers.
  if (
    best.score < 0.19 ||
    (candidates[1].score > 0.2 && best.score - candidates[1].score < 0.035)
  )
    return {
      title: "I’m not sure",
      answer:
        "I couldn't confidently match that question to the starter library. Try a specific course topic, account help, pricing or progress. Don't share private information.",
      link: null,
    };
  const item = faq[best.index];
  return { title: item.title, answer: item.answer, link: item.link };
}
