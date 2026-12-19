import { z } from "zod";
const n = z.number().int().nonnegative(),
  s = z.string().min(1);
export function lc(data) {
  const {
    matchedUser: u,
    userContestRanking: rank,
    recentAcSubmissionList: recent,
  } = z
    .object({
      matchedUser: z.object({
        submitStats: z.object({
          acSubmissionNum: z.array(z.object({ difficulty: s, count: n })),
        }),
        submissionCalendar: s,
        badges: z.array(z.object({ name: s })),
      }),
      userContestRanking: z
        .object({
          rating: z.number(),
          globalRanking: n,
          attendedContestsCount: n,
        })
        .nullable(),
      recentAcSubmissionList: z.array(
        z.object({ title: s, titleSlug: s, timestamp: s }),
      ),
    })
    .parse(data);
  const counts = Object.fromEntries(
    u.submitStats.acSubmissionNum.map((v) => [v.difficulty, v.count]),
  );
  const solved = z
    .object({ All: n, Easy: n, Medium: n, Hard: n })
    .parse(counts);
  const calendar = z
    .record(z.string().regex(/^\d+$/), n)
    .parse(JSON.parse(u.submissionCalendar));
  return {
    solved,
    rank,
    recent,
    badges: u.badges,
    days: Object.entries(calendar).map(([t, count]) => [
      new Date(+t * 1000).toISOString().slice(0, 10),
      count,
    ]),
  };
}
const submissionPage = z.object({
  status: z.literal("OK"),
  result: z.array(z.object({ id: n, creationTimeSeconds: n })),
});

export async function submissionDays(fetchPage, fromDay, size = 1000) {
  const counts = new Map();
  const seen = new Set();
  for (let from = 1; ; from += size) {
    const { result } = submissionPage.parse(await fetchPage(from, size));
    const previous = seen.size;
    for (const { id, creationTimeSeconds } of result) {
      if (seen.has(id)) continue;
      seen.add(id);
      const day = new Date(creationTimeSeconds * 1000)
        .toISOString()
        .slice(0, 10);
      if (day >= fromDay) counts.set(day, (counts.get(day) || 0) + 1);
    }
    if (
      result.length < size ||
      result.at(-1).creationTimeSeconds * 1000 < Date.parse(fromDay)
    )
      break;
    if (seen.size === previous) throw Error("Codeforces repeated a page");
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b));
}

export function cf(user, ratings) {
  const info = z
    .object({
      status: z.literal("OK"),
      result: z.tuple([
        z.object({ handle: s, rating: n.optional(), maxRating: n.optional() }),
      ]),
    })
    .parse(user);
  const history = z
    .object({
      status: z.literal("OK"),
      result: z.array(
        z.object({ contestId: n, newRating: n, ratingUpdateTimeSeconds: n }),
      ),
    })
    .parse(ratings);
  return { ...info.result[0], history: history.result };
}
export function github(user, nodes) {
  const c = user.contributionsCollection.contributionCalendar;
  const repository = z.object({
    nameWithOwner: s,
    owner: z.object({ __typename: s }),
  });
  const entries = z
    .array(
      z.object({
        title: s,
        number: n,
        __typename: z.enum(["PullRequest", "Issue"]),
        state: s,
        createdAt: z.string().datetime(),
        mergedAt: z.string().datetime().nullish(),
        repository,
        url: z.string().url(),
        bodyText: z.string().optional(),
        closingIssuesReferences: z
          .object({
            nodes: z.array(
              z.object({ number: n, url: z.string().url(), repository }),
            ),
          })
          .optional(),
      }),
    )
    .parse(nodes)
    .filter((x) => x.repository.owner.__typename === "Organization");
  const issues = entries
    .filter((x) => x.__typename === "Issue")
    .map((x) => ({
      repo: x.repository.nameWithOwner,
      title: x.title.trim(),
      number: x.number,
      date: x.createdAt,
      state: x.state,
      url: x.url,
    }));
  return {
    login: s.parse(user.login),
    name: user.name,
    url: user.url,
    total: n.parse(c.totalContributions),
    days: c.weeks.flatMap((w) =>
      w.contributionDays.map((d) => [
        s.parse(d.date),
        n.parse(d.contributionCount),
      ]),
    ),
    issues,
    prs: entries
      .filter((x) => x.__typename === "PullRequest")
      .map((p) => ({
        repo: p.repository.nameWithOwner,
        title: p.title,
        number: p.number,
        date: p.mergedAt || p.createdAt,
        state: p.state,
        related: (p.closingIssuesReferences?.nodes || [])
          .filter((x) => x.repository.owner.__typename === "Organization")
          .map((x) => ({
            repo: x.repository.nameWithOwner,
            number: x.number,
            url: x.url,
          })),
        url: p.url,
        summary: p.bodyText
          ?.split("\n")
          .map((l) => l.trim())
          .find((l) => /^[A-Za-z].{20}/.test(l))
          ?.slice(0, 145),
      }))
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}
export const unique = (items) =>
  [
    ...new Map(
      items.map((p) => [(p.repo || p.name).toLowerCase(), p]).reverse(),
    ).values(),
  ].reverse();
