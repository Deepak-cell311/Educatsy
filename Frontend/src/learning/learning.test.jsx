import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { AuthContext } from "../context/authprovider";
import LearningApp from "./LearningApp";
import { retrieveAnswer } from "./assistant";
const open = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{ authUser: null, logout: vi.fn() }}>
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

test("study plan uses actual progress, goal and time with stable lesson links", () => {
  localStorage.setItem("aarohlearn-demo-progress-v1", JSON.stringify({"linux-devops-0":true}));
  open("/explore?view=progress");
  expect(screen.getByText("1/12")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Learning goal"),{target:{value:"DevOps"}});
  fireEvent.change(screen.getByLabelText("Available minutes"),{target:{value:"10"}});
  expect(screen.getByText("10 of 10 estimated minutes")).toBeVisible();
  expect(screen.getByRole("link",{name:"Permissions",exact:true})).toHaveAttribute("href","/learn/linux-devops?lesson=2");
  expect(screen.queryByRole("link",{name:"Paths and files",exact:true})).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Learning goal"),{target:{value:"Data"}});
  expect(screen.getByRole("link",{name:"Tables & keys",exact:true})).toBeVisible();
});
test("actual simulation resolves relative and absolute paths", () => {
  open("/learn/linux-devops?lesson=4");
  fireEvent.change(screen.getByLabelText("Working directory"),{target:{value:"/tmp"}});
  expect(screen.getByText("Wrong or missing service log")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Log path"),{target:{value:"/srv/payments/logs/app.log"}});
  expect(screen.getByText("Correct service log")).toBeVisible();
});
test("responsive simulation computes overflow and adaptive fit", () => {
  open("/learn/web-development?lesson=4");
  expect(screen.getByText(/3 columns · Horizontal overflow/)).toBeVisible();
  fireEvent.change(screen.getByLabelText("Layout"),{target:{value:"auto"}});
  expect(screen.getByText(/2 columns · Fits/)).toBeVisible();
});
test("SQL simulation filters and sorts actual fixture rows", () => {
  open("/learn/data-foundations?lesson=4");
  fireEvent.change(screen.getByLabelText("Status"),{target:{value:"active"}});
  fireEvent.change(screen.getByLabelText("Minimum score"),{target:{value:"70"}});
  fireEvent.change(screen.getByLabelText("Order"),{target:{value:"desc"}});
  expect(screen.getByText(/2 matching rows · Target query matched/)).toBeVisible();
  expect(screen.getAllByRole("row").map(row=>row.textContent)).toEqual(["LearnerActiveScore","AshaYes82","KabirYes75"]);
});


test("guest saves goal/time and bookmark and restores across remount", async ()=>{
  const first=open("/explore?view=progress");
  fireEvent.change(screen.getByLabelText("Learning goal"),{target:{value:"Data"}});
  fireEvent.change(screen.getByLabelText("Available minutes"),{target:{value:"30"}});
  fireEvent.click(screen.getByRole("button",{name:"Save study preferences"}));
  await waitFor(()=>expect(screen.getByText("Study preferences saved.")).toBeVisible());
  first.unmount();
  const second=open("/learn/linux-devops");
  fireEvent.click(screen.getByRole("button",{name:"Save lesson",exact:true}));
  await waitFor(()=>expect(screen.getByRole("button",{name:"Remove saved lesson"})).toHaveAttribute("aria-pressed","true"));
  second.unmount();
  open("/explore?view=progress");
  expect(screen.getByLabelText("Learning goal")).toHaveValue("Data");
  expect(screen.getByLabelText("Available minutes")).toHaveValue("30");
  const saved=screen.getByRole("heading",{name:"Saved lessons"}).parentElement;
  expect(saved.querySelector("a")).toHaveAttribute("href","/learn/linux-devops?lesson=1");
});

test("wrong answer opens lesson-specific practice without granting completion", () => {
  open("/learn/linux-devops?lesson=2");
  const mark = screen.getByRole("button", {name:"Mark complete"});
  fireEvent.click(screen.getByRole("button", {name:"Full access", exact:true}));
  const practice = screen.getByRole("region", {name:"Targeted practice"});
  expect(practice).toHaveTextContent("middle digit describes the group");
  fireEvent.click(within(practice).getByRole("button", {name:"Read and write"}));
  expect(within(practice).getByRole("status")).toHaveTextContent("try this practice question again");
  fireEvent.click(within(practice).getByRole("button", {name:"Read only"}));
  expect(within(practice).getByRole("status")).toHaveTextContent("group digit is 4");
  expect(mark).toBeDisabled();
  expect(localStorage.getItem("aarohlearn-demo-progress-v1")).toBeNull();
  fireEvent.click(screen.getByRole("button", {name:"Read and execute",exact:true}));
  expect(mark).toBeEnabled();
  expect(screen.queryByRole("region", {name:"Targeted practice"})).not.toBeInTheDocument();
});

test("practice state is cleared when switching lessons", () => {
  open("/learn/linux-devops");
  fireEvent.click(screen.getByRole("button", {name:"chmod",exact:true}));
  fireEvent.click(within(screen.getByRole("region", {name:"Targeted practice"})).getByRole("button", {name:"Print working directory (pwd)"}));
  fireEvent.click(screen.getByRole("button",{name:/Permissions$/}));
  expect(screen.queryByRole("region", {name:"Targeted practice"})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", {name:"Full access",exact:true}));
  expect(screen.getByRole("region", {name:"Targeted practice"})).toHaveTextContent("mode 640");
  expect(within(screen.getByRole("region", {name:"Targeted practice"})).queryByRole("status")).not.toBeInTheDocument();
});
