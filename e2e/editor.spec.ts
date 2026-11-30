import { expect, test } from "@playwright/test";

const editor = (page: import("@playwright/test").Page) => page.locator(".cm-content");

async function setLatex(page: import("@playwright/test").Page, text: string) {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  if (text) await page.keyboard.insertText(text);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(editor(page)).toBeVisible();
});

test("renders the default equation", async ({ page }) => {
  await expect(page.getByTestId("preview-output").locator(".katex")).toBeVisible();
});

test("inserts palette symbols at the cursor and updates the preview", async ({ page }) => {
  await setLatex(page, "");
  await page.getByRole("tab", { name: "Fractions" }).click();
  await page.getByRole("button", { name: "Insert fraction", exact: true }).click();
  await page.keyboard.type("a");
  await expect(editor(page)).toHaveText("\\frac{a}{}");

  await page.getByRole("tab", { name: "Greek" }).click();
  await page.getByRole("button", { name: "Insert alpha", exact: true }).click();
  await expect(editor(page)).toHaveText("\\frac{a\\alpha}{}");
  await expect(page.getByTestId("preview-output").locator(".mfrac")).toBeVisible();
});

test("searches symbols", async ({ page }) => {
  await page.keyboard.press("/");
  await expect(page.getByRole("searchbox", { name: "Search symbols" })).toBeFocused();
  await page.keyboard.type("integral");
  await expect(page.getByRole("button", { name: "Insert integral", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Insert alpha" })).toHaveCount(0);
});

test("shows parse errors without losing the last good render", async ({ page }) => {
  await setLatex(page, "\\frac{a}{");
  await expect(page.getByRole("alert").filter({ hasText: /expected/i })).toBeVisible();
  await setLatex(page, "x^2");
  await expect(page.getByRole("alert").filter({ hasText: /expected/i })).toHaveCount(0);
});

test("restores the draft after reload", async ({ page }) => {
  await setLatex(page, "E = mc^2");
  await page.waitForTimeout(600); // autosave debounce
  await page.reload();
  await expect(editor(page)).toHaveText("E = mc^2");
});

test("keeps a device history that can be reopened", async ({ page }) => {
  await setLatex(page, "e^{i\\pi} + 1 = 0");
  await page.waitForTimeout(1800); // history debounce
  await setLatex(page, "x^2");

  await page.getByRole("button", { name: "History" }).click();
  const sheet = page.getByRole("dialog", { name: "History" });
  await expect(sheet.getByRole("tab", { name: "Versions" })).toBeDisabled();
  const recent = sheet.getByRole("list", { name: "Recent equations on this device" });
  await expect(recent.getByRole("listitem")).toHaveCount(1);
  await recent.getByRole("button", { name: "Open" }).click();
  await expect(sheet).toBeHidden();
  await expect(editor(page)).toHaveText("e^{i\\pi} + 1 = 0");
});

test("opens a share link", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await setLatex(page, "\\sum_{n=1}^{\\infty} \\frac{1}{n^2}");
  await page.getByRole("button", { name: "Copy" }).click();
  await page.getByRole("menuitem", { name: /Share link/ }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain("/#eq=");

  await page.evaluate(() => localStorage.clear());
  await page.goto("about:blank");
  await page.goto(url);
  await expect(editor(page)).toHaveText("\\sum_{n=1}^{\\infty} \\frac{1}{n^2}");
});

test("exports a PNG", async ({ page }) => {
  await page.getByRole("button", { name: "Export" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /PNG — white/ }).click();
  expect((await download).suggestedFilename()).toBe("equation.png");
});
