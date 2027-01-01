// Authored, local, explainable coaching. No account data, remote inference or grading.
export const coaching = {
  "paths-files": {
    hint: "Think about location, not permission or memory usage.",
    question: "A scheduler starts in /tmp. Which command tells you its working directory?",
    options: ["Show memory (free)", "Print working directory (pwd)", "Change mode (chmod)"], answer: 1,
    explanation: "pwd reports the actual working directory of the current shell.",
  },
  permissions: {
    hint: "Read = 4, write = 2, execute = 1. The middle digit describes the group.",
    question: "A file has mode 640. What can the group do?",
    options: ["Read only", "Read and write", "Execute only"], answer: 0,
    explanation: "The group digit is 4, so only read is allowed.",
  },
  "process-health": {
    hint: "Choose a signal that allows the program to clean up before exiting.",
    question: "A service needs time to finish pending work before shutting down. Which signal requests this?",
    options: ["SIGSTOP", "SIGTERM", "SIGKILL"], answer: 1,
    explanation: "SIGTERM requests termination; the process can handle it and clean up.",
  },
  "health-check-lab": {
    hint: "A relative path depends on the starting folder. An absolute path begins with /.",
    question: "A report is stored at /srv/reports/daily.csv. Which path stays valid when the working directory changes?",
    options: ["daily.csv", "reports/daily.csv", "/srv/reports/daily.csv"], answer: 2,
    explanation: "The complete absolute path does not depend on the working directory.",
  },
  "semantic-html": {
    hint: "Choose the element with native action and keyboard semantics.",
    question: "A user needs to navigate to a different page. Which element is appropriate?",
    options: ["A decorative div", "A link", "A heading"], answer: 1,
    explanation: "Links communicate navigation and provide native keyboard interaction.",
  },
  "responsive-css": {
    hint: "Look for CSS that applies conditions based on viewport size, not a data or network format.",
    question: "A layout should use one column below 600px. Which feature can express this condition?",
    options: ["A media query", "A JSON file", "A session cookie"], answer: 0,
    explanation: "A max-width media query can apply the one-column layout at narrow widths.",
  },
  "http-apis": {
    hint: "Distinguish successful responses, missing resources and temporary server unavailability.",
    question: "A database is temporarily offline and the API cannot serve requests. Which status fits?",
    options: ["404", "200", "503"], answer: 2,
    explanation: "503 indicates the server is temporarily unable to handle requests.",
  },
  "responsive-grid-lab": {
    hint: "A fixed column count may overflow. Look for a layout that adapts to available width.",
    question: "A container is 320px, with a 16px gap and 140px minimum card width. How many columns fit?",
    options: ["Three", "Two", "Four"], answer: 1,
    explanation: "Two cards need 296px; three need 452px and do not fit.",
  },
  "tables-keys": {
    hint: "The identifier must distinguish rows, even when two people have the same name.",
    question: "Two students can share a name. Which field should uniquely identify them?",
    options: ["A nonunique display name", "A comment", "A student ID primary key"], answer: 2,
    explanation: "A primary key can identify each student regardless of duplicate names.",
  },
  "query-filters": {
    hint: "Filtering decides which rows are included; sorting changes their display order.",
    question: "Which clause restricts a result to scores of at least 70?",
    options: ["WHERE score >= 70", "ORDER BY score", "CREATE TABLE"], answer: 0,
    explanation: "WHERE evaluates a condition for each row before sorting.",
  },
  transactions: {
    hint: "Think about discarding changes before they become durable.",
    question: "Two related updates are in one transaction. The second fails. What discards the first uncommitted update?",
    options: ["COMMIT", "ROLLBACK", "SELECT"], answer: 1,
    explanation: "ROLLBACK discards uncommitted updates in the transaction.",
  },
  "sql-filter-lab": {
    hint: "The ORDER BY clause sets order; DESC means descending.",
    question: "Which clause puts the newest numeric year first?",
    options: ["WHERE year DESC", "ORDER BY year ASC", "ORDER BY year DESC"], answer: 2,
    explanation: "Descending order puts the greatest year first.",
  },
};
