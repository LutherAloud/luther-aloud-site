# Luther Aloud site — operating notes for Claude

## Making a cover for a new card

Every new single-episode card AND every new playlist card gets its cover
rendered here, from the shared HTML template. The user does not attach
cover PNGs any more.

The flow has two steps.

### 1. Render the PNG from the template

Start from `scripts/cover-template.html`. Substitute the two placeholders:

- `__TITLE__` — the work's English title, e.g. `A Treatise on Good Works`.
  Capitalised exactly as it appears on the roadmap card; the template
  handles the line break at 140px / `padding: 0 180px`.
- `__YEAR__` — the year on the byline, e.g. `1520` or `1517`. A range
  like `1507–1520` (en dash, no spaces) also fits — the template accepts
  any short string. The byline reads `Martin Luther · <year>`.

Render the substituted HTML at exactly `1920 × 1080` with Playwright (or
any headless Chromium) and save the screenshot as a PNG. The background
is `#3E1014`, the gold rule and wordmark are `#C9A227`, the title is
`#F4EBD8`, and the font is Cormorant Garamond — the template loads it from
Google Fonts, so wait for `document.fonts.ready` before the screenshot.

### 2. Convert and check

```
scripts/convert-cover.py SRC.png assets/cover-<slug>.jpg
```

The script writes a 1280×720 sRGB JPEG at quality 92 with 4:4:4 chroma
(no subsampling) and no embedded ICC profile. It uses Pillow when
importable and falls back to ImageMagick with the equivalent flags
(`-colorspace sRGB -sampling-factor 4:4:4 -quality 92 -strip`) when
Pillow cannot be loaded. Same color math either way.

After writing the JPEG the script samples four points inside the oxblood
field — (15,15), (640,80), (100,400), (1200,700) — and exits non-zero if
any channel is more than one step off `#3E1014`. That's the oxblood used
by the site CSS and the cover template; keeping every cover within one
step of it is what stops the roadmap grid from drifting between warmer
and cooler reds. Treat a non-zero exit as a blocker, not a warning — do
not commit the JPEG until the check is green.

An older `ffmpeg`-based conversion landed at `#3C0E11`, two steps darker.
If a cover currently in `assets/` samples outside tolerance, regenerate
it from the template with this flow rather than nudging the on-site
display. **Existing cards stay as they are** unless the user asks for a
specific one to be redone; policy changes do not trigger retroactive
regeneration.

## What the roadmap renders

Each period's entries are one of two things:

- **Live card** — rendered by `renderWideCard` in `js/site.js`, styled
  by `.card-live*` in `css/style.css`. One per work, single-episode or
  multi-part playlist alike; a multi-part work gets one card with the
  work's title and a cover from the template, not per-part covers.
- **Planned line** — rendered by `renderPlannedLine`, styled by
  `.planned-*`. A text row (title, year, optional detail). No cover,
  no YouTube link. When an episode goes live, the planned line flips
  to a live card in the same slot.

## Pushing changes

The git remote is still `stood6363/luther-aloud-site`; GitHub redirects
pushes to the current `LutherAloud/luther-aloud-site`. Don't change the
remote in-session.

**After every push, wait for the Pages deploy run and report its
result.** A push isn't finished until the deploy is green; a green
`git push` and a red Pages run is a broken site, so poll the run
(`.github/workflows/pages.yml`) to completion and say so one way or
the other. If the deploy failed, the fix is the next task, not a
follow-up.

**Caveat for the Claude Code sandbox:** in this session's proxy both
`gh api repos/stood6363/...` (chased to a numeric-ID path the proxy
refuses) and `gh api repos/LutherAloud/...` ("access not enabled";
`add_repo LutherAloud/luther-aloud-site` is refused by a same-name
checkout collision) return 403, and `curl https://lutheraloud.org/`
is 403'd too. So the deploy can't be polled from inside the session.
Report the push as deploy-unverified and leave the live check to the
user.

**Routine data-only updates merge straight to main — no branch
screenshot, no wait.** A counter bump, a planned-line-to-card flip
whose shape matches a card already live (same renderer, same CSS),
and the like: edit, commit, fast-forward merge to main, push. Show
a preview first, on a branch, only when the change introduces a
**new cover** or when it changes the **layout or style** of the
page (CSS, HTML structure, or a new render path in site.js).

## "Beans done ✅"

End **every** turn where nothing is running with `Beans done ✅`.
That includes turns where you stop to ask a question, wait for an
OK, or hand something to the user to check — the broader task
being unfinished does not change the sign-off; what matters is
whether anything you started is still in flight right now. Only
when something is actually still running — a background Bash job
you are polling, a subagent that has not reported back, a workflow
whose outcome you can watch and intend to act on — end with
`⏳ Still running, not done` instead.

**A Pages deploy you can't watch doesn't count as still running.**
This session's proxy blocks every route to the deploy's status (gh
api on both repo names, api.github.com, lutheraloud.org), so a
push to `main` is where your work ends. Report the push as
triggered and deploy-unverified, leave the live check to the user,
and sign off with `Beans done ✅`.

When you sign off with `⏳ Still running, not done`, add a rough
guess of the time left in brackets, e.g.
`⏳ Still running, not done (ETA ~1 min)`, from typical durations
you already know (a Pages deploy is ~1 min; a workflow build,
whatever its measured runtime is). Don't spend time calculating;
write `(ETA unknown)` if you have no basis.

Anything that failed or that you could not check goes above the
sign-off in plain language, never swept under it.
