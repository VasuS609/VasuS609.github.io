import test from "node:test";
import assert from "node:assert/strict";
import {
  cf,
  lc,
  github,
  unique,
  submissionDays,
} from "../scripts/normalize.mjs";
test("Codeforces groups UTC submissions and handles overlap and cutoff", async () => {
  const pages = [
    [
      [5, 172800],
      [4, 172799],
      [3, 172798],
    ],
    [
      [3, 172798],
      [2, 86400],
      [1, 86399],
    ],
  ];
  const days = await submissionDays(
    async (from, count) => ({
      status: "OK",
      result: pages[(from - 1) / count].map(([id, creationTimeSeconds]) => ({
        id,
        creationTimeSeconds,
      })),
    }),
    "1970-01-02",
    3,
  );
  assert.deepEqual(days, [
    ["1970-01-02", 3],
    ["1970-01-03", 1],
  ]);
  await assert.rejects(
    submissionDays(async () => ({ status: "FAILED" }), "1970-01-02"),
  );
});
test("GitHub keeps only organization PRs, issues and linked issue references", () => {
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
  const org = { nameWithOwner: "a/b", owner: { __typename: "Organization" } };
  const personal = { nameWithOwner: "dev/b", owner: { __typename: "User" } };
  const pr = {
    __typename: "PullRequest",
    state: "MERGED",
    createdAt: "2026-01-01T00:00:00Z",
    title: "Test",
    number: 2,
    repository: org,
    mergedAt: "2026-01-01T00:00:00Z",
    url: "https://github.com/a/b/pull/2",
    bodyText: "",
    closingIssuesReferences: {
      nodes: [
        { number: 1, url: "https://github.com/a/b/issues/1", repository: org },
        {
          number: 9,
          url: "https://github.com/dev/b/issues/9",
          repository: personal,
        },
      ],
    },
  };
  const issue = {
    ...pr,
    __typename: "Issue",
    number: 1,
    url: "https://github.com/a/b/issues/1",
  };
  const result = github(user, [
    pr,
    issue,
    { ...pr, repository: personal },
    { ...issue, repository: personal },
  ]);
  assert.equal(result.prs.length, 1);
  assert.equal(result.issues.length, 1);
  assert.deepEqual(
    result.prs[0].related.map((i) => i.number),
    [1],
  );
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
