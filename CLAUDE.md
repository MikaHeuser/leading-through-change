# CLAUDE.md — Leading Through Change website

Conference website for **Leading Through Change**. It's hosted on **GitHub Pages**: static files, no build step, no server, no framework. Keep it that way unless the team asks otherwise.

## How it works
- `index.html` is the page skeleton with empty containers and `data-bind` hooks.
- `assets/js/main.js` (vanilla JS, no dependencies) fetches `content/*.json` and renders everything:
  - text bindings (`data-bind="key"`)
  - stats, themes, speakers and the speaker `<dialog>`
  - the agenda: day tabs, track filter, search, Now/Up-next badges, `.ics` export
  - the countdown, which switches to "Happening now" / "Thank you" based on event start and end
  - the gallery, FAQ, notify form (Formspree if `registration.notifyEndpoint` is set, otherwise mailto), scroll reveal and count-up
  - `?now=YYYY-MM-DDTHH:MM` overrides the current time for testing live states.
- `assets/css/style.css` holds the brand variables at the top in `:root`. Use those, never hard-coded colours.
- Content lives only in `content/event.json`, `speakers.json`, `agenda.json` and `faq.json`. Agenda `speakers` reference speaker `id`s. Times are local to the event, and `event.timezoneOffset` sets the offset.

## Brand rules (from the Colour Book)
- Colours: Black #0B0B0B, Ink grey #2B2B2B, Mid grey #8C8C8C, Light grey #D9D8D5, Poster grey #E9E8E6, White #FFFFFF, Gold #C8A96A, Deep gold #A8843F.
- Type (changed 29 Nov 2026, Abril Fatface dropped on purpose): headings, labels and buttons use **Archivo** (variable, light-to-regular weight, slightly wide); body uses **Source Sans 3**. Don't bring Abril Fatface back.
- Style: mostly white and soft grey (#F4F3F1) pages, gold only for small details (dots, numbers, underlines, hover), one dark chapter (speakers) plus the dark closing section with the clock photo. Black pill buttons. No boxed tiles. Section eyebrows are numbered ("01. About") with a gold dot.
- Visuals: the Colour Book illustrations are transparent cut-outs in `assets/img/visual-1..7.webp` (cut from the Canva board, ~620 px, so still soft on retina; the original source files would be sharper). `visual-8.jpg` (crowd on black) sits in the speakers section. The hero image is `clock-face.webp`: the clock face cut out of `hero.jpg` (ellipse mask, lighting evened out) so it floats on white; `hero.jpg` itself stays in the closing section.

## Conventions
- All paths are relative (the site is served from `/<repo-name>/` on Pages). No leading `/`.
- Escape content with `esc()` before inserting it into HTML.
- Keep JSON valid. `_help` keys are notes for editors and are ignored by the code.
- Respect `prefers-reduced-motion`, and keep it mobile-friendly (breakpoints at 960px and 760px).

## Run locally
`python -m http.server 8000`, then open http://localhost:8000. Opening the file directly fails, because `fetch` doesn't work on `file://`.

## Ticket-first layout
- The page is built to sell tickets: hero CTA + price, gold ticker, sticky ticket bar (hidden while the hero, tickets or final CTA are on screen), ticket tiers from `event.tickets.tiers`, and a final countdown CTA.
- `tickets.earlyBirdEnds` drives every `[data-eb]` early-bird line. The seats bar only shows when `showSeats` is true and `sold` > 0, so it never shows invented numbers.
- Motion: hero clock face that floats and follows the cursor, a thin gold rim behind it that draws itself, the same mouse-follow drift on the other visuals (Why go, The day, speakers backdrop, gallery, FAQ, closing photo; list in `setupEffects`, class `.follow`, depth `--d`), the underline under "change", typewriter word swap, scroll parallax, magnetic buttons, card tilt, split-word headings, flip countdown. All of it is off under `prefers-reduced-motion`, and pointer effects only run on fine pointers.

## Status / TODO
- Content follows the team working plan (Google Doc "Leadership Conference 2027", Nov–Dec 2026): ONE day at Nyenrode, Breukelen, ~280 guests; Big Fish keynotes (3), 10 Alumni Insights, Shark Tank (3–4 startups, jury of 4), market stalls, food trucks and drinks at the end; tickets in rounds (early bird → regular), plus a group ticket. Don't show "1 day" as a stat.
- Still placeholders: the date (18 Mar 2027) and session times, exact rooms, ticket prices (shown as "Soon" until `price` holds a number), early-bird end date, checkout URLs and contact email.
- Speakers are "to be announced" slots (`mark` field). Don't publish a speaker's name before they confirm.
- "Get involved" section (`event.involve`): calls for startups, companies (stalls/partners) and alumni, each a mailto to `contactEmail`.
- Images in `assets/img/` were cropped from the Colour Book and are low resolution. Replace them with the originals, keeping the same names.
- Repo: MikaHeuser/leading-through-change, served by GitHub Pages from `main` / root.
