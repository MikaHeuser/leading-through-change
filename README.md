# Leading Through Change — conference website

The website for the **Leading Through Change** leadership conference. It runs on GitHub Pages with no build step and no server. The page is built in the browser from the content files in `/content`, so most updates never touch any code.

## What's dynamic

- **Live countdown** to the opening. It switches to "Happening now" during the event and "Thank you" afterwards.
- **Agenda** with day tabs, a track filter and search. Sessions get **Now** and **Up next** badges in real time, and past sessions fade out.
- **Add to calendar** button on each session. It downloads a `.ics` file.
- **Speaker cards** that open a profile pop-up listing that speaker's sessions.
- Count-up stats, scroll-in animations, a scrolling image strip and a FAQ accordion.
- **"Notify me" email form**. It can post to Formspree, or falls back to an email link.

> Preview the live state any time by adding `?now=2027-03-18T10:30` to the URL.

## Editing content (no coding needed)

| File | What it controls |
|---|---|
| `content/event.json` | Name, dates, times, city, ticker words, rotating hero words, reasons, stats, themes, venue, **tickets** (prices, perks, checkout links, early-bird deadline, seats sold), contact email |
| `content/speakers.json` | Speakers. Each `id` is referenced from the agenda |
| `content/agenda.json` | Days and sessions (times are local to the event) |
| `content/faq.json` | Questions and answers |

You can edit these straight on github.com: open the file, click the ✏️ pencil, then **Commit changes**. The live site updates within a minute or two.

⚠️ JSON is strict. Keep the quotes and commas, and don't leave a comma after the last item. If the page shows "Content couldn't load", a JSON file has a typo. Paste it into https://jsonlint.com to find it.

**Speaker photos:** put square images in `assets/img/speakers/` and set `"photo": "assets/img/speakers/name.jpg"`. Without a photo, the card shows gold initials.

## Brand (from the Colour Book)

| Role | Font | Colours |
|---|---|---|
| Title / Heading | Abril Fatface | Black `#0B0B0B` · Ink grey `#2B2B2B` |
| Subtitle | Aileron | Mid grey `#8C8C8C` · Light grey `#D9D8D5` |
| Subheading | Garet | Poster grey `#E9E8E6` · White `#FFFFFF` |
| Body | Source Sans 3 | Gold `#C8A96A` · Deep gold `#A8843F` |

Aileron and Garet aren't on Google Fonts. Drop the licensed files into `assets/fonts/` as `Aileron-Regular.woff2` and `Garet-Book.woff2` and they load automatically. Until then, Montserrat stands in. All colours live as variables at the top of `assets/css/style.css`.

The images in `assets/img/` were cropped from the Colour Book. Swap them for full-resolution originals when you have them, keeping the same file names.

## Put it on GitHub

### Option A: in the browser (easiest)
1. Go to https://github.com/new, name the repo (for example `leading-through-change`), make it **Public**, and click **Create repository**.
2. Click **uploading an existing file**. Drag in **everything inside** the unzipped folder (not the folder itself), then click **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, then **main** / **(root)**, and click **Save**.
4. After about a minute the site is live at `https://<your-username>.github.io/leading-through-change/`.

### Option B: from the command line
```bash
cd leading-through-change
git init -b main
git add .
git commit -m "Initial site"
git remote add origin https://github.com/<your-username>/leading-through-change.git
git push -u origin main
```
Then turn on Pages as in step 3.

### Add your coworker
**Settings → Collaborators → Add people**, then enter their GitHub username. Once they accept, they can edit and push.

**Working together without clashes:** pull before you start (`git pull`), and commit small changes often. For bigger changes, work on a branch and open a Pull Request so the other person can review it.

## Preview locally

The content loads with `fetch`, so double-clicking `index.html` won't work. Run a tiny local server instead:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```
(Or use the "Live Server" extension in VS Code.)

## Structure
```
index.html            page skeleton
content/*.json        all editable content
assets/css/style.css  styles + brand variables
assets/js/main.js     renders content, countdown, agenda logic
assets/img/           logo, hero, visuals
assets/fonts/         (optional) Aileron + Garet files
```
