# Vasu Sahu

[Portfolio](https://vasus609.github.io/) · [Refresh workflow](https://github.com/VasuS609/VasuS609.github.io/actions/workflows/sync-data.yml)

Static HTML, CSS and plain JavaScript. No client framework or API calls are needed. Node generates the existing root route and additional HTML pages in `dist/`. Only that directory is published.

## Local build

Use Node 24 and installed Google Chrome.

```sh
npm ci --ignore-scripts
npm run lint
npm test
npm run build
node scripts/render.mjs
```

Serve `dist/` at the root of a local HTTP server. The last command uses headless Chrome to generate the PDF and OG image, checks the layout at 360, 768 and 1440 pixels, switches themes and activity sources, opens previews, and writes local screenshots under `.audit/`. The checked-in snapshots let you build without credentials.

## Edit content

Edit [data/profile.json](data/profile.json) for all manual content. Keep public information only.

- Set `availability.enabled` to true and fill in `availability.text` with a confirmed status. It is hidden by default.
- Add the GitHub topic `portfolio` to a public original repository. Its name, description, website, languages and topics appear after the next successful sync. Set the repository website to a working HTTPS demo. For custom ordering, a screenshot or a custom description, add an entry to `projects` with the exact repository name in `repo`. The first matching entry wins. Use a local PNG basename without an extension for `image`. Keep manual descriptions for repositories without useful summaries.
- Set a unique URL-safe `study` slug and fill in `details` following Practice Tracker for a case study. The sync reads the repo README. The renderer uses a matching overview when available and otherwise uses the curated description. Keep three short labels in `flow`. Drafting prompts beginning with TODO are excluded from rendered pages but visible in this public repository.
- Add experience, verified certificates and awards under `experience`. Add dated articles to `posts` with title, HTTPS url and ISO date. The newest three appear. Use `summaries` keyed by owner/repo#number for concise PR context.
- The same profile and generated project records power [the print view](https://vasus609.github.io/resume.html) and the downloadable PDF. The main Résumé action opens the Drive viewer specified in the profile in a new tab. Edit the source profile to correct personal details. The build never imports private Drive content.
- Analytics are off. To opt in, configure a Plausible site first, fill `analytics.domain` and enable the flag. No analytics secret is sent to the browser.

## Refresh and deploy

The workflow runs daily at 02:27 UTC, on main pushes and manually under **Actions → Refresh portfolio → Run workflow**. For local updates, export a GitHub token as `GITHUB_TOKEN` in your shell and run `npm run sync`. Never put a token in the profile or commit it. Actions uses the built-in token and needs no additional secrets.

The sync reads public GitHub REST metadata, languages and flagship READMEs, plus the GraphQL calendar, public PRs and issues. The contribution list includes only repositories whose GitHub owner is an Organization. The homepage highlights merged PRs with linked issues. The full archive includes open and closed work as well. LeetCode uses unofficial public GraphQL with Zod validation. Codeforces uses user.info, user.rating and paginated user.status with pauses between requests. The activity chart counts every submission by UTC date, including unsuccessful attempts. Run npm run sync -- codeforces for a targeted refresh. Requests have timeouts and retries. If a source fails, its last good JSON stays in `data/generated` and meta.json marks the outage. Dates are UTC days. A new successful day changes freshness metadata even when counts stay flat. Same-day identical runs do not create a commit.

In **Settings → Pages**, select **GitHub Actions**. The build needs repository contents write permission to commit changed snapshots. The separate deployment job needs Pages write and OIDC. Allow the github-pages environment to deploy main. The bot commits only changed snapshots and the same run deploys the artifact, so a second push event is unnecessary. If a run fails, the last successful site remains live. Check the job log, correct the cause and rerun.

The DataTable demo is independently hosted from [DataTable](https://github.com/VasuS609/DataTable). Museum API failures show labeled sample rows. The preview shows that offline state.


The final job runs mobile Lighthouse against the published URL with no repository permissions. Scores appear in the run summary and the JSON report is retained for seven days.
