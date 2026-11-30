import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const FORM_URL = "https://docs.google.com/forms/d/e/AbC123xy/viewform";
const EMBED_URL = `${FORM_URL}?embedded=true`;

// The page reads its env vars when the module loads, so each test imports a fresh copy.
async function renderPage(env: { ADVISER_GOOGLE_FORM_URL?: string; FOUNDERS_EMAIL?: string }) {
  vi.resetModules();
  vi.stubEnv("ADVISER_GOOGLE_FORM_URL", env.ADVISER_GOOGLE_FORM_URL ?? "");
  vi.stubEnv("FOUNDERS_EMAIL", env.FOUNDERS_EMAIL ?? "");
  const { default: Page, metadata } = await import("@/app/adviser-partners/page");
  render(<Page />);
  return { metadata };
}

const form = () => screen.queryByTitle("Adviser survey form");

describe("Adviser partners page", () => {
  // jsdom doesn't support opening and closing <dialog>, so fill in just enough of it.
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    };
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("shows the headline and every section", async () => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: FORM_URL, FOUNDERS_EMAIL: "founders@example.com" });

    expect(screen.getByRole("heading", { level: 1, name: /clients who arrive with their evidence already in order/i })).toBeInTheDocument();
    for (const name of ["What you receive", "What Beginly never does", "Data protection", "Help us build it"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
  });

  it("doesn't load anything from Google until the survey is opened", async () => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: FORM_URL });

    expect(form()).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each(["Take the survey", "Take the adviser survey"])("opens the Google Form on the page from \"%s\"", async (name) => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: `${FORM_URL}?usp=sharing` });
    fireEvent.click(screen.getByRole("button", { name }));

    expect(screen.getByRole("dialog", { name: "Adviser survey" })).toBeInTheDocument();
    expect(form()).toHaveAttribute("src", EMBED_URL);
    expect(document.documentElement.style.overflow).toBe("hidden");
  });

  it("closes from the close button and keeps the form loaded, so answers aren't lost", async () => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: FORM_URL });
    fireEvent.click(screen.getByRole("button", { name: "Take the survey" }));
    const loadedForm = form();
    fireEvent.click(screen.getByRole("button", { name: "Close survey" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Take the adviser survey" }));
    expect(form()).toBe(loadedForm);
  });

  it("closes when the area outside the pop-up is clicked", async () => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: FORM_URL });
    fireEvent.click(screen.getByRole("button", { name: "Take the survey" }));
    fireEvent.click(screen.getByText("Adviser survey"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["no form link is configured", undefined],
    ["the link can't be embedded", "https://forms.gle/AbC123xy"],
  ])("hides the survey buttons when %s", async (_, url) => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: url });

    expect(screen.queryByRole("button", { name: /take the (adviser )?survey/i })).not.toBeInTheDocument();
  });

  it("shows the email button with the configured address", async () => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: FORM_URL, FOUNDERS_EMAIL: " founders@example.com " });

    expect(screen.getByRole("link", { name: /email the founders/i }))
      .toHaveAttribute("href", expect.stringMatching(/^mailto:founders@example\.com\?subject=/));
  });

  it("hides the email button when no address is configured, rather than emailing 'undefined'", async () => {
    await renderPage({ ADVISER_GOOGLE_FORM_URL: FORM_URL });

    expect(screen.queryByRole("link", { name: /email the founders/i })).not.toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain("mailto:undefined");
  });

  it("sets its canonical URL", async () => {
    const { metadata } = await renderPage({ ADVISER_GOOGLE_FORM_URL: FORM_URL });

    expect(metadata.alternates?.canonical).toBe("/adviser-partners");
  });
});
