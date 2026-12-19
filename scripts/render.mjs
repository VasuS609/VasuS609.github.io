import { chromium } from "playwright-core";
import { createServer } from "node:http";
import fs from "node:fs";
import { extname } from "node:path";
import assert from "node:assert/strict";
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const f = "dist" + (url.pathname === "/" ? "/index.html" : url.pathname);
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "Content-Type",
    {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript",
      ".css": "text/css",
      ".woff2": "font/woff2",
      ".jpg": "image/jpeg",
      ".png": "image/png",
      ".svg": "image/svg+xml",
      ".pdf": "application/pdf",
    }[extname(f)] || "text/plain",
  );
  res.end(fs.readFileSync(f));
});
server.listen(4147, "127.0.0.1");
const url = process.argv[2] || "http://127.0.0.1:4147/";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(8000);
  if (!process.argv[2]) {
    await p.goto(url + "resume.html");
    await p.evaluate(() => document.fonts.ready);
    await p.pdf({
      path: "dist/resume.pdf",
      format: "A4",
      printBackground: true,
      margin: { top: "15mm", bottom: "15mm", left: "15mm", right: "15mm" },
    });
    await p.setViewportSize({ width: 1200, height: 630 });
    await p.goto(url);
    await p.addStyleTag({
      content:
        "header,footer,main>:not(.identity):not(.bio){display:none!important}body{display:grid;min-height:100vh;align-items:center}.bio{font-size:25px}h1{font-size:92px}.role{color:var(--accent);font-size:29px}.identity img{height:140px;width:140px}",
    });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: "dist/og.png" });
  }
  fs.mkdirSync(".audit", { recursive: true });
  for (const width of [1440, 360, 768]) {
    await p.setViewportSize({ width, height: 940 });
    await p.goto(url);
    for (const mode of ["dark", "light"]) {
      await p.selectOption("#theme", mode);
      await p.reload();
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(250);
      assert.equal(await p.getAttribute("html", "data-theme"), mode);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
      assert.equal(await p.locator(".projects").count(), 1);
      assert.equal(
        await p
          .locator('a:not([href^="#"]):not([target="_blank"]), a[download]')
          .count(),
        0,
      );
      assert.equal(
        await p.locator("nav a.primary").getAttribute("href"),
        JSON.parse(fs.readFileSync("data/profile.json")).resume,
      );
      await p.screenshot({ path: ".audit/" + mode + width + ".png" });
      if (width === 1440)
        await p.screenshot({
          path: ".audit/" + mode + "-all.png",
          fullPage: true,
        });
    }
  }
  for (const btn of await p.locator(".switch button").all()) {
    await btn.click();
    assert.equal(await btn.getAttribute("aria-pressed"), "true");
    const visible = p.locator(".calendar:not([hidden])");
    assert.equal(
      await visible.getAttribute("id"),
      await btn.getAttribute("aria-controls"),
    );
    await visible.locator("img").evaluate((img) => img.decode());
    if ((await visible.getAttribute("id")) === "Codeforces") {
      await visible.locator("..").screenshot({ path: ".audit/codeforces.png" });
    }
  }
  for (const btn of await p.locator("[data-preview]").all()) {
    await btn.click();
    await p.locator("dialog img").evaluate((i) => i.decode());
    await p.keyboard.press("Escape");
  }
  for (const path of [
    "contributions.html",
    "practice-tracker.html",
    "zenora.html",
    "resume.html",
    "resume.pdf",
    "og.png",
  ])
    assert((await p.request.get(url + path)).ok());
  console.log(
    "Verified layouts, previews, activity, case studies, PDF and social card",
  );
} finally {
  await b.close();
  server.close();
}
