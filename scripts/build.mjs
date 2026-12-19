import fs from "node:fs";
import { init } from "./theme.mjs";
import { unique } from "./normalize.mjs";
const read = (name) => JSON.parse(fs.readFileSync("data/" + name + ".json"));
const p = read("profile"),
  meta = read("generated/meta");
const source = (key, empty = {}) =>
  fs.existsSync("data/generated/" + key + ".json")
    ? read("generated/" + key)
    : empty;
const gh = source("github"),
  lc = source("leetcode"),
  cf = source("codeforces"),
  catalog = source("projects", []);
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const link = (url, label) =>
  /^https:\/\//.test(url)
    ? `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} <span class="external" aria-hidden="true"></span></a>`
    : "";
const date = (d) =>
  new Date(d).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const git = "https://github.com/" + p.github,
  leet = "https://leetcode.com/u/" + p.leetcode + "/",
  forces = "https://codeforces.com/profile/" + p.codeforces;
const links = { GitHub: git, Codeforces: forces, LeetCode: leet, ...p.links };
const merged = gh.prs.filter((pr) => pr.state === "MERGED");
const all = unique([
  ...p.projects,
  ...catalog.map((r) => ({ name: r.repo, repo: r.repo })),
]).map((v) => {
  const r = catalog.find((r) => r.repo === v.repo) || {};
  return {
    ...r,
    ...v,
    description: v.description || r.description,
    tags:
      v.tags ||
      [...(r.languages || []), ...(r.topics || [])]
        .filter((x) => x !== "portfolio")
        .slice(0, 4),
  };
});
const out = "dist/";
fs.mkdirSync(out, { recursive: true });
const put = (path, html) => fs.writeFileSync(out + path, html);
for (const name of [
  "fonts",
  "theme.css",
  "layout.css",
  "ui.js",
  "avatar.jpg",
  ...p.projects.filter((x) => x.image).map((x) => x.image + ".png"),
])
  fs.cpSync(name, out + name, { recursive: true });
const updated = Object.values(meta)
  .map((m) => m.fetchedAt)
  .filter(Boolean)
  .sort()
  .at(-1);
const theme = `<select aria-label="Color theme" id="theme"><option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option></select>`;
const top = `<header><div><small>${p.location} · <time id="ist">IST</time></small>${theme}</div></header>`;
const footer = `<footer><a target="_blank" rel="noopener noreferrer" href="mailto:${p.email}">${p.email}</a><small>${updated ? "Data refreshed " + date(updated) : ""}</small><a target="_blank" rel="noopener noreferrer" href="/resume.html">Print résumé</a><a href="#top">Back to top</a></footer>`;
const pages = [];
function page(path, label, body) {
  const title = esc(p.name + " — " + label),
    url = p.site + "/" + path;
  pages.push(url);
  put(
    path || "index.html",
    `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><script>${init}</script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${esc(p.bio)}">
<link rel="canonical" href="${url}"><link rel="icon" href="/avatar.jpg">
<meta property="og:title" content="${title}"><meta property="og:description" content="${esc(p.bio)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${p.site}/og.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:image" content="${p.site}/og.png">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Person", name: p.name, jobTitle: p.title, url: p.site, sameAs: Object.values(links), alumniOf: { "@type": "EducationalOrganization", name: p.education } })}</script>
<link rel="preload" href="/fonts/source-serif-4.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/dm-sans.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/layout.css">
<script defer src="/ui.js"></script>${p.analytics.enabled ? '<script defer data-domain="' + esc(p.analytics.domain) + '" src="https://plausible.io/js/script.js"></script>' : ""}</head>
<body id="top"><a href="#main" class="skip">Skip to content</a>${top}<main id="main">${path ? '<a target="_blank" rel="noopener noreferrer" href="/" class="back">← Portfolio</a>' : ""}${body}</main>${footer}</body></html>`,
  );
}
const nav = `<nav><a target="_blank" rel="noopener noreferrer" href="${esc(p.resume)}" class="button primary">Résumé</a><button id="email" data-email="${p.email}">Copy email</button>${Object.entries(
  links,
)
  .map(([k, v]) => link(v, k))
  .join("")}<span role="status" id="toast"></span></nav>`;
