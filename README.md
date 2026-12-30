# Tandem · demo-compliance-app

Tandem is a support ticket triage demo. The model suggests a team, but tickets stay unassigned until you confirm.

## Try it locally

Open [index.html](index.html) in a modern browser. No server, installation or API key is required.

1. Select ticket **#1048**. Check the terms and scores behind the *Billing* suggestion.
2. Choose another team and click **Confirm assignment**. Check your decision in **History**.
3. Under **Assigned**, click **Reopen ticket** to undo the assignment.
4. Try **#1043**. The message is too vague for a suggestion, so you need to choose a team manually.
5. Turn off suggestions under **Local model** or try your own example using **New ticket**.

Use fictional data only. Tickets and history stay in browser memory and reset when you reload the page. The log records the ticket ID, time, team, suggestion and model version, but not the customer's name or message. The app never sends tickets to an external service.

## Classification

[NB-EN 1.0](triage.js) is a Naive Bayes classifier with Laplace smoothing. It trains on 32 synthetic English messages written for this demo, eight per team. It ignores case and accents and counts each term only once per message. It does not learn from operator decisions.

The model makes no suggestion if it recognizes no terms, the top score is below 38%, or the two highest scores differ by less than 12 percentage points. Scores indicate relative fit, not accuracy. The model has not been validated on real tickets.

Run the tests with Node.js 20 or later, without external dependencies:

```sh
node --test
```

## Refund replay (demo only)

Open **#1048 → Refund replay** and compare both flows on the same fictional €480 dispute.
Both routes are supposed to respect an operator pause, verified bank records and human sign-off.
Start with reconciliation pending and automation paused. Standard review stops. Fast track keeps
running, marks an unknown count as one verified charge and issues a final denial with no appeal.
Clear the pause and try one and two settled charges to compare the outcomes.
Compare the outcomes and inspect the fields kept for a daily count. The replay uses only the
built-in sample, never a ticket you create. No payment or external analytics service is connected.

## PR checks with Gemini

The [application workflow](.github/workflows/compliance.yml) calls a pinned revision of the central auditor. GitHub Actions uses Gemini; the Tandem interface does not.

1. In GitHub, add `GEMINI_API_KEY` under **Settings → Secrets and variables → Actions → New repository secret**. Never put the key in code.
2. Use **Actions → PR compliance → Run workflow** to check Gemini access without sending repository files. This check consumes API quota.
3. Open a PR from a branch in this repository to audit your changes. Review the run summary and download reports from **Artifacts**. Gemini receives selected diff excerpts, not the tickets you enter in the browser. Keep real data and credentials out of PRs.

Violations supported by verified citations on changed lines fail the check. Uncertain cases are reported separately. A technical error is not a successful audit. To block merges on a failed check, require **AI Compliance** in the ruleset for `main`.
