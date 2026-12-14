// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../App";
import { useWorkspace } from "../state/useWorkspace";
import { initialWorkspace } from "../utils/model";
beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true),
  );
  vi.stubGlobal(
    "prompt",
    vi.fn(() => "QA Collection"),
  );
  useWorkspace.setState({ data: initialWorkspace(), storageError: "" });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});
describe("workspace UI", () => {
  it("renders onboarding and opens editable request tabs", () => {
    render(<App />);
    expect(screen.getByText("YOUR LOCAL API WORKBENCH")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create a request" }));
    expect(screen.getByLabelText("Request URL")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Request URL"), {
      target: { value: "https://example.com" },
    });
    expect(useWorkspace.getState().data.requests.at(-1)?.url).toBe(
      "https://example.com",
    );
    fireEvent.click(screen.getByRole("button", { name: "Duplicate" }));
    expect(useWorkspace.getState().data.tabs).toHaveLength(2);
  });
  it("creates collections and favorites existing requests", () => {
    render(<App />);
    fireEvent.click(screen.getByTitle("Create collection"));
    expect(useWorkspace.getState().data.collections.at(-1)?.name).toBe(
      "QA Collection",
    );
    fireEvent.click(screen.getAllByTitle("Favorite request")[0]);
    expect(useWorkspace.getState().data.requests[0].favorite).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Favorites" }));
    expect(screen.getByRole("heading", { name: "Favorites" })).toBeTruthy();
  });
  it("creates environment and switches themes", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Environments" }));
    fireEvent.click(screen.getByRole("button", { name: "+ New environment" }));
    expect(useWorkspace.getState().data.environments).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.change(screen.getByLabelText("Theme"), {
      target: { value: "light" },
    });
    expect(document.documentElement.dataset.theme).toBe("light");
  });
  it("requires confirmation for collection deletion", () => {
    render(<App />);
    fireEvent.click(screen.getByTitle("Delete collection"));
    expect(confirm).toHaveBeenCalled();
    expect(useWorkspace.getState().data.collections).toHaveLength(0);
  });
  it("opens command palette with keyboard shortcut", () => {
    render(<App />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(
      screen.getByRole("dialog", { name: "Command palette" }),
    ).toBeTruthy();
  });
});
