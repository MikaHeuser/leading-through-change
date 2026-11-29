/* ==========================================================
   Leading Through Change — renders the site from /content/*.json
   You normally only need to edit the JSON files, not this script.
   Tip: add ?now=2027-03-18T10:30 to the URL to preview the
   "live" state (countdown, Now/Next badges) at any moment.
   ========================================================== */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v = "") => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const load = p => fetch(p, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Optional time override for testing: ?now=YYYY-MM-DDTHH:MM
  const nowParam = new URLSearchParams(location.search).get("now");
  const nowOffset = nowParam ? new Date(nowParam) - Date.now() : 0;
  const now = () => new Date(Date.now() + nowOffset);

  let E, T, SPEAKERS, AGENDA, FAQ, byId = {};

  const at = (date, time) => new Date(`${date}T${time}:00${E.timezoneOffset || "Z"}`);
  const atStamp = stamp => new Date(`${stamp}${stamp.length <= 16 ? ":00" : ""}${E.timezoneOffset || "Z"}`);
  const ticketHref = url => (url && url !== "#") ? url : "#tickets";
  const isExternal = url => url && url !== "#" && !url.startsWith("#");

  Promise.all([
    load("content/event.json"),
    load("content/speakers.json"),
    load("content/agenda.json"),
    load("content/faq.json")
  ]).then(([e, s, a, f]) => {
    E = e;
    T = e.tickets || { tiers: [] };
    SPEAKERS = s.filter(x => x.id);
    AGENDA = a.days || [];
    FAQ = f;
    SPEAKERS.forEach(sp => (byId[sp.id] = sp));
    renderAll();
  }).catch(err => {
    console.error(err);
    const msg = document.createElement("p");
    msg.className = "load-error";
    msg.textContent = location.protocol === "file:"
      ? "Content couldn't load because the page was opened as a file. Preview it with a local server (see README) or on GitHub Pages."
      : "Content couldn't load. Check that the files in /content are valid JSON.";
    document.body.prepend(msg);
  });

  function renderAll() {
    bindText();
    renderTicker();
    renderReasons();
    renderStats();
    renderThemes();
    renderSpeakers();
    renderTickets();
    renderAgenda();
    renderGallery();
    renderFaq();
    setupNotify();
    splitHeadings();
    startClock();
    setupReveal();
    setupEffects();
  }

  /* ---------- Simple text bindings ---------- */
  function dateLabel() {
    const opts = { day: "numeric", month: "long", year: "numeric" };
    const s = at(E.startDate, E.startTime), e = at(E.endDate || E.startDate, E.endTime);
    const fmt = d => d.toLocaleDateString("en-GB", opts);
    if (E.startDate === E.endDate || !E.endDate) return fmt(s);
    return s.getMonth() === e.getMonth()
      ? `${s.getDate()}–${fmt(e)}`
      : `${s.toLocaleDateString("en-GB", { day: "numeric", month: "long" })} – ${fmt(e)}`;
  }

  const lowestTier = () => (T.tiers || []).reduce((lo, t) => {
    const n = parseFloat(String(t.price).replace(/[^\d.]/g, ""));
    return (!lo || n < lo.n) && /person/i.test(t.per || "person") ? { n, t } : lo;
  }, null);

  function bindText() {
    const lo = lowestTier();
    const map = {
      city: E.city,
      dateLabel: dateLabel(),
      aboutTitle: E.aboutTitle,
      venueName: E.venue?.name,
      venueAddress: E.venue?.address,
      registerText: E.registration?.text,
      ticketNote: T.note,
      fromPrice: lo ? `${T.currency || "€"}${lo.t.price}` : "",
      stickyTitle: lo ? `${lo.t.name} · ${T.currency || "€"}${lo.t.price}` : (E.registration?.label || "Tickets"),
      footer: E.footer,
      contactEmail: E.contactEmail
    };
    $$("[data-bind]").forEach(el => { const v = map[el.dataset.bind]; if (v != null) el.textContent = v; });
    document.title = `${E.name}: get your ticket`;
    const c = $("#contactLink"); if (E.contactEmail) c.href = `mailto:${E.contactEmail}`;
    const m = $("#mapLink"); if (E.venue?.mapUrl) m.href = E.venue.mapUrl; else m.hidden = true;

    // Seats-left bar: only shown when the team fills in real numbers
    if (T.showSeats && T.capacity && T.sold > 0) {
      const left = Math.max(0, T.capacity - T.sold), pct = Math.min(100, Math.round(T.sold / T.capacity * 100));
      const box = $("[data-seats]"); box.hidden = false;
      $("[data-seats-text]").textContent = left ? `${pct}% sold · only ${left} seats left` : "Sold out";
      requestAnimationFrame(() => requestAnimationFrame(() => box.style.setProperty("--pct", pct + "%")));
    }
  }

  function renderTicker() {
    const words = E.ticker || [E.name, dateLabel(), E.city];
    const one = words.map(w => `<span>${esc(w)}</span><span class="dot">✦</span>`).join("");
    $("#tickerTrack").innerHTML = one + one + one + one;
  }

  function renderReasons() {
    $("#reasons").innerHTML = (E.reasons || []).map((r, i) => `
      <article class="reason reveal" style="--i:${i}">
        <span class="num">${String(i + 1).padStart(2, "0")}</span>
        <h3>${esc(r.title)}</h3><p>${esc(r.text)}</p>
      </article>`).join("");
  }

  function renderStats() {
    $("#stats").innerHTML = (E.stats || []).map((s, i) =>
      `<li class="reveal" style="--i:${i}"><strong data-count="${esc(s.value)}">${esc(s.value)}</strong><span>${esc(s.label)}</span></li>`).join("");
  }

  /* ---------- Themes: expanding panels ---------- */
  function renderThemes() {
    const grid = $("#themesGrid");
    grid.innerHTML = (E.themes || []).map((t, i) => `
      <button class="panel reveal${i === 0 ? " active" : ""}" style="--i:${i}" aria-expanded="${i === 0}">
        <img src="${esc(t.image)}" alt="" loading="lazy">
        <div class="p-body">
          <span class="p-num">${String(i + 1).padStart(2, "0")}</span>
          <h3>${esc(t.title)}</h3><p>${esc(t.text)}</p>
        </div>
      </button>`).join("");
    const panels = $$(".panel", grid);
    const activate = p => panels.forEach(x => { x.classList.toggle("active", x === p); x.setAttribute("aria-expanded", x === p); });
    panels.forEach(p => {
      p.addEventListener("click", () => activate(p));
      if (finePointer) p.addEventListener("mouseenter", () => activate(p));
    });
    // Auto-cycle until the visitor interacts
    if (!reduced) {
      let i = 0, timer = setInterval(() => { i = (i + 1) % panels.length; activate(panels[i]); }, 3800);
      grid.addEventListener("pointerenter", () => clearInterval(timer), { once: true });
      grid.addEventListener("focusin", () => clearInterval(timer), { once: true });
    }
  }

  /* ---------- Speakers ---------- */
  const initials = n => n.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  const avatar = sp => sp.photo
    ? `<img src="${esc(sp.photo)}" alt="${esc(sp.name)}" loading="lazy">`
    : `<span class="initials">${esc(initials(sp.name))}</span>`;

  function renderSpeakers() {
    const total = (E.stats || []).find(s => /speaker/i.test(s.label));
    const more = total ? parseInt(total.value, 10) - SPEAKERS.length : 0;
    $("#speakersGrid").innerHTML = SPEAKERS.map((sp, i) => `
      <button class="speaker tilt reveal" style="--i:${i % 4}" data-speaker="${esc(sp.id)}" aria-haspopup="dialog">
        <span class="glare"></span>
        <div class="avatar">${avatar(sp)}</div>
        <div class="meta">
          <h3>${esc(sp.name)}</h3>
          <p>${esc(sp.role)}${sp.org ? ", " + esc(sp.org) : ""}</p>
          <span class="tag">View profile →</span>
        </div>
      </button>`).join("") + `
      <a class="speaker-cta tilt reveal" href="#tickets">
        <strong>${more > 0 ? `+ ${more} more speakers` : "Be in the room"}</strong>
        <span>Get your ticket <span class="arrow">→</span></span>
      </a>`;
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-speaker]");
      if (b) openSpeaker(b.dataset.speaker);
    });
    const dlg = $("#speakerDialog");
    $(".dialog-close", dlg).addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
  }

  function openSpeaker(id) {
    const sp = byId[id]; if (!sp) return;
    const talks = [];
    AGENDA.forEach(d => d.sessions.forEach(s => { if ((s.speakers || []).includes(id)) talks.push(`${d.label}, ${s.start}: ${s.title}`); }));
    $("#speakerDialogBody").innerHTML = `
      <div class="dialog-body">
        <div class="avatar">${avatar(sp)}</div>
        <div class="text">
          <p class="label gold">${esc(sp.role)}${sp.org ? " · " + esc(sp.org) : ""}</p>
          <h3>${esc(sp.name)}</h3>
          <p>${esc(sp.bio || "")}</p>
          ${talks.length ? `<p class="label" style="margin-top:1.5em">Sessions</p><ul>${talks.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          <a href="#tickets" class="btn btn-gold btn-sm" data-close>See ${esc(sp.name.split(" ")[0])} live: get tickets</a>
        </div>
      </div>`;
    $("#speakerDialog").showModal();
  }

  /* ---------- Tickets ---------- */
  function renderTickets() {
    const cur = T.currency || "€";
    $("#ticketGrid").innerHTML = (T.tiers || []).map((t, i) => {
      const href = ticketHref(t.url || E.registration?.url);
      const ext = isExternal(t.url || E.registration?.url);
      return `
      <article class="ticket tilt reveal${t.featured ? " featured" : ""}" style="--i:${i}">
        <span class="glare"></span>
        ${t.badge ? `<span class="badge">${esc(t.badge)}</span>` : ""}
        <p class="t-name">${esc(t.name)}</p>
        <div class="t-price"><strong>${esc(cur)}${esc(t.price)}</strong>${t.was ? `<s>${esc(cur)}${esc(t.was)}</s>` : ""}</div>
        <p class="t-per">${esc(t.per || "")}</p>
        ${t.earlyBird ? `<p class="t-eb" data-eb></p>` : ""}
        <ul>${(t.perks || []).map(p => `<li>${esc(p)}</li>`).join("")}</ul>
        <a class="btn ${t.featured ? "btn-gold btn-shine" : ""} magnetic" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>Get ${esc(t.name)}</a>
      </article>`;
    }).join("");
  }

  /* ---------- Agenda ---------- */
  let activeDay = 0, expanded = false;
  const PREVIEW = 5;

  function renderAgenda() {
    const today = now().toISOString().slice(0, 10);
    const idx = AGENDA.findIndex(d => d.date === today);
    if (idx >= 0) activeDay = idx;

    $("#dayTabs").innerHTML = AGENDA.map((d, i) => {
      const dt = new Date(d.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      return `<button class="tab" role="tab" data-day="${i}" aria-selected="${i === activeDay}">${esc(d.label)} · ${dt}</button>`;
    }).join("");
    $("#dayTabs").addEventListener("click", e => {
      const t = e.target.closest("[data-day]"); if (!t) return;
      activeDay = +t.dataset.day; expanded = false;
      $$(".tab").forEach(b => b.setAttribute("aria-selected", b === t));
      drawSessions();
    });

    const tracks = [...new Set(AGENDA.flatMap(d => d.sessions.map(s => s.track)).filter(Boolean))];
    $("#trackFilter").insertAdjacentHTML("beforeend", tracks.map(t => `<option>${esc(t)}</option>`).join(""));
    $("#trackFilter").addEventListener("change", drawSessions);
    $("#agendaSearch").addEventListener("input", drawSessions);
    $("#agendaMore").addEventListener("click", () => { expanded = true; drawSessions(); });

    $("#agendaList").addEventListener("click", e => {
      const b = e.target.closest("[data-ics]"); if (!b) return;
      const [d, s] = b.dataset.ics.split(":").map(Number);
      downloadIcs(AGENDA[d], AGENDA[d].sessions[s]);
    });
    drawSessions();
  }

  function drawSessions() {
    const day = AGENDA[activeDay]; if (!day) return;
    const track = $("#trackFilter").value;
    const q = $("#agendaSearch").value.trim().toLowerCase();
    const filtering = !!(track || q);
    const t = now();
    let nextMarked = false, shown = 0, hiddenCount = 0;

    const html = day.sessions.map((s, i) => {
      const names = (s.speakers || []).map(id => byId[id]?.name || id);
      const hay = [s.title, s.description, s.track, ...names].join(" ").toLowerCase();
      if (track && s.track !== track) return "";
      if (q && !hay.includes(q)) return "";
      if (!filtering && !expanded && shown >= PREVIEW) { hiddenCount++; return ""; }
      shown++;

      const start = at(day.date, s.start), end = at(day.date, s.end);
      let state = "", badge = "";
      if (t >= start && t < end) { state = "is-now"; badge = `<span class="pill now">Now</span>`; }
      else if (t >= end) state = "is-past";
      else if (!nextMarked && start - t < 1000 * 60 * 60 * 24) { nextMarked = true; badge = `<span class="pill next">Up next</span>`; }

      const who = (s.speakers || []).map(id =>
        `<button data-speaker="${esc(id)}">${esc(byId[id]?.name || id)}</button>`).join(", ");

      return `
        <li class="session ${state}" style="--i:${shown - 1}">
          <time datetime="${day.date}T${s.start}">${esc(s.start)}<small>until ${esc(s.end)}</small></time>
          <div>
            ${badge}${s.track ? `<span class="pill">${esc(s.track)}</span>` : ""}
            <h3>${esc(s.title)}</h3>
            ${s.description ? `<p>${esc(s.description)}</p>` : ""}
            ${who ? `<p class="who">${who}</p>` : ""}
          </div>
          <button class="ics" data-ics="${activeDay}:${i}" title="Add to calendar">+ Calendar</button>
        </li>`;
    }).join("");
    $("#agendaList").innerHTML = html;
    $("#agendaEmpty").hidden = !!html.trim();
    const more = $("#agendaMore");
    more.hidden = !hiddenCount;
    more.textContent = `Show the full day (+${hiddenCount})`;
  }

  function downloadIcs(day, s) {
    const f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const names = (s.speakers || []).map(id => byId[id]?.name).filter(Boolean).join(", ");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Leading Through Change//EN", "BEGIN:VEVENT",
      `UID:${day.date}-${s.start}-${Math.random().toString(36).slice(2)}@ltc`,
      `DTSTAMP:${f(new Date())}`,
      `DTSTART:${f(at(day.date, s.start))}`, `DTEND:${f(at(day.date, s.end))}`,
      `SUMMARY:${(E.name + ": " + s.title).replace(/[,;]/g, "\\$&")}`,
      `DESCRIPTION:${[s.description, names].filter(Boolean).join(" — ").replace(/[,;]/g, "\\$&")}`,
      `LOCATION:${[E.venue?.name, E.venue?.address].filter(Boolean).join(", ").replace(/[,;]/g, "\\$&")}`,
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = s.title.replace(/[^\w]+/g, "-").toLowerCase() + ".ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- Countdown, early bird, live state, clock ---------- */
  function startClock() {
    const start = at(E.startDate, E.startTime);
    const end = at(E.endDate || E.startDate, E.endTime);
    const eb = T.earlyBirdEnds ? atStamp(T.earlyBirdEnds) : null;
    const pad = n => String(n).padStart(2, "0");
    const set = (el, v) => {
      if (el.textContent === v) return;
      el.textContent = v;
      if (!reduced) { el.classList.remove("flip"); void el.offsetWidth; el.classList.add("flip"); }
    };
    let lastMinute = -1;

    const tick = () => {
      const t = now();
      if (t < start) {
        let s = Math.floor((start - t) / 1000);
        const d = Math.floor(s / 86400); s %= 86400;
        const h = Math.floor(s / 3600); s %= 3600;
        const m = Math.floor(s / 60); s %= 60;
        const vals = { d: pad(d), h: pad(h), m: pad(m), s: pad(s) };
        $$("[data-cd]").forEach(el => set(el, vals[el.dataset.cd]));
      } else {
        $$("[data-countdown]").forEach(cd => (cd.hidden = true));
        $$("[data-live]").forEach(b => { b.hidden = false; b.textContent = t < end ? "Happening now" : "Thank you for joining us"; });
      }

      // Early-bird line
      let ebText = "";
      if (eb && t < eb) {
        const ms = eb - t, d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
        ebText = d > 0 ? `Early bird ends in ${d}d ${h}h` : `Early bird ends in ${h}h ${m}m`;
      } else if (eb) ebText = "Early bird has ended";
      $$("[data-eb]").forEach(el => { if (el.textContent !== ebText) el.textContent = ebText; });

      drawClockHands(t);
      if (t.getMinutes() !== lastMinute) { lastMinute = t.getMinutes(); drawSessions(); }
    };

    // Build clock ticks once
    const ticks = $("#clockTicks");
    ticks.innerHTML = Array.from({ length: 60 }, (_, i) => {
      const major = i % 5 === 0, a = i * 6 * Math.PI / 180, r1 = major ? 84 : 89, r2 = 93;
      return `<line class="tick${major ? " major" : ""}" x1="${(Math.sin(a) * r1).toFixed(2)}" y1="${(-Math.cos(a) * r1).toFixed(2)}" x2="${(Math.sin(a) * r2).toFixed(2)}" y2="${(-Math.cos(a) * r2).toFixed(2)}"/>`;
    }).join("");

    tick();
    setInterval(tick, 1000);
  }

  let secTurns = 0, lastSec = -1;
  function drawClockHands(t) {
    const s = t.getSeconds(), m = t.getMinutes() + s / 60, h = (t.getHours() % 12) + m / 60;
    if (lastSec !== -1 && s < lastSec) secTurns++;   // keep rotating forward past 59 → 0
    lastSec = s;
    $("#handS").style.transform = `rotate(${(secTurns * 360) + s * 6}deg)`;
    $("#handM").style.transform = `rotate(${m * 6}deg)`;
    $("#handH").style.transform = `rotate(${h * 30}deg)`;
  }

  /* ---------- Gallery ---------- */
  function renderGallery() {
    const imgs = E.gallery || [];
    $("#gallery").innerHTML = [...imgs, ...imgs].map(src => `<img src="${esc(src)}" alt="" loading="lazy">`).join("");
  }

  /* ---------- FAQ ---------- */
  function renderFaq() {
    $("#faqList").innerHTML = FAQ.filter(f => f.q).map((f, i) =>
      `<details class="reveal" style="--i:${i}"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  }

  /* ---------- Notify ---------- */
  function setupNotify() {
    const r = E.registration || {};
    $("#notifyForm").addEventListener("submit", async e => {
      e.preventDefault();
      const email = $("#notifyEmail").value.trim(), msg = $("#notifyMsg");
      if (r.notifyEndpoint) {
        try {
          const res = await fetch(r.notifyEndpoint, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(e.target) });
          msg.textContent = res.ok ? "Thanks. We'll remind you before prices go up." : "Something went wrong. Please try again.";
          if (res.ok) e.target.reset();
        } catch { msg.textContent = "Something went wrong. Please try again."; }
      } else {
        location.href = `mailto:${E.contactEmail}?subject=${encodeURIComponent("Remind me: " + E.name)}&body=${encodeURIComponent("Please remind " + email + " before ticket prices go up.")}`;
      }
    });
  }

  /* ---------- Heading word split + hero letters ---------- */
  function splitHeadings() {
    $$(".split").forEach(h => {
      const words = h.textContent.trim().split(/\s+/);
      h.setAttribute("aria-label", h.textContent.trim());
      h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${esc(w)}</span></span>`).join(" ");
      h.classList.add("reveal-split");
    });
    const title = $("#heroTitle");
    title.innerHTML = [...title.textContent.trim()].map((c, i) => `<span class="ch" aria-hidden="true" style="--i:${i}">${esc(c)}</span>`).join("");
  }

  /* ---------- Reveal + counters ---------- */
  function setupReveal() {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      $$("[data-count]", en.target).forEach(countUp);
      if (en.target.matches("[data-count]")) countUp(en.target);
      io.unobserve(en.target);
    }), { threshold: .15, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal, .reveal-split, .eyebrow, .spin-in").forEach(el => io.observe(el));
  }

  function countUp(el) {
    if (el.dataset.counted) return; el.dataset.counted = 1;
    const raw = el.dataset.count, n = parseFloat(raw);
    if (isNaN(n) || reduced) return;
    const suffix = raw.replace(/[\d.]/g, ""), t0 = performance.now(), dur = 1600;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 4))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Motion effects ---------- */
  function setupEffects() {
    rotator();
    if (reduced) return;
    goldDust();
    if (!finePointer) return;

    // Hero parallax: image and clock drift against the cursor
    const hero = $(".hero"), img = $("#heroImg"), clock = $("#clock");
    hero.addEventListener("pointermove", e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      img.style.setProperty("--px", `${x * -24}px`); img.style.setProperty("--py", `${y * -18}px`);
      clock.style.setProperty("--cx", `${x * 30}px`); clock.style.setProperty("--cy", `${y * 24}px`);
    });

    // Magnetic buttons
    $$(".magnetic").forEach(b => {
      b.addEventListener("pointermove", e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      b.addEventListener("pointerleave", () => (b.style.transform = ""));
    });

    // 3D tilt + glare on cards
    $$(".tilt").forEach(c => {
      c.addEventListener("pointermove", e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ry", `${(x - .5) * 10}deg`); c.style.setProperty("--rx", `${(.5 - y) * 10}deg`);
        c.style.setProperty("--mx", `${x * 100}%`); c.style.setProperty("--my", `${y * 100}%`);
      });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }

  // Typewriter word swap in the hero tagline
  function rotator() {
    const el = $("#rotator"), words = E.rotatingWords || ["leading"];
    if (reduced || words.length < 2) { el.textContent = words[0]; return; }
    let w = 0, i = words[0].length, deleting = false;
    el.innerHTML = `<span class="txt">${esc(words[0])}</span><span class="caret"></span>`;
    const txt = $(".txt", el);
    const step = () => {
      const word = words[w];
      if (!deleting && i === word.length) { deleting = true; return setTimeout(step, 2200); }
      if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; return setTimeout(step, 250); }
      i += deleting ? -1 : 1;
      txt.textContent = words[w].slice(0, i);
      setTimeout(step, deleting ? 45 : 85);
    };
    setTimeout(step, 2600);
  }

  // Floating gold particles in the hero that shy away from the cursor
  function goldDust() {
    const cv = $("#dust"), ctx = cv.getContext("2d"), hero = $(".hero");
    let w, h, dpr, parts = [], mouse = { x: -999, y: -999 }, visible = true, raf;
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, w * h / 16000));
      parts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.6 + .4,
        vx: (Math.random() - .5) * .15, vy: -(Math.random() * .35 + .08), a: Math.random() * .6 + .2, tw: Math.random() * Math.PI * 2
      }));
    };
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14400) { const f = (14400 - d2) / 14400 * .9; p.x += dx / Math.sqrt(d2 + .01) * f * 2; p.y += dy / Math.sqrt(d2 + .01) * f * 2; }
        p.x += p.vx; p.y += p.vy; p.tw += .03;
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
        if (p.x < -5) p.x = w + 5; if (p.x > w + 5) p.x = -5;
        ctx.globalAlpha = p.a * (.6 + Math.sin(p.tw) * .4);
        ctx.fillStyle = "#C8A96A";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = visible ? requestAnimationFrame(frame) : null;
    };
    hero.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener("pointerleave", () => (mouse.x = mouse.y = -999));
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(hero);
    addEventListener("resize", resize);
    resize(); raf = requestAnimationFrame(frame);
  }

  /* ---------- Nav, progress bar, sticky CTA, ticker skew ---------- */
  const nav = $("#nav"), bar = $("#progress"), sticky = $("#stickyCta"), ticker = $("#ticker"), why = $(".why");
  let lastY = scrollY, skew = 0, ticking = false;
  const ctaZones = () => [$("#tickets"), $("#register"), $(".hero")].filter(Boolean);
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle("solid", y > 40);
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    // Sticky bar shows except when a ticket button is already on screen
    const inZone = ctaZones().some(z => { const r = z.getBoundingClientRect(); return r.top < innerHeight * .75 && r.bottom > innerHeight * .25; });
    const show = !inZone && y > innerHeight * .6;
    sticky.classList.toggle("show", show);
    sticky.setAttribute("aria-hidden", !show);
    $("a", sticky).tabIndex = show ? 0 : -1;

    if (!reduced) {
      skew = Math.max(-4, Math.min(4, (y - lastY) * .12));
      ticker.style.setProperty("--skew", `${skew}deg`);
      if (why) why.style.setProperty("--par", `${(why.getBoundingClientRect().top) * -.15}px`);
      clearTimeout(onScroll.t); onScroll.t = setTimeout(() => ticker.style.setProperty("--skew", "0deg"), 120);
    }
    lastY = y; ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  const toggle = $(".nav-toggle"), links = $(".nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  links.addEventListener("click", e => { if (e.target.closest("a")) links.classList.remove("open"); });
})();
