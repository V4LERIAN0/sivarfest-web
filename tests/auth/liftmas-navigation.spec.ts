import { expect, test } from "@playwright/test";

test("the landing, sponsor marks, venue links and Spanish login render under /liftmas", async ({ page }) => {
  await page.goto("/liftmas/es");
  await expect(page.getByRole("heading", { name: "WODs del evento" })).toBeVisible();
  const mapLinks = page.getByRole("link", { name: "WodNSivar", exact: true });
  await expect(mapLinks).toHaveCount(2);
  for (const link of await mapLinks.all()) {
    await expect(link).toHaveAttribute("href", "https://maps.app.goo.gl/qX8NgR1CYkYYvT2N9");
  }
  const program = page.locator("section").filter({ has: page.getByRole("heading", { name: "Programa", exact: true }) });
  expect(await program.locator("time").first().evaluate(el => getComputedStyle(el).fontFamily))
    .toBe(await program.locator("li p").first().evaluate(el => getComputedStyle(el).fontFamily));

  const partners = page.locator("section").filter({ has: page.getByRole("heading", { name: "Aliados de Liftmas" }) });
  await partners.scrollIntoViewIfNeeded();
  await expect(partners.locator("li")).toHaveCount(10);
  for (const image of await partners.locator("img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(el => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await expect(partners.getByRole("link")).toHaveCount(10);
  await expect(partners.getByRole("link", { name: "El Granjero (Instagram)" })).toHaveAttribute("href", "https://www.instagram.com/huevoselgranjero/");
  await expect(partners.getByRole("link", { name: "RUCO Coffee Spot (Instagram)" })).toHaveAttribute("href", "https://www.instagram.com/ruco_coffee/");
  for (const link of await partners.getByRole("link").all()) {
    await expect(link).toHaveAttribute("href", /^https:\/\/www\.instagram\.com\/[\w.]+\/$/);
  }
  await expect(page.locator("body")).not.toContainText("\u00b7");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/liftmas/es/login");
  await expect(page.getByRole("heading", { name: "Accede al portal de Liftmas" })).toBeVisible();
  await expect(page.getByText("Acá podrás consultar toda la información que necesitas para el día de Liftmas desde un solo lugar.")).toBeVisible();
});

test("the three sidebar links open distinct pages and preserve each WOD's actions", async ({ page }) => {
  await page.goto("/liftmas/es/login");
  await page.locator("#login-username").fill("admin");
  await page.locator("#login-password").fill("test-password-123");
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/liftmas\/admin$/);
  const nav = page.getByRole("navigation", { name: "Administración" });
  for (const [label, path, heading] of [
    ["Competencias", "/admin/competitions", "Competencias"],
    ["WODs", "/admin/competitions/1/events", "WODs"],
    ["Panel", "/admin", "Panel de administración"],
  ]) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp("/liftmas" + path + "$"));
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(nav.locator('a[aria-current="page"]')).toHaveText(label);
    if (label === "WODs") {
      for (const [index, id] of [11, 22].entries()) {
        const row = page.getByRole("listitem").nth(index);
        for (const [action, destination] of [["Resultados por heat", "scores"], ["Administrar heats", "heats"], ["Editar WOD", "edit"]]) {
          await expect(row.getByRole("link", { name: action })).toHaveAttribute("href", `/liftmas${path}/${id}/${destination}`);
        }
        await expect(row.getByRole("button", { name: "Ocultar WOD" })).toBeVisible();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});
