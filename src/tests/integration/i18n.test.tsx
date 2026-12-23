// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../app/App";
import {
  changeLanguage,
  detectLanguage,
  formatDate,
  i18n,
  languageStorageKey,
  resources,
  resolveLanguage,
} from "../../i18n";
import { translateMessage, translateSearchReason } from "../../i18n/messages";
import { newRecord } from "../../models/library/records";

beforeEach(async () => {
  await changeLanguage("en");
  location.hash = "/library";
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await changeLanguage("en");
});

function leaves(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, child]) => leaves(child, prefix ? `${prefix}.${key}` : key),
  );
}
describe("English and Farsi interface", () => {
  it("provides matching, nonempty translations and placeholders for every namespace", () => {
    expect(Object.keys(resources.en).sort()).toEqual(
      Object.keys(resources.fa).sort(),
    );
    for (const namespace of Object.keys(
      resources.en,
    ) as (keyof typeof resources.en)[]) {
      expect(leaves(resources.en[namespace]).sort()).toEqual(
        leaves(resources.fa[namespace]).sort(),
      );
      for (const key of leaves(resources.en[namespace])) {
        const english = i18n.getResource("en", namespace, key) as string;
        const persian = i18n.getResource("fa", namespace, key) as string;
        expect(persian.trim()).not.toBe("");
        expect(
          [...english.matchAll(/{{(.*?)}}/g)].map((m) => m[1]).sort(),
        ).toEqual([...persian.matchAll(/{{(.*?)}}/g)].map((m) => m[1]).sort());
      }
    }
  });
  it("switches live, persists the preference, updates document direction, and preserves a draft", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("searchbox", { name: "Search your local library" });
    await user.click(screen.getByRole("button", { name: "Add entry" }));
    await user.type(
      screen.getByRole("textbox", { name: "Headword or title *" }),
      "take",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Interface language" }),
      "fa",
    );
    expect(document.documentElement.lang).toBe("fa");
    expect(document.documentElement.dir).toBe("rtl");
    expect(localStorage.getItem(languageStorageKey)).toBe("fa");
    expect(detectLanguage()).toBe("fa");
    const headword = screen.getByRole("textbox", {
      name: "واژه یا عنوان *",
    }) as HTMLInputElement;
    expect(headword.value).toBe("take");
    expect(headword.dir).toBe("ltr");
    const type = screen.getByRole("combobox", {
      name: "نوع محتوا",
    }) as HTMLSelectElement;
    await user.selectOptions(type, "idiom");
    expect(type.value).toBe("idiom");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "زبان رابط کاربری" }),
      "en",
    );
    expect(document.documentElement.dir).toBe("ltr");
    expect(
      (
        screen.getByRole("textbox", {
          name: "Headword or title *",
        }) as HTMLInputElement
      ).value,
    ).toBe("take");
  });
  it.each([
    ["/library", "واژه‌هایی که ارزش نگه‌داشتن دارند."],
    ["/assistant", "همراه یادگیری زبان شما"],
    ["/reports", "کتابخانه شما در یک نگاه"],
    ["/settings", "همگام‌سازی و تنظیمات"],
    ["/trash", "زباله‌دان شما"],
    ["/entry/missing", "رکورد روی این دستگاه پیدا نشد"],
  ])("renders the Farsi page at %s", async (route, title) => {
    await changeLanguage("fa");
    location.hash = route;
    render(<App />);
    expect(await screen.findByRole("heading", { name: title })).toBeTruthy();
  });
  it("handles language variants, unsupported languages, date formatting, and storage failure", async () => {
    expect(resolveLanguage("fa-IR")).toBe("fa");
    expect(resolveLanguage("fr-FR")).toBe("en");
    await changeLanguage("fa");
    expect(formatDate("2026-01-02T12:00:00Z")).toBe(
      new Date("2026-01-02T12:00:00Z").toLocaleDateString("fa-IR"),
    );
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage disabled");
    });
    await expect(changeLanguage("en")).resolves.toBeDefined();
    expect(document.documentElement.dir).toBe("ltr");
  });
  it("localizes errors, plural counts and search explanations without changing record data", async () => {
    const record = newRecord();
    const original = structuredClone(record);
    await changeLanguage("fa");
    expect(translateSearchReason("Exact headword or saved form")).toBe(
      "واژه یا شکل ذخیره‌شده دقیق",
    );
    expect(translateSearchReason("Sentence contains “take”")).toBe(
      "جمله شامل «take» است",
    );
    expect(
      translateMessage("Mistral rejected the API key. Replace it in Settings."),
    ).toContain("کلید API");
    expect(
      translateMessage(
        "Mistral request failed (HTTP 403). Check your model and account permissions.",
      ),
    ).toContain("403");
    expect(i18n.t("library:resultCount", { count: 2 })).toBe("2 نتیجه");
    expect(record).toEqual(original);
    await changeLanguage("en");
    expect(i18n.t("library:resultCount", { count: 1 })).toBe("1 result");
    expect(i18n.t("library:resultCount", { count: 2 })).toBe("2 results");
  });
});
