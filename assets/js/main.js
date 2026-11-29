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

  // Optional time override for testing: ?now=YYYY-MM-DDTHH:MM
  const nowParam = new URLSearchParams(location.search).get("now");
  const nowOffset = nowParam ? new Date(nowParam) - Date.now() : 0;
  const now = () => new Date(Date.now() + nowOffset);

  let E, SPEAKERS, AGENDA, FAQ, byId = {};

  const at = (date, time) => new Date(`${date}T${time}:00${E.timezoneOffset || "Z"}`);

  Promise.all([
    load("content/event.json"),
    load("content/speakers.json"),
    load("content/agenda.json"),
    load("content/faq.json")
  ]).then(([e, s, a, f]) => {
    E = e;
    SPEAKERS = s.filter(x => x.id);
    AGENDA = a.days || [];
    FAQ = f;
    SPEAKERS.forEach(sp => (byId[sp.id] = sp));
    renderAll();
  }).catch(err => {
    console.error(err);
    const msg = document.createElement("p");
    msg.className = "load-error";
    msg.innerHTML = location.protocol === "file:"
      ? "Content couldn't load because the page was opened as a file. Preview it with a local server (see README) or on GitHub Pages."
      : "Content couldn't load. Check that the files in /content are valid JSON.";
    document.body.prepend(msg);
  });

  function renderAll() {
    bindText();
    renderStats();
    renderThemes();
    renderSpeakers();
    renderAgenda();
    renderGallery();
    renderFaq();
    setupRegister();
    startClock();
    setupReveal();
  }

  /* ---------- Simple text bindings ---------- */
  function dateLabel() {
    const opts = { day: "numeric", month: "long", year: "numeric" };
    const s = at(E.startDate, E.startTime), e = at(E.endDate || E.startDate, E.endTime);
    const fmt = d => d.toLocaleDateString("en-GB", opts);
    if (E.startDate === E.endDate || !E.endDate) return fmt(s);
    const sameMonth = s.getMonth() === e.getMonth();
    return sameMonth
      ? `${s.getDate()}–${fmt(e)}`
      : `${s.toLocaleDateString("en-GB", { day: "numeric", month: "long" })} – ${fmt(e)}`;
  }

  function bindText() {
    const map = {
      tagline: E.tagline,
      city: E.city,
      dateLabel: dateLabel(),
      heroFoot: E.heroFoot,
      aboutTitle: E.aboutTitle,
      venueName: E.venue?.name,
      venueAddress: E.venue?.address,
      venueNotes: E.venue?.notes,
      registerLabel: E.registration?.label || "Register",
      registerText: E.registration?.text,
      footer: E.footer,
      contactEmail: E.contactEmail
    };
    $$("[data-bind]").forEach(el => { const v = map[el.dataset.bind]; if (v != null) el.textContent = v; });
    $$('[data-bind-html="aboutBody"]').forEach(el => {
      el.innerHTML = (E.aboutBody || []).map(p => `<p>${esc(p)}</p>`).join("");
    });
    document.title = E.name;
    const c = $("#contactLink"); if (E.contactEmail) c.href = `mailto:${E.contactEmail}`;
    const m = $("#mapLink"); if (E.venue?.mapUrl) m.href = E.venue.mapUrl; else m.hidden = true;
  }

  function renderStats() {
    $("#stats").innerHTML = (E.stats || []).map(s =>
      `<li><strong data-count="${esc(s.value)}">${esc(s.value)}</strong><span>${esc(s.label)}</span></li>`).join("");
  }

  function renderThemes() {
    $("#themesGrid").innerHTML = (E.themes || []).map(t => `
      <article class="theme reveal">
        <img src="${esc(t.image)}" alt="" loading="lazy">
        <div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div>
      </article>`).join("");
  }

  /* ---------- Speakers ---------- */
  const initials = n => n.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  const avatar = sp => sp.photo
    ? `<img src="${esc(sp.photo)}" alt="${esc(sp.name)}" loading="lazy">`
    : `<span class="initials">${esc(initials(sp.name))}</span>`;

  function renderSpeakers() {
    $("#speakersGrid").innerHTML = SPEAKERS.map(sp => `
      <button class="speaker reveal" data-speaker="${esc(sp.id)}" aria-haspopup="dialog">
        <div class="avatar">${avatar(sp)}</div>
        <div class="meta">
          <h3>${esc(sp.name)}</h3>
          <p>${esc(sp.role)}${sp.org ? ", " + esc(sp.org) : ""}</p>
          <span class="tag">View profile →</span>
        </div>
      </button>`).join("");
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-speaker]");
      if (b) openSpeaker(b.dataset.speaker);
    });
    const dlg = $("#speakerDialog");
    $(".dialog-close", dlg).addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  }

  function openSpeaker(id) {
    const sp = byId[id]; if (!sp) return;
    const talks = [];
    AGENDA.forEach(d => d.sessions.forEach(s => { if ((s.speakers || []).includes(id)) talks.push(`${d.label}, ${s.start} — ${s.title}`); }));
    $("#speakerDialogBody").innerHTML = `
      <div class="dialog-body">
        <div class="avatar">${avatar(sp)}</div>
        <div class="text">
          <p class="label gold">${esc(sp.role)}${sp.org ? " · " + esc(sp.org) : ""}</p>
          <h3>${esc(sp.name)}</h3>
          <p>${esc(sp.bio || "")}</p>
          ${talks.length ? `<p class="label" style="margin-top:1.5em">Sessions</p><ul>${talks.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        </div>
      </div>`;
    $("#speakerDialog").showModal();
  }

  /* ---------- Agenda ---------- */
  let activeDay = 0;

  function renderAgenda() {
    // Start on today's tab during the event
    const today = now().toISOString().slice(0, 10);
    const idx = AGENDA.findIndex(d => d.date === today);
    if (idx >= 0) activeDay = idx;

    $("#dayTabs").innerHTML = AGENDA.map((d, i) => {
      const dt = new Date(d.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      return `<button class="tab" role="tab" data-day="${i}" aria-selected="${i === activeDay}">${esc(d.label)} · ${dt}</button>`;
    }).join("");
    $("#dayTabs").addEventListener("click", e => {
      const t = e.target.closest("[data-day]"); if (!t) return;
      activeDay = +t.dataset.day;
      $$(".tab").forEach(b => b.setAttribute("aria-selected", b === t));
      drawSessions();
    });

    const tracks = [...new Set(AGENDA.flatMap(d => d.sessions.map(s => s.track)).filter(Boolean))];
    $("#trackFilter").insertAdjacentHTML("beforeend", tracks.map(t => `<option>${esc(t)}</option>`).join(""));
    $("#trackFilter").addEventListener("change", drawSessions);
    $("#agendaSearch").addEventListener("input", drawSessions);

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
    const t = now();
    let nextMarked = false;

    const html = day.sessions.map((s, i) => {
      const names = (s.speakers || []).map(id => byId[id]?.name || id);
      const hay = [s.title, s.description, s.track, ...names].join(" ").toLowerCase();
      if (track && s.track !== track) return "";
      if (q && !hay.includes(q)) return "";

      const start = at(day.date, s.start), end = at(day.date, s.end);
      let state = "", badge = "";
      if (t >= start && t < end) { state = "is-now"; badge = `<span class="pill now">Now</span>`; }
      else if (t >= end) state = "is-past";
      else if (!nextMarked && start - t < 1000 * 60 * 60 * 24) { nextMarked = true; badge = `<span class="pill next">Up next</span>`; }

      const who = (s.speakers || []).map(id =>
        `<button data-speaker="${esc(id)}">${esc(byId[id]?.name || id)}</button>`).join(", ");

      return `
        <li class="session ${state}">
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

  /* ---------- Countdown + live state ---------- */
  function startClock() {
    const start = at(E.startDate, E.startTime);
    const end = at(E.endDate || E.startDate, E.endTime);
    const cd = $("#countdown"), banner = $("#liveBanner");
    const pad = n => String(n).padStart(2, "0");
    let lastMinute = -1;

    const tick = () => {
      const t = now();
      if (t < start) {
        let s = Math.floor((start - t) / 1000);
        const d = Math.floor(s / 86400); s %= 86400;
        const h = Math.floor(s / 3600); s %= 3600;
        const m = Math.floor(s / 60); s %= 60;
        $('[data-cd="d"]').textContent = pad(d);
        $('[data-cd="h"]').textContent = pad(h);
        $('[data-cd="m"]').textContent = pad(m);
        $('[data-cd="s"]').textContent = pad(s);
      } else {
        cd.hidden = true; banner.hidden = false;
        banner.textContent = t < end ? "Happening now" : "Thank you for joining us";
      }
      // Refresh Now/Next badges once a minute
      if (t.getMinutes() !== lastMinute) { lastMinute = t.getMinutes(); drawSessions(); }
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Gallery ---------- */
  function renderGallery() {
    const imgs = E.gallery || [];
    $("#gallery").innerHTML = [...imgs, ...imgs].map(src => `<img src="${esc(src)}" alt="" loading="lazy">`).join("");
  }

  /* ---------- FAQ ---------- */
  function renderFaq() {
    $("#faqList").innerHTML = FAQ.filter(f => f.q).map(f =>
      `<details class="reveal"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  }

  /* ---------- Register + notify ---------- */
  function setupRegister() {
    const r = E.registration || {};
    $("#registerBtn").href = r.url || "#";
    $("#notifyForm").addEventListener("submit", async e => {
      e.preventDefault();
      const email = $("#notifyEmail").value.trim(), msg = $("#notifyMsg");
      if (r.notifyEndpoint) {
        try {
          const res = await fetch(r.notifyEndpoint, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(e.target) });
          msg.textContent = res.ok ? "Thanks — we'll keep you posted." : "Something went wrong. Please try again.";
          if (res.ok) e.target.reset();
        } catch { msg.textContent = "Something went wrong. Please try again."; }
      } else {
        location.href = `mailto:${E.contactEmail}?subject=${encodeURIComponent("Keep me posted: " + E.name)}&body=${encodeURIComponent("Please add " + email + " to the updates list.")}`;
      }
    });
  }

  /* ---------- Nav, reveal, counters ---------- */
  function setupReveal() {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      $$("[data-count]", en.target).forEach(countUp);
      io.unobserve(en.target);
    }), { threshold: .15 });
    $$(".reveal").forEach(el => io.observe(el));
  }

  function countUp(el) {
    const raw = el.dataset.count, n = parseFloat(raw);
    if (isNaN(n)) return;
    const suffix = raw.replace(/[\d.]/g, ""), t0 = performance.now(), dur = 1200;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const toggle = $(".nav-toggle"), links = $(".nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  links.addEventListener("click", e => { if (e.target.closest("a")) links.classList.remove("open"); });
})();
