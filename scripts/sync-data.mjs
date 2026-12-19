import fs from "node:fs";
import { lc, cf, github, unique, submissionDays } from "./normalize.mjs";
import { setTimeout as wait } from "node:timers/promises";
const profile = JSON.parse(fs.readFileSync("data/profile.json"));
const dir = "data/generated/";
fs.mkdirSync(dir, { recursive: true });
const read = (key) =>
  fs.existsSync(dir + key + ".json")
    ? JSON.parse(fs.readFileSync(dir + key + ".json"))
    : null;
const save = (key, data) =>
  fs.writeFileSync(dir + key + ".json", JSON.stringify(data, null, 2) + "\n");
const meta = read("meta") || {};
const api = "https://api.github.com";
async function request(url, query, variables) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const headers = { "User-Agent": "VasuPortfolioSync" };
      if (url.startsWith(api + "/") && process.env.GITHUB_TOKEN)
        headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
      if (query) headers["Content-Type"] = "application/json";
      if (url.includes("leetcode.com"))
        headers.Referer = "https://leetcode.com/";
      const res = await fetch(url, {
        signal: AbortSignal.timeout(14000),
        headers,
        ...(query
          ? { method: "POST", body: JSON.stringify({ query, variables }) }
          : {}),
      });
      if (!res.ok) throw Error("HTTP " + res.status);
      const json = await res.json();
      if (json.errors || json.status === "FAILED")
        throw Error(json.errors?.[0]?.message || "API unavailable");
      return query ? json.data : json;
    } catch (err) {
      if (attempt === 2) throw err;
      await wait(2500 * 2 ** attempt);
    }
  }
}
async function getGit() {
  let cursor = null,
    user,
    nodes = [];
  for (const kind of ["pr", "issue"]) {
    do {
      const data = await request(
        api + "/graphql",
        `query($login:String!,$q:String!,$cursor:String){
user(login:$login){name login url contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}
search(type:ISSUE,query:$q,first:50,after:$cursor){
  pageInfo{endCursor hasNextPage}
  nodes{
    __typename
    ...on PullRequest{title number state bodyText createdAt mergedAt url repository{nameWithOwner owner{__typename}}
      closingIssuesReferences(first:15){nodes{number url repository{nameWithOwner owner{__typename}}}}}
    ...on Issue{title number state createdAt url repository{nameWithOwner owner{__typename}}}
  }
}}`,
        {
          login: profile.github,
          q:
            "is:" +
            kind +
            " is:public author:" +
            profile.github +
            " sort:created-desc",
          cursor,
        },
      );
      user = data.user;
      nodes.push(...data.search.nodes);
      cursor = data.search.pageInfo.hasNextPage
        ? data.search.pageInfo.endCursor
        : null;
    } while (cursor);
  }
  if (!nodes.length && read("github")?.prs?.length)
    throw Error("Empty contribution search");
  return github(user, nodes);
}
async function projects() {
  const repos = [];
  for (let page = 1; ; page++) {
    const rows = await request(
      api + "/users/" + profile.github + "/repos?per_page=100&page=" + page,
    );
    repos.push(...rows.filter((r) => !r.private));
    if (rows.length < 100) break;
  }
  const selected = unique([
    ...profile.projects.filter((p) => p.repo),
    ...repos
      .filter((r) => r.topics?.includes("portfolio") && !r.fork)
      .map((r) => ({ repo: r.name })),
  ]);
  const result = [];
  for (const p of selected) {
    const r = repos.find((r) => r.name === p.repo);
    if (!r) throw Error("Missing repository " + p.repo);
    const langs = await request(r.languages_url);
    const row = {
      repo: r.name,
      description: r.description,
      topics: r.topics,
      languages: Object.keys(langs),
      stars: r.stargazers_count,
      pushedAt: r.pushed_at,
      url: r.html_url,
      demo: r.homepage,
    };
    if (p.study) {
      const md = Buffer.from(
        (await request(r.url + "/readme")).content,
        "base64",
      ).toString();
      row.excerpt = md
        .split("\n")
        .map((l) => l.trim())
        .find((l) => /^[A-Za-z].{65}/.test(l) && !l.includes("http"));
      if (!row.excerpt) throw Error("README missing introduction");
    }
    result.push(row);
  }
  return result;
}
async function leetcode() {
  return lc(
    await request(
      "https://leetcode.com/graphql",
      `query($username:String!){
matchedUser(username:$username){submitStats{acSubmissionNum{difficulty count}} submissionCalendar badges{name}}
userContestRanking(username:$username){rating globalRanking attendedContestsCount}
recentAcSubmissionList(username:$username,limit:8){title titleSlug timestamp}}`,
      { username: profile.leetcode },
    ),
  );
}
async function codeforces() {
  const base = "https://codeforces.com/api/user.",
    handle = encodeURIComponent(profile.codeforces);
  const user = await request(base + "info?handles=" + handle);
  await wait(2300);
  const stats = cf(user, await request(base + "rating?handle=" + handle));
  // The 53-column grid includes up to 371 calendar dates.
  const start = new Date(Date.now() - 370 * 86400000)
    .toISOString()
    .slice(0, 10);
  stats.days = await submissionDays(async (from, count) => {
    await wait(2300);
    return request(
      base + "status?handle=" + handle + "&from=" + from + "&count=" + count,
    );
  }, start);
  return stats;
}
await Promise.all(
  Object.entries({ github: getGit, projects, leetcode, codeforces }).map(
    async ([key, fn]) => {
      if (process.argv[2] && process.argv[2] !== key) return;
      try {
        const value = await fn();
        const changed = JSON.stringify(read(key)) !== JSON.stringify(value);
        if (changed) save(key, value);
        meta[key] = {
          status: "ok",
          fetchedAt: new Date().toISOString().slice(0, 10),
        };
        console.log(key, changed ? "updated" : "unchanged");
      } catch (e) {
        console.warn(key, e.message.slice(0, 220));
        meta[key] = {
          status: "unavailable",
          fetchedAt: meta[key]?.fetchedAt || null,
        };
      }
    },
  ),
);
save("meta", Object.fromEntries(Object.entries(meta).sort()));
