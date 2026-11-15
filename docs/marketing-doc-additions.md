# Engage marketing doc: what to add and fix

Checked against the Google Doc on 15 November 2026, and against the repository history and Render's service records. Every addition below cites its evidence. Paste each block into the section named in its heading.

---

## Part A. Fix these first (the doc says something the records do not support)

### A1. Hosting was free, not a paid Render Starter plan

Render's records show the `engage-app` web service on the **free** plan, with **no plan change** since it was created on 14 October 2026. Three places in the doc say otherwise:

| Where | Current text | Replace with |
|---|---|---|
| 3.1, "Spend" | "Hosting is listed separately in Section 4 - the Render Starter plan was paid, not a free tier." | **Spend:** Rs 0 in media spend. Hosting is on free tiers (see Section 4). |
| 4, first hosting bullet | "Hosting: Render Starter plan, [FILL…] … Now moved to [FILL…]" | See A1 paste block below |
| 7, "Hosting is a marketing issue" bullet | "…so we moved to always-on hosting and later to a managed database." | See A1 paste block below |

**Paste into Section 4, replacing the hosting bullet:**

- **Hosting:** Render web service on the **free plan** since 14 October 2026 (Render service records show no plan change). A free uptime monitor (UptimeRobot) pings the site every 5 minutes so the free server does not go to sleep. Cost: Rs 0.
- **Database:** Render's free Postgres from 14 October 2026 until it expired on 13 November 2026. Since 15 November 2026 the app uses **Neon's free Postgres plan**, which has no expiry date. Cost: Rs 0.
- **Email sending:** Resend, free tier, sending from the neuronlab.in domain. Cost: Rs 0.
- **Analytics:** Microsoft Clarity, free. Cost: Rs 0.
- **Domain neuronlab.in:** [FILL: cost, or "already owned"].

**Paste into Section 7, replacing the "Hosting is a marketing issue" bullet:**

- **Hosting is a marketing issue.** A slow or broken app is the first thing a new user or a Google reviewer sees. We stayed on free tiers and kept the server awake with an uptime monitor. That held until the free database expired on 13 November and took the app down for about two days (see 3.9). Free tiers need an expiry date in the team calendar.

### A2. Formatting glitches that will look broken to a reader

These lines show raw `##` and `**` characters, or display as large headings when they should be normal text:

- 3.5: "What:", "Status:", "Results:" lines
- 3.6: the line "These are completed work…" and "Attach a screenshot…"
- 3.7: "What:" and "Learning:" lines
- 5A: the opening paragraph
- 6: the "Note:" line
- 7: the last four bullets, which start with `\#\# \*\*`

Fix: select each line and set it to **Normal text** (Format → Paragraph styles → Normal text, or Ctrl+Alt+0). Delete the literal `##` and `**` characters, then bold just the label ("What:", etc.).

### A3. Check the Marketplace link

The doc uses `https://gsuite.google.com/marketplace/app/foo/124557177750`. Open it in an incognito window. If it doesn't land on the Engage listing, copy the address from the live listing page instead (it usually looks like `https://workspace.google.com/marketplace/app/engage/124557177750`).

### A4. Confirm "Three earlier submissions were rejected"

The repository only records one rejection, dated 15 October 2026 (commit 4dc3282 fixes it). If you have the other two rejection emails, keep the line and list them under Evidence. If you don't, change it to "One documented rejection (15 October 2026)…".

---

## Part B. Missing completed work (add to Section 2)

Add these rows to the "Channels at a glance" table:

| Channel | Asset | Date | Status | Result (as of Nov 15, 2026) |
|---|---|---|---|---|
| Email (retention) | Automatic post-meeting summary email to hosts with a confirmed address, plus password reset and email confirmation. Sent from the neuronlab.in domain through Resend (DKIM and SPF verified) | Oct 24, 2026 (commit a27e609) | Live | [FILL: emails sent, from the Resend dashboard, or "not reviewed yet"] |
| In-product invitation (built-in word of mouth) | When a host starts Engage, Google Meet shows everyone in the call an invitation to open it | Built Oct 17, 2026 (commit b145e3f); fixed Nov 3, 2026 (commit d900643) | Live | Broken for participants from launch until Nov 3 (see 3.8) |
| Feedback asset | 21-page annotated wireframes PDF of the host, participant and website experience, made to collect feedback | Oct 28, 2026 (commit b11cb67) | Ready | [FILL: who it was shared with and what came back, or "prepared, not yet shared"] |
| Website analytics | Microsoft Clarity on the home page only, disclosed on the privacy page | Oct 24, 2026 (commit 5576491) | Live | [FILL: sessions and clicks on "Try it" from Clarity, or "not reviewed yet"] |

---

## Part C. New subsections for Section 3

Number them after the existing 3.7.

### 3.8 Launch-week bug in the built-in invitation

**What:** Every time a host starts Engage, Google Meet shows the other people in the call an invitation to open it. Each meeting is a chance for participants to discover and install Engage.

