// Uses a new disposable H2 database per viewport. No URLs or accounts from production.
import { chromium, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile, access } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { createServer, request as proxyRequest } from "node:http";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";

const jar = resolve(
  process.env.LIFTMAS_REVIEW_JAR ||
    "../competition-portal-api/target/competition-portal-api-0.0.1-SNAPSHOT.jar",
);
await access(jar);
const out = resolve(process.env.LIFTMAS_EVIDENCE_DIR || "test-results/liftmas");
await mkdir(out, { recursive: true });
const root = "http://127.0.0.1:3126",
  base = root + "/liftmas",
  pub = "/public/competitions/liftmas-2026";
const env = {
  ...process.env,
  NO_PROXY: "127.0.0.1,localhost",
  no_proxy: "127.0.0.1,localhost",
  NEXT_TELEMETRY_DISABLED: "1",
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function ready(url, child) {
  for (let i = 0; i < 180; i++) {
    if (child.exitCode !== null)
      throw Error("Local service exited: " + child.exitCode);
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(1500) })).ok) return;
    } catch {}
    await pause(300);
  }
  throw Error("Local service failed to start: " + url);
}
async function stop(child) {
  if (!child || child.exitCode !== null) return;
  const stopped = new Promise((r) => child.once("exit", r));
  child.kill();
  await Promise.race([stopped, pause(3000)]);
  if (child.exitCode === null && child.signalCode === null)
    child.kill("SIGKILL");
}
async function run(name, viewport) {
  const temp = await mkdtemp(join(tmpdir(), "liftmas-smoke-"));
  const password = randomUUID(),
    report = [],
    failures = [];
  const log = createWriteStream(join(out, name + "-services.log"));
  const start = (cmd, args, options) => {
    const child = spawn(cmd, args, options);
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    return child;
  };
  let api, web, browser, host;
  const check = (s) => {
    report.push(s);
    console.log(name + " PASS " + s);
  };
  try {
    api = start(
      "java",
      [
        "-jar",
        jar,
        "--spring.profiles.active=review,liftmas-setup",
        "--server.port=8186",
      ],
      { cwd: temp, env: { ...env, LIFTMAS_REVIEW_PASSWORD: password } },
    );
    await ready("http://127.0.0.1:8186/api" + pub, api);
    web = start(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        "3106",
      ],
      {
        env: {
          ...env,
          API_INTERNAL_URL: "http://127.0.0.1:8186/api",
          COMPETITION_COOKIE_NAME: "liftmas_review",
        },
      },
    );
    await ready("http://127.0.0.1:3106/liftmas/es/login", web);
    // A second application owns the root and /api on the same origin, as on the target host.
    host = createServer((req, res) => {
      if (req.url !== "/liftmas" && !req.url.startsWith("/liftmas/")) {
        res.writeHead(200, { "content-type": "text/plain" });
        res.end("main-site-fixture");
        return;
      }
      const upstream = proxyRequest(
        {
          hostname: "127.0.0.1",
          port: 3106,
          path: req.url,
          method: req.method,
          headers: req.headers,
        },
        (r) => {
          res.writeHead(r.statusCode, r.headers);
          r.pipe(res);
        },
      );
      upstream.on("error", () => {
        res.writeHead(502);
        res.end();
      });
      req.pipe(upstream);
    });
    await new Promise((ok, no) => {
      host.once("error", no);
      host.listen(3126, "127.0.0.1", ok);
    });
    browser = await chromium.launch({
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
    const admin = await browser.newContext({ viewport }),
      visitor = await browser.newContext({ viewport });
    const page = await admin.newPage(),
      publicPage = await visitor.newPage();
    for (const p of [page, publicPage]) {
      p.setDefaultTimeout(10000);
      p.on("pageerror", (e) => failures.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 500) failures.push(r.status() + " " + r.url());
      });
    }
    const snap = async (p, label) => {
      await p.screenshot({
        path: join(out, name + "-" + label + ".png"),
        animations: "disabled",
      });
    };
    async function call(ctx, path, method = "GET", data) {
      const response = await ctx.request.fetch(base + "/api" + path, {
        method,
        data,
      });
      if (!response.ok())
        throw Error(
          method +
            " " +
            path +
            " " +
            response.status() +
            " " +
            (await response.text()).slice(0, 350),
        );
      return response.status() === 204 ? null : response.json();
    }
    async function login(p, username, pass, destination) {
      await p.goto(base + "/es/login");
      await p.locator("#login-username").fill(username);
      await p.locator("#login-password").fill(pass);
      await p.locator('button[type="submit"]').click();
      await expect(p).toHaveURL(new RegExp(destination + "$"));
    }
    async function newPassword(p) {
      await p.locator('[name="currentPassword"]').fill(password);
      await p.locator('[name="newPassword"]').fill(password + "a");
      await p.locator('[name="confirmation"]').fill(password + "a");
      await p.locator("form button").click();
    }
    await publicPage.goto(base);
    await expect(publicPage).toHaveURL(base + "/es");
    await expect(publicPage.locator("h1")).toContainText("Training");
    const partners = publicPage.locator("section").filter({
      has: publicPage.getByRole("heading", { name: "Aliados de Liftmas" }),
    });
    for (const image of await publicPage.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
    }
    await partners.screenshot({ path: join(out, name + "-sponsors.png") });
    await publicPage.locator("h1").scrollIntoViewIfNeeded();
    await publicPage.evaluate(() => window.scrollTo(0, 0));
    assert(
      await publicPage.evaluate(
        async () =>
          (await document.fonts.load('800 24px "Barlow Condensed"')).length > 0,
      ),
    );
    await snap(publicPage, "home");
    assert.equal(
      await (await visitor.request.get(root + "/api/auth/me")).text(),
      "main-site-fixture",
    );
    assert.equal(
      await (await visitor.request.get(root + "/")).text(),
      "main-site-fixture",
    );
    const paths = await publicPage
      .locator('link[rel="stylesheet"],script[src],img')
      .evaluateAll((els) => els.map((e) => e.href || e.currentSrc || e.src));
    assert(
      paths.length > 4 &&
        paths.every((s) => new URL(s).pathname.startsWith("/liftmas/")),
    );
    await publicPage.getByRole("button", { name: /^en$/i }).click();
    await expect(publicPage).toHaveURL(base + "/en");
    await publicPage.goto(base + "/en/events");
    await publicPage.reload();
    await expect(publicPage.locator("html")).toHaveAttribute("lang", "en");
    check(
      "Root separation, Spanish default, English direct refresh, scripts, styles, self-hosted font and brand images",
    );
    const competition = await call(visitor, pub),
      id = competition.id;
    const divisions = await call(visitor, pub + "/categories"),
      events = await call(visitor, pub + "/events");
    assert.equal(divisions.length, 4);
    assert.equal(events.length, 2);
    const [w1, w2] = events;
    await publicPage.goto(base + "/heats");
    await expect(publicPage).toHaveURL(base + "/es/heats");
    await expect(
      publicPage.getByText(/El heat 4 de Scaled hombres/),
    ).toBeVisible();
    assert.equal(w1.weightUnit, "KILOGRAMS");
    assert.equal(w1.tiebreakType, "NONE");
    assert.equal(w2.repsPerRound, 26);
    assert.deepEqual(
      w2.variations.map((v) => v.description.match(/\d+ kg/)[0]),
      ["30 kg", "50 kg", "45 kg", "60 kg"],
    );
    assert.deepEqual(await call(visitor, pub + "/athletes"), []);
    await publicPage.goto(base + "/es/events#event-" + w2.id);
    await publicPage
      .getByRole("button", { name: "Scaled mujeres", exact: true })
      .last()
      .click();
    await expect(
      publicPage.getByText("Peso de la barra: 30 kg.", { exact: true }),
    ).toBeVisible();
    check(
      "Empty roster, two workouts, four loads, division-specific public rules",
    );
    const ac = "/admin/competitions/" + id;
    await login(page, "admin@liftmas.test", password, "/admin");
    const session = (await admin.cookies()).find(
      (c) => c.name === "liftmas_session",
    );
    assert(session.httpOnly && session.path === "/liftmas");
    assert(
      !(await admin.cookies(root + "/")).some(
        (c) => c.name === "liftmas_session",
      ),
    );
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Panel de administración" }),
    ).toBeVisible();
    const sidebar = page.getByRole("navigation", { name: "Administración" });
    await sidebar.getByRole("link", { name: "Competencias", exact: true }).click();
    await expect(page).toHaveURL(base + "/admin/competitions");
    await sidebar.getByRole("link", { name: "WODs", exact: true }).click();
    await expect(page).toHaveURL(base + ac + "/events");
    await expect(page.getByRole("link", { name: "Resultados por heat" })).toHaveCount(2);
    await snap(page, "admin-wods");
    await page.goto(base + ac + "/athletes/new");
    await page.locator('[name="fullName"]').fill("Prueba A0");
    await page
      .locator('[name="categoryId"]')
      .selectOption(String(divisions[0].id));
    await page
      .getByRole("button", { name: "Crear atleta", exact: true })
      .click();
    await expect(page).toHaveURL(base + ac + "/athletes");
    const groups = [];
    for (const [g, division] of divisions.entries()) {
      const list = g === 0 ? [...(await call(admin, ac + "/athletes"))] : [];
      const n = [5, 3, 2, 3][g];
      for (let i = list.length; i < n; i++)
        list.push(
          await call(admin, ac + "/athletes", "POST", {
            fullName: "Prueba " + "ABCD"[g] + i,
            categoryId: division.id,
          }),
        );
      groups.push(list);
    }
    check(
      "Real admin login, scoped HTTP-only cookie, nested refresh and browser roster creation",
    );
    const athlete = groups[0][0],
      second = groups[0][1];
    await call(admin, ac + "/athlete-access", "POST", {
      athletes: [{ athleteId: athlete.id, username: "prueba.atleta" }],
      temporaryPassword: password,
    });
    const wod1heats = [];
    for (let i = 0; i < 2; i++) {
      const h = await call(admin, "/admin/events/" + w1.id + "/heats", "POST", {
        name: "Grupo inicial " + (i + 1),
        heatNumber: i + 1,
        capacity: 4,
        displayOrder: i + 1,
        status: "SCHEDULED",
        publicVisible: true,
        scheduledTime: "2026-12-05T08:" + ["00", "15"][i],
      });
      let lane = 0;
      for (const a of i === 0 ? groups[0].slice(0, 2) : groups[0].slice(2))
        await call(admin, "/admin/heats/" + h.id + "/assignments", "POST", {
          athleteId: a.id,
          positionNumber: ++lane,
        });
      wod1heats.push(await call(admin, "/admin/heats/" + h.id));
    }
    const judge = await call(admin, ac + "/judges", "POST", {
      fullName: "Juez de prueba",
      email: "judge@example.test",
      password,
      active: true,
    });
    const own = await call(
      admin,
      "/admin/heat-assignments/" + wod1heats[0].assignments[0].id + "/judge",
      "POST",
      { judgeId: judge.id },
    );
    const judgeCtx = await browser.newContext({ viewport }),
      judgePage = await judgeCtx.newPage();
    await login(judgePage, judge.email, password, "/change-password");
    await newPassword(judgePage);
    await expect(judgePage).toHaveURL(base + "/es/judge");
    await expect(
      judgePage.getByText(athlete.fullName, { exact: true }).first(),
    ).toBeVisible();
    const judgeAssignments = await call(judgeCtx, "/judge/assignments");
    assert.deepEqual(
      judgeAssignments.map((a) => a.id),
      [own.id],
    );
    await judgePage
      .locator("summary")
      .filter({ hasText: "Ingresar puntaje" })
      .click();
    await judgePage.locator('[name="weightValue"]').fill("80");
    await judgePage.getByRole("button", { name: "Revisar resultado" }).click();
    await judgePage.getByRole("button", { name: "Confirmar y enviar" }).click();
    await expect
      .poll(
        async () => {
          const response = await judgeCtx.request.get(
            base + "/api/judge/assignments/" + own.id + "/score",
          );
          return response.ok()
            ? (await response.json()).status
            : response.status();
        },
        { timeout: 10000 },
      )
      .toBe("SUBMITTED");
    const forbidden = await judgeCtx.request.post(
      base +
        "/api" +
        ac +
        "/events/" +
        w1.id +
        "/categories/" +
        divisions[0].id +
        "/heats/" +
        wod1heats[0].id +
        "/scores/publish",
      { data: { rows: [] } },
    );
    assert.equal(forbidden.status(), 403);
    const athleteCtx = await browser.newContext({ viewport }),
      athletePage = await athleteCtx.newPage();
    await login(athletePage, "prueba.atleta", password, "/change-password");
    await newPassword(athletePage);
    await expect(athletePage).toHaveURL(base + "/es/athlete");
    await expect(
      athletePage.getByRole("heading", { name: athlete.fullName }),
    ).toBeVisible();
    check(
      "Judge and athlete password changes, assignment scope, judge submission and admin-only publication",
    );
    const scoresPage = (w) => base + ac + "/events/" + w.id + "/scores";
    const publicBoard = (w) =>
      call(visitor, pub + "/leaderboard/events/" + w.id);
    await page.goto(scoresPage(w1));
    const lane = (id) => page.locator('[data-athlete="' + id + '"]');
    await lane(athlete.id).locator("input").first().fill("85");
    await lane(second.id).locator("input").first().fill("oops");
    await page.getByRole("button", { name: "Guardar todo en privado" }).click();
    await expect(lane(second.id).getByRole("alert")).toBeVisible();
    assert.equal(
      await lane(athlete.id).locator("input").first().inputValue(),
      "85",
    );
    await lane(second.id).locator("input").first().fill("85");
    await expect(
      page.getByRole("button", { name: "Publicar este heat" }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Guardar todo en privado" }).click();
    await expect(page.getByRole("status")).toContainText(
      "2 resultado(s) guardado",
    );
    await page.getByText(/Clasificación privada del WOD/).click();
    await expect(
      page.getByText("WOD #1 — " + athlete.fullName, { exact: false }),
    ).toBeVisible();
    await page
      .getByText("WOD #1 — " + athlete.fullName, { exact: false })
      .scrollIntoViewIfNeeded();
    await snap(page, "private-scores");
    assert(
      (await publicBoard(w1)).categories[0].rows.every(
        (r) => r.weightValue === null && r.scoreId === null,
      ),
    );
    assert.equal(
      (await call(athleteCtx, "/athlete/me")).standings.eventResults[0]
        .weightValue,
      null,
    );
    assert.equal(
      (await call(visitor, pub + "/athletes/" + athlete.id)).standing
        .eventResults[0].weightValue,
      null,
    );
    for (const [g, athletes] of groups.entries())
      for (const [i, a] of athletes.entries()) {
        if (g === 0 && i < 2) continue;
        await call(
          admin,
          "/admin/events/" + w1.id + "/athletes/" + a.id + "/score",
          "PUT",
          { weightValue: i === 2 ? 0 : 40 + i },
        );
      }
    await page.getByRole("button", { name: "Publicar este heat" }).click();
    await expect(page.getByRole("alertdialog")).toContainText(
      "Grupo inicial 1",
    );
    await page.getByRole("button", { name: "Confirmar publicación" }).click();
    await expect(page.getByRole("status")).toContainText(
      "2 resultado(s) publicado",
    );
    const visible = (await publicBoard(w1)).categories[0].rows.filter(
      (r) => r.scoreId !== null,
    );
    assert.deepEqual(
      visible.map((r) => r.rank),
      [1, 1],
    );
    check(
      "Retained invalid input, private bulk save, full-division preview, athlete/profile privacy and atomic heat publication",
    );
    await page.goto(base + ac + "/events/" + w2.id + "/heats");
    await expect(page.locator('[name="sourceEventId"]')).toHaveValue(
      String(w1.id),
    );
    await page.locator('[name="capacity-' + divisions[0].id + '"]').fill("2");
    await page.locator('[name="sourceEventId"]').scrollIntoViewIfNeeded();
    await snap(page, "generation-control");
    await page
      .getByRole("button", { name: "Generar heats por división" })
      .click();
    await expect(
      page.getByText("Heats generados por división.", { exact: true }),
    ).toBeVisible();
    const generated = await call(admin, "/admin/events/" + w2.id + "/heats");
    const women = generated.filter(
      (h) => h.assignments[0].categoryId === divisions[0].id,
    );
    assert.deepEqual(
      women.at(-1).assignments.map((a) => a.athleteId),
      [athlete.id, second.id],
    );
    assert.equal(
      new Set(generated.flatMap((h) => h.assignments.map((a) => a.athleteId)))
        .size,
      13,
    );
    await expect(
      page.getByRole("heading", { name: women[0].name.replace(/\s*\u00b7\s*/g, " — "), exact: true }),
    ).toBeVisible();
    await page
      .getByRole("heading", { name: women[0].name.replace(/\s*\u00b7\s*/g, " — "), exact: true })
      .scrollIntoViewIfNeeded();
    await snap(page, "generated-heats");
    check(
      "Existing generation control, four separate divisions, private WOD 1 source, strongest in final heat, 13 unique assignments",
    );
    await page.goto(scoresPage(w2));
    await page
      .getByLabel("Heat", { exact: true })
      .selectOption(String(women[1].id));
    const target = women[1].assignments;
    assert(target.every((a) => ![athlete.id, second.id].includes(a.athleteId)));
    for (const [i, a] of target.entries()) {
      await lane(a.athleteId).getByLabel("Repeticiones totales").fill("52");
      await lane(a.athleteId)
        .getByLabel(/Tiempo al completar/)
        .fill(i === 0 ? "3:15" : "3:05");
    }
    await call(
      admin,
      "/admin/events/" + w2.id + "/athletes/" + athlete.id + "/score",
      "PUT",
      { reps: 49 },
    );
    await page.getByRole("button", { name: "Guardar todo en privado" }).click();
    await expect(page.getByRole("status")).toContainText("guardado");
    await publicPage.goto(base + "/es/leaderboard/events/" + w2.id);
    assert.equal(await publicPage.getByText(/Resultados parciales/).count(), 0);
    await page.getByRole("button", { name: "Publicar este heat" }).click();
    await page.getByRole("alertdialog").scrollIntoViewIfNeeded();
    await snap(page, "confirm-heat");
    await page.getByRole("button", { name: "Confirmar publicación" }).click();
    await expect(page.getByRole("status")).toContainText("publicado");
    await expect(publicPage.getByText(/Resultados parciales/)).toBeVisible({
      timeout: 22000,
    });
    const final = (await publicBoard(w2)).categories[0].rows;
    assert.deepEqual(
      final.filter((r) => r.rank).map((r) => r.athleteId),
      target.map((a) => a.athleteId).reverse(),
    );
    assert(
      final
        .filter((r) => !r.rank)
        .every((r) => r.scoreId === null && r.reps === null),
    );
    const general = await call(visitor, pub + "/leaderboard");
    assert(general.categories[0].rows.some((r) => r.scoredEvents === 1));
    await publicPage.goto(
      base + "/es/leaderboard/events/" + w2.id + "?category=" + divisions[0].id,
    );
    await publicPage.reload();
    await expect(publicPage.getByText(/Resultados parciales/)).toBeVisible();
    await publicPage
      .locator("#category-" + divisions[0].id)
      .evaluate((section) => section.scrollIntoView({ block: "start" }));
    await expect(
      publicPage.getByRole("link", {
        name: target[1].athleteName,
        exact: true,
      }),
    ).toBeVisible();
    await expect(publicPage.getByText("52 reps", {exact: true}).filter({visible:true})).toHaveCount(2);
    await snap(publicPage, "standings");
    await page
      .getByRole("button", { name: "Cerrar sesión", exact: true })
      .click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto(scoresPage(w2));
    await expect(page.locator("#login-username")).toBeVisible();
    assert(failures.length === 0, failures.join("\n"));
    check(
      "Reseeded heat save/publish, round-two seconds, pending heat private, partial overall, nested leaderboard and logout",
    );
    await writeFile(
      join(out, name + ".json"),
      JSON.stringify(
        { viewport, checks: report, browserErrors: failures },
        null,
        2,
      ),
    );
  } finally {
    await browser?.close();
    if (host) {
      host.closeAllConnections();
      await new Promise((ok) => host.close(ok));
    }
    await stop(web);
    await stop(api);
    log.end();
    await rm(temp, { recursive: true, force: true });
  }
}
await run("desktop", { width: 1440, height: 960 });
await run("phone", { width: 390, height: 844 });
