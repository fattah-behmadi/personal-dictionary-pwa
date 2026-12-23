// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../app/App";
import { readLibrary } from "../../infrastructure/persistence/pouchLibraryRepository";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("opens an empty installation with persisted, searchable lesson samples and linked examples", async () => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  location.hash = "/library";
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole("button", { name: "make a decision" });
  expect((await readLibrary()).records).toHaveLength(102);
  await user.type(
    screen.getByRole("searchbox", { name: "Search your local library" }),
    "make a decision",
  );
  await screen.findByText("02 · LINKED EXAMPLES");
  await user.click(screen.getByRole("button", { name: "Open entry" }));
  expect(
    await screen.findByRole("heading", { name: "make a decision" }),
  ).toBeTruthy();
  expect(screen.getByText("تصمیم گرفتن")).toBeTruthy();
  expect(screen.getByText("I need to make a decision.")).toBeTruthy();
  expect(
    screen.getByText("I need to make a decision about my course."),
  ).toBeTruthy();
}, 15000);