const hero = `<div class="identity"><img src="/avatar.jpg" width="86" height="86" alt="Vasu Sahu’s GitHub avatar"><div><h1>${p.name}</h1><div class="role">${p.title}</div></div>${p.availability.enabled ? '<small class="chip">' + esc(p.availability.text) + "</small>" : ""}</div><p class="bio">${esc(p.bio)}</p>`;
function tile(key, url, name, value, sub) {
  if (value == null) return "";
  const day = meta[key].fetchedAt;
  return `<a target="_blank" rel="noopener noreferrer" class="tile" href="${url}" data-date="${day}" title="Updated ${date(day)}"><span>${name}</span><strong>${value}</strong><small>${sub}</small></a>`;
}
const stats = `<div class="stats">${tile("leetcode", leet, "LeetCode solved", lc.solved?.All, lc.solved ? `${lc.solved.Easy} E · ${lc.solved.Medium} M · ${lc.solved.Hard} H` : "")}${tile("leetcode", leet, "LeetCode rating", Math.round(lc.rank?.rating) || null, lc.rank?.attendedContestsCount + " contests")}${tile("codeforces", forces, "Codeforces", cf.rating, "Peak " + cf.maxRating)}${tile("github", "/contributions.html", "Merged PRs", merged.length, gh.total + " contributions")}</div>`;
const note = Object.entries(meta)
  .filter(([, v]) => v.status !== "ok")
  .map(
    ([k, v]) =>
      `<small>${{ leetcode: "LeetCode", codeforces: "Codeforces", projects: "Projects", github: "GitHub" }[k]} unavailable${v.fetchedAt ? ", showing data from " + date(v.fetchedAt) : ""}.</small>`,
  )
  .join("");
