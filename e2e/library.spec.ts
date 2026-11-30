import { expect, test } from "@playwright/test";

test("sign up, save an equation, publish it, and delete it", async ({ page, browser }) => {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;

  // Sign up
  await page.goto("/sign-up?next=/");
  await page.getByLabel("Name").fill("E2E User");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();

  // Write and save
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText("a^2 + b^2 = c^2");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Pythagoras");
  await dialog.getByRole("switch").click(); // public
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/edit\/[A-Za-z0-9_-]{12}$/);
  const id = page.url().split("/").pop()!;
  await expect(page.getByText("All changes saved")).toBeVisible();

  // Edit + save with keyboard shortcut
  await page.locator(".cm-content").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" \\quad");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.getByText("All changes saved")).toBeVisible();

  // Version history: two versions, restore the first, then put the edit back
  await page.getByRole("button", { name: "History" }).click();
  const sheet = page.getByRole("dialog", { name: "History" });
  const versions = sheet.getByRole("list", { name: "Saved versions" });
  await expect(versions.getByText(/^Version 2 · Pythagoras/)).toBeVisible();
  await expect(versions.getByText(/^Version 1 · Pythagoras/)).toBeVisible();
  await sheet.getByRole("button", { name: "Restore version 1" }).click();
  await expect(versions.getByText("Restored from version 1")).toBeVisible();
  await expect(page.locator(".cm-content")).toHaveText("a^2 + b^2 = c^2");
  await sheet.getByRole("button", { name: "Restore version 2" }).click();
  await expect(versions.getByText("Restored from version 2")).toBeVisible();
  await expect(page.locator(".cm-content")).toHaveText("a^2 + b^2 = c^2 \\quad");
  await page.keyboard.press("Escape");
  await expect(page.getByText("All changes saved")).toBeVisible();

  // Public page is visible to anonymous visitors
  const anon = await browser.newContext();
  const anonPage = await anon.newPage();
  await anonPage.goto(`/e/${id}`);
  await expect(anonPage.getByRole("heading", { name: "Pythagoras" })).toBeVisible();
  await expect(anonPage.getByText("a^2 + b^2 = c^2 \\quad")).toBeVisible();
  await anon.close();

  // Library lists it; delete it
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Pythagoras" })).toBeVisible();
  await page.getByRole("button", { name: "Actions for Pythagoras" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No equations yet")).toBeVisible();
});

test("protected pages redirect to sign-in", async ({ page }) => {
  await page.goto("/library");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Flibrary/);
});

test("rejects bad credentials", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /invalid/i })).toBeVisible();
});
