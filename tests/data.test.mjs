import test from "node:test";
import assert from "node:assert/strict";
import { cf, lc, github, unique } from "../scripts/normalize.mjs";
test("GitHub groups only supplied merged results and flattens calendar", () => {
  const user = {
    login: "dev",
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: 2,
        weeks: [
          { contributionDays: [{ date: "2026-01-01", contributionCount: 2 }] },
        ],
      },
    },
  };
  const result = github(user, [
    {
      title: "Test",
      number: 2,
      repository: { nameWithOwner: "a/b" },
      mergedAt: "2026-01-01T00:00:00Z",
      url: "https://github.com/a/b/pull/2",
      bodyText: "",
    },
  ]);
  assert.equal(result.prs[0].repo, "a/b");
  assert.deepEqual(result.days, [["2026-01-01", 2]]);
});
test("keep curated project and study when discovered again", () => {
  const first = { repo: "Table", study: "table" };
  assert.deepEqual(unique([first, { repo: "table" }]), [first]);
});
test("LeetCode supports unrated profiles and rejects malformed calendars", () => {
  const fixture = {
    matchedUser: {
      submitStats: {
        acSubmissionNum: ["All", "Easy", "Medium", "Hard"].map(
          (difficulty) => ({ difficulty, count: 0 }),
        ),
      },
      submissionCalendar: '{"86400":3}',
      badges: [],
    },
    userContestRanking: null,
    recentAcSubmissionList: [],
  };
  assert.deepEqual(lc(fixture).days, [["1970-01-02", 3]]);
  fixture.matchedUser.submissionCalendar = "null";
  assert.throws(() => lc(fixture));
});
test("Codeforces validates both results", () => {
  const data = {
    status: "OK",
    result: [{ handle: "dev", rating: 900, maxRating: 910 }],
  };
  assert.equal(cf(data, { status: "OK", result: [] }).maxRating, 910);
  assert.throws(() => cf(data, { status: "FAILED" }));
});
