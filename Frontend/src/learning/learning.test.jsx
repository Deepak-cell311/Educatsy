import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthContext } from "../context/authprovider";
import LearningApp from "./LearningApp";
import { retrieveAnswer } from "./assistant";
const open = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{ authUser: null, logout: jest.fn() }}>
        <Routes>
          <Route path="*" element={<LearningApp />} />
          <Route path="/learn/:id" element={<LearningApp />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
beforeEach(() => localStorage.clear());
test("catalog filters and reports empty result", () => {
  open("/explore");
  expect(screen.getByRole("status")).toHaveTextContent("3 learning paths");
  fireEvent.click(screen.getByRole("button", { name: "DevOps", exact: true }));
  expect(screen.getByRole("status")).toHaveTextContent("1 learning path");
  fireEvent.change(screen.getByRole("searchbox", { name: "Search courses" }), {
    target: { value: "nonexistent" },
  });
  expect(screen.getByText(/No matching paths/)).toBeVisible();
});
test("knowledge assistant retrieves actual supported help and abstains", () => {
  expect(retrieveAnswer("How is progress saved?").title).toBe(
    "Learning progress",
  );
  expect(retrieveAnswer("How do I change my password?").title).toBe(
    "Account and password help",
  );
  expect(retrieveAnswer("What is chmod?").title).toMatch(/Permissions/);
  expect(retrieveAnswer("quantum quasar galactic unicorn").title).toBe(
    "I’m not sure",
  );
  expect(retrieveAnswer("x".repeat(301)).link).toBeNull();
});
test("support chat displays answer, not invented content", () => {
  open("/support");
  fireEvent.change(screen.getByLabelText("Ask Aaroh Assist"), {
    target: { value: "pricing payment refund" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(screen.getByText("Pricing and payments")).toBeVisible();
  expect(screen.getByText(/does not sell courses/)).toBeVisible();
  expect(localStorage.getItem("aarohlearn-demo-progress-v1")).toBeNull();
});
test("lesson completion requires correct check and persists on fresh render", () => {
  const instance = open("/learn/linux-devops");
  const mark = screen.getByRole("button", { name: "Mark complete" });
  expect(mark).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "chmod", exact: true }));
  expect(mark).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "pwd", exact: true }));
  expect(mark).toBeEnabled();
  fireEvent.click(mark);
  expect(
    screen.getByRole("button", { name: "Lesson completed ✓" }),
  ).toBeDisabled();
  instance.unmount();
  open("/learn/linux-devops");
  expect(
    screen.getByRole("button", { name: "Lesson completed ✓" }),
  ).toBeVisible();
});
test("my learning lists only paths with completed lessons", () => {
  localStorage.setItem(
    "aarohlearn-demo-progress-v1",
    JSON.stringify({ "linux-devops-0": true }),
  );
  open("/explore?view=progress");
  expect(screen.getByRole("status")).toHaveTextContent("1 learning path");
  expect(screen.getByText("Linux & DevOps Foundations")).toBeVisible();
  expect(screen.queryByText("Modern Web Development")).not.toBeInTheDocument();
});

test("navigation highlights the current route and closes on selection or Escape", () => {
  open("/explore?view=progress");
  expect(screen.getByRole("link", { name: "My learning" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(screen.getByRole("link", { name: "Explore" })).not.toHaveAttribute(
    "aria-current",
  );
  const toggle = screen.getByRole("button", { name: "Open navigation" });
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  fireEvent.keyDown(toggle, { key: "Escape" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole("link", { name: "AI Assist" }));
  expect(screen.getByRole("link", { name: "AI Assist" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(
    screen.getByRole("button", { name: "Open navigation" }),
  ).toHaveAttribute("aria-expanded", "false");
});
test("homepage resumes first incomplete lesson using actual progress", () => {
  localStorage.setItem(
    "aarohlearn-demo-progress-v1",
    JSON.stringify({ "linux-devops-0": true }),
  );
  open("/");
  expect(screen.getByText("CONTINUE LEARNING")).toBeVisible();
  const resume = screen.getByRole("link", { name: /Resume lesson/ });
  expect(resume).toHaveAttribute("href", "/learn/linux-devops?lesson=2");
  fireEvent.click(resume);
  expect(screen.getByRole("heading", { name: "Permissions" })).toBeVisible();
});
