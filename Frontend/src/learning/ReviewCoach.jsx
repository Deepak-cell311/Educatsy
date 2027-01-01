import { useState } from "react";
import { coaching } from "./coaching";

export default function ReviewCoach({ lessonId }) {
  const [choice, setChoice] = useState(null);
  const review = coaching[lessonId];
  if (!review) return null;
  return (
    <section className="al-review-coach" aria-label="Targeted practice">
      <p className="al-kicker">TARGETED PRACTICE</p>
      <p>Hint: {review.hint}</p>
      <h4>{review.question}</h4>
      {review.options.map((option, index) => (
        <button key={option} type="button" aria-pressed={choice === index}
          className={choice === index ? "al-review-selected" : ""}
          onClick={() => setChoice(index)}>{option}</button>
      ))}
      {choice !== null && <p role="status">{choice === review.answer
        ? "Correct. " + review.explanation + " Return to the original check."
        : "Review the hint, then try this practice question again."}</p>}
      <small>Optional practice based on this lesson. Not counted as account completion.</small>
    </section>
  );
}
