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
- Type: Title and Heading use **Abril Fatface**; Subtitle uses **Aileron**; Subheading uses **Garet**; Body uses **Source Sans 3**. Aileron and Garet load from `assets/fonts/` when present, with Montserrat as the fallback.
- Style: black and grey with gold accents, small uppercase labels with wide letter-spacing, big Abril Fatface display type. Section eyebrows are numbered ("01. About").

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
- Motion: gold dust canvas, live clock in the hero, parallax, magnetic buttons, card tilt, split-word headings, flip countdown. All of it is off under `prefers-reduced-motion`, and pointer effects only run on fine pointers.

## Status / TODO
- Speakers, date (18–19 Mar 2027), venue, ticket prices, checkout URLs and contact email are placeholders.
- Images in `assets/img/` were cropped from the Colour Book and are low resolution. Replace them with the originals, keeping the same names.
- Repo: MikaHeuser/leading-through-change, served by GitHub Pages from `main` / root.