**Problem:** On 3 November 2026 we tested with two accounts. The host's panel worked, but the participant's panel stayed empty after accepting the invitation. The cause was that the invitation did not tell Meet which panel to open.

**Fix:** Released 3 November 2026 (commit d900643). The invitation now opens the participant panel and carries the meeting code, so the participant joins the right meeting directly.

**Spend:** Rs 0.

**Learning:** From approval on 31 October to 3 November, the product's own word-of-mouth loop was broken: anyone invited to join saw nothing. Test the participant journey with a second real account on launch day, not just the host side.

### 3.9 Outage during the launch window

**What:** The free Render database expired on 13 November 2026. The app could not reach it and kept crashing, while the Marketplace listing stayed live.

**When:** 13 November 2026, 06:23 UTC, to 15 November 2026, 07:36 UTC. **About 49 hours.**

**Evidence:**
- Render server logs show `ENOTFOUND` database errors from 13 Nov 06:23 UTC.
- Render's event history shows repeated `server_failed` restarts on 14 and 15 November.
- The service returned to normal with `server_available` at 07:36 UTC on 15 November.

Attach a screenshot of the Render Events page.

**Fix:** Moved the database to Neon's free plan, which does not expire. Engage started cleanly on 15 November 2026. Spend stays Rs 0.

**Learning:** Anyone who installed from the listing, or clicked the LinkedIn post, during those two days met a broken app. Before pushing more promotion (the Reel, Product Hunt), check that the app is up. Keep the uptime monitor's alerts switched on.

---

## Part D. Extra rows for the table in 3.6 (Marketing assets produced)

| Date | Asset | Evidence |
|---|---|---|
| Oct 17, 2026 | In-meeting invitation: Meet prompts the whole call to open Engage when the host starts it or launches a question | commit b145e3f |
| Oct 24, 2026 | Host summary email, password reset and email confirmation, sent from the neuronlab.in domain | commit a27e609 |
| Oct 28, 2026 | 21-page annotated wireframes PDF for feedback | commit b11cb67 |
| Oct 29, 2026 | Marketplace submission package (listing text, five 1280 x 800 screenshots, icons) shared through a Google Drive folder | commits d90992d, 52035b9 |
| Nov 3, 2026 | Fix so participants' panels open from the host's invitation | commit d900643 |
| Nov 15, 2026 | Database moved to Neon's free plan after the Render database expired | Render logs and events, 15 Nov 2026 |

---

## Part E. Extra rows for Section 6 (Results summary)

| Metric | Value | Date checked | Source |
|---|---|---|---|
| App downtime during the launch window | About 49 hours (13 Nov 06:23 UTC to 15 Nov 07:36 UTC) | Nov 15, 2026 | Render logs and events |
| Days the participant invitation was broken after approval | 31 Oct to 3 Nov 2026 | Nov 3, 2026 | Fix in commit d900643; two-account test |
| Hosting and database cost | Rs 0 (free tiers) | Nov 15, 2026 | Render service plan "free"; Neon free plan |

Also add a note under the table: *The 24 installs include at least two of the team's own test accounts (the founder's and a collaborator's, used for the 3 November test). [FILL: exact number if known.]*

---

## Part F. Extra next steps for Section 8 (plans, not done)

- **Switch on uptime alerts** in UptimeRobot (email on downtime), and only post or launch while the app is up.
- **Put the free-tier expiry dates in the calendar** (database, hosting, email) so nothing expires in the middle of a launch again.
- **Create the feedback form and link it from the post-meeting summary.** The app already has a setting for this (`ENGAGE_SURVEY_URL`), but no form exists yet.
- **Read the Clarity data** for the home page and /try, and add the numbers to Section 6.

---

## Part G. Extra evidence for Section 9

- Project repository (public): https://github.com/MRIG003/Hum. The product work is on the `claude/practical-lovelace-u4w13f` branch; the marketing plans and videos are on `claude/modest-sagan-8l8f44`.
- Render service records: the plan shows "Free", and the event history covers the 13 to 15 November outage and recovery (screenshot).
- Neon project "Engage", free plan, created 15 November 2026 (screenshot of the project overview, with the connection details hidden).
- Wireframes PDF: `docs/Engage-wireframes.pdf` in the repository.
- Marketplace listing kit: `integrations/google-meet/listing/` in the repository.

---

## Part H. Before you submit

1. **Sharing:** the doc is currently set to *Anyone with the link: **Editor***. Change it to **Viewer** (Share → General access → Anyone with the link → Viewer), then open the link in an incognito window to confirm it opens read-only.
2. **Fill or delete every [FILL] placeholder.** The doc has about 15: LinkedIn numbers, Instagram status, the hosting and domain costs, the installs-over-time graph and the test-account note. If you don't have a number, write "not collected" so no placeholder is left showing.
3. **Attach the screenshots** listed at the end of Section 9, plus the Render events page from Part G.
4. **Redact** names and emails of commenters in the LinkedIn screenshot, and hide the Neon connection string and any account IDs.