const charts = [
  ["GitHub", gh.days, "contributions", git],
  ["LeetCode", lc.days, "submissions", leet],
  ["Codeforces", cf.days, "submissions", forces],
].filter((a) => a[1]);
function heat([name, days, unit, url], index) {
  const map = new Map(days),
    end = Date.parse(meta[name.toLowerCase()].fetchedAt);
  let sum = 0,
    active = 0,
    paths = ["", "", "", "", ""],
    counts = [],
    months = "",
    month = -1;
  const start = end - (364 + new Date(end).getUTCDay()) * 86400000;
  for (let t = start, i = 0; t <= end; t += 86400000, i++) {
    const d = new Date(t),
      day = d.toISOString().slice(0, 10),
      n = map.get(day) || 0,
      x = Math.floor(i / 7) * 14;
    sum += n;
    if (n) active++;
    if (i % 7 === 0 && d.getUTCMonth() !== month && x < 718) {
      month = d.getUTCMonth();
      if (i > 0 || d.getUTCDate() < 10)
        months += `<text x="${x}" y="12">${d.toLocaleString("en", { month: "short", timeZone: "UTC" })}</text>`;
    }
    counts.push(n);
    paths[!n ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4] +=
      `M${x} ${22 + (i % 7) * 14}h11v11h-11Z`;
  }
  const summary = `${sum} ${unit} · ${active} active days`;
  const tokens = fs
    .readFileSync("theme.css", "utf8")
    .match(/:root[^{}]*\{[^}]+\}/g);
  const levels = ["raised", "low", "mid", "high", "accent"];
  const file = name + ".svg";
  put(
    file,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 740 120">
  <style>${tokens[0]} @media(prefers-color-scheme:light){${tokens[1].replace(/:root[^{]+/, ":root")}}
  text{font:11px monospace;fill:var(--soft)}</style>
  ${months}${paths.map((d, i) => (d ? `<path fill="var(--${levels[i]})" d="${d}"/>` : "")).join("")}</svg>`,
  );
  return `<div id="${name}" class="calendar" ${index ? "hidden" : ""}><div class="graph" tabindex="0" role="region" aria-label="${name} activity"><img width="740" height="120" src="/${file}" data-start="${start}" data-values="${counts}" data-unit="${unit}" alt="${name}, ${date(start)} to ${date(end)}, ${summary}"></div><small>${summary}</small> ${link(url, name)}</div>`;
}
const activity = charts.length
  ? `<section><div class="bar"><h2>Activity</h2><div class="switch">${charts.map(([name], i) => `<button aria-pressed="${!i}" aria-controls="${name}">${name}</button>`).join("")}</div></div>${charts.map(heat).join("")}</section>`
  : "";
const chips = (list) =>
  list.map((t) => `<span class="chip">${esc(t)}</span>`).join("");
const stack = `<section><h2>Tech stack</h2>${Object.entries(p.stack)
  .map(
    ([k, a]) => `<div class="stack"><h3>${k}</h3><div>${chips(a)}</div></div>`,
  )
  .join("")}</section>`;
const issues = gh.issues || [];
function entry(item, kind, featured = false) {
  const related = (item.related || [])
    .map((i) =>
      link(i.url, (i.repo === item.repo ? "Issue" : i.repo) + " #" + i.number),
    )
    .join(" · ");
  const summary = p.summaries[item.repo + "#" + item.number] || item.summary;
  const status = item.state.toLowerCase();
  return `<div class="record"><div class="pr">${link(item.url, kind + " #" + item.number + " · " + item.title)}<time datetime="${item.date}">${date(item.date)}</time></div>${featured && summary ? "<p>" + esc(summary) + "</p>" : ""}<div class="meta">${status}${related ? " · " + related : ""}</div></div>`;
}
const groups = Object.groupBy(merged, (pr) => pr.repo);
const oss = `<section><h2>Open source</h2>${Object.entries(groups)
  .map(
    ([repo, items]) =>
      `<article><div class="bar"><h3>${esc(repo)}</h3><small>${items.length} merged</small></div>${items
        .slice(0, 2)
        .map((pr) => entry(pr, "PR", true))
        .join("")}</article>`,
  )
  .join(
    "",
  )}<a target="_blank" rel="noopener noreferrer" href="/contributions.html">All ${gh.prs.length} pull requests and ${issues.length} issues ↗</a></section>`;
const work = Object.groupBy(
  [...gh.prs, ...issues].sort((a, b) => b.date.localeCompare(a.date)),
  (x) => x.repo,
);
page(
  "contributions.html",
  "Open source",
  `<h1>Open source</h1><p class="bio">My pull requests and issues in GitHub organization repositories. Dates show when I opened an issue or pull request, or when a pull request merged.</p>${Object.entries(
    work,
  )
    .map(
      ([repo, list]) =>
        `<section><h2>${esc(repo)}</h2>${list.map((item) => entry(item, item.related ? "PR" : "Issue")).join("")}</section>`,
    )
    .join("")}`,
);

function project(v) {
  return `<article id="${v.study || esc(v.repo || v.name.replaceAll(" ", "-"))}"><div class="bar"><h3>${esc(v.name)}</h3>${v.pushedAt ? "<small>" + date(v.pushedAt) + "</small>" : ""}</div>
${v.description && v.description.trim() !== "GitHub." ? "<p>" + esc(v.description) + "</p>" : ""}<div>${chips(v.tags)}</div>
<div class="actions">${v.study ? '<a target="_blank" rel="noopener noreferrer" href="/' + v.study + '.html">Case study</a>' : ""}${link(v.demo, "Demo")}${link(v.url, "Code")}${v.image ? '<button data-preview="' + v.image + '.png">Preview</button>' : ""}</div></article>`;
}
const projects = `<section><h2>Selected projects</h2><div class="projects">${all.map(project).join("")}</div>${link(git + "?tab=repositories", "All repositories")}</section>`;
const experience = `<section><h2>Experience &amp; recognition</h2>${p.experience.map((e) => `<article class="event"><h3>${esc(e.name)}</h3><small>${esc(e.role)} ${e.date ? esc(e.date) : ""}</small><p>${esc(e.description)}</p></article>`).join("")}<h3>Beyond code</h3><p>${esc(p.beyond)}</p></section>`;
const writing = p.posts.length
  ? "<section><h2>Writing</h2>" +
    p.posts
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3)
      .map(
        (v) =>
          `<article>${link(v.url, v.title)} <time>${date(v.date)}</time></article>`,
      )
      .join("") +
    "</section>"
  : "";
page(
  "",
  p.title,
  hero +
    nav +
    stats +
    note +
    activity +
    stack +
    oss +
    projects +
    experience +
    writing +
    '<dialog aria-label="Project preview"><form method="dialog"><button>Close</button></form><img alt=""></dialog>',
);
for (const v of all.filter((v) => v.study)) {
  const a = v.details || {},
    flow = a.flow || [],
    diagram = flow.length
      ? `<svg class="diagram" role="img" aria-label="${flow.join(" to ")}" viewBox="0 0 570 68">${flow.map((item, i) => `<rect x="${200 * i}" y="4" width="170" height="60" rx="9"/><text x="${85 + 200 * i}" y="40">${esc(item)}</text>${i < 2 ? '<text x="' + (185 + 200 * i) + '" y="40">→</text>' : ""}`).join("")}</svg>`
      : "";
  const field = (value) =>
    value && !value.startsWith("TODO:") ? "<p>" + esc(value) + "</p>" : "";
  page(
    v.study + ".html",
    v.name,
    `<div class="study"><h1>${esc(v.name)}</h1>${link(v.url, "Repository")} ${link(v.demo, "Demo")}<section><h2>Problem</h2>${field(a.problem)}</section>
<section><h2>What I built</h2>${field(v.excerpt?.startsWith(v.name) ? v.excerpt.split(". Enter")[0] + "." : v.description)}${v.excerpt ? link(v.url + "#readme", "Read the project overview") : ""}</section>
<section><h2>Architecture</h2>${diagram}</section><section><h2>Tech stack</h2>${chips(a.stack || v.tags)}</section>
<section><h2>Key decisions and trade-offs</h2>${field(a.decision)}</section>
<section><h2>Challenges</h2>${field(a.challenge)}</section><section><h2>Result${field(a.next) ? " and what I’d improve" : ""}</h2>${field(a.result)}${field(a.next)}</section></div>`,
  );
}
page(
  "resume.html",
  "Résumé",
  hero +
    "<p>" +
    p.email +
    " · " +
    git +
    "</p>" +
    stack +
    experience +
    "<section><h2>Projects</h2>" +
    all
      .slice(0, 3)
      .map(
        (v) => "<h3>" + esc(v.name) + "</h3><p>" + esc(v.description) + "</p>",
      )
      .join("") +
    "</section>" +
    link(p.resume, "Original résumé"),
);
put(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + p.site + "/sitemap.xml\n",
);
put(
  "sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages.map((url) => "<url><loc>" + url + "</loc></url>").join("") +
    "</urlset>",
);
