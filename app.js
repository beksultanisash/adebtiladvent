/* ==========================================================================
   Ғажайып желтоқсан — логика
   Мазмұнды өзгерту үшін content.js файлын өңдеңіз, бұл файлды емес.
   ========================================================================== */
(function () {
  "use strict";

  const MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  const WEEKDAYS = ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"];
  const TOTAL_DAYS = 31;
  const DATA = window.ADVENT || (typeof ADVENT !== "undefined" ? ADVENT : { days: {}, motivations: [], wishes: [] });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (id) => document.getElementById(id);

  /* ---------- localStorage (қауіпсіз) ---------- */
  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) { /* жеке режимде сақталмауы мүмкін */ }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch (e) { /* елемейміз */ }
    },
  };

  /* ---------- Уақыт ----------
     Тексеру үшін: index.html?date=2026-12-15 — сайт сол күнді «бүгін» деп санайды.
     Уақытты да беруге болады: ?date=2026-12-31&time=23:59:50 (салютты тексеру) */
  let timeOffset = 0;
  (function initTestDate() {
    const params = new URLSearchParams(location.search);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.get("date") || "");
    if (!m) return;
    const t = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(params.get("time") || "");
    const real = new Date();
    const fake = t
      ? new Date(+m[1], +m[2] - 1, +m[3], +t[1], +t[2], +(t[3] || 0))
      : new Date(+m[1], +m[2] - 1, +m[3], real.getHours(), real.getMinutes(), real.getSeconds());
    if (!isNaN(fake)) timeOffset = fake.getTime() - real.getTime();
  })();

  const now = () => new Date(Date.now() + timeOffset);

  /* Маусым жылы: қаңтарда — өткен жылдың желтоқсаны */
  function seasonYear(d) {
    return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
  }

  function isUnlocked(day, d) {
    const unlockAt = new Date(seasonYear(d), 11, day, 0, 0, 0);
    return d >= unlockAt;
  }

  function todayInDecember(d) {
    return d.getMonth() === 11 ? d.getDate() : null;
  }

  function dateKey(d) {
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  const pad = (n) => String(n).padStart(2, "0");

  /* ==========================================================================
     Аспан: жұлдыздар мен қар
     ========================================================================== */
  function makeStars() {
    const box = $("stars");
    const count = window.innerWidth < 640 ? 45 : 90;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "star";
      const size = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1.5;
      s.style.width = s.style.height = size + "px";
      s.style.left = Math.random() * 100 + "%";
      s.style.top = Math.random() * 70 + "%";
      s.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
      s.style.animationDuration = (2 + Math.random() * 3).toFixed(2) + "s";
      frag.appendChild(s);
    }
    box.appendChild(frag);
  }

  function startSnow() {
    const canvas = $("snow");
    const ctx = canvas.getContext("2d");
    let w, h, flakes, dpr;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(150, Math.round(w / (reduceMotion ? 30 : 10)));
      flakes = Array.from({ length: count }, () => newFlake(true));
    }

    function newFlake(anywhere) {
      const r = Math.random() * 2.6 + 0.8;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r,
        vy: r * 0.35 + 0.25,
        phase: Math.random() * Math.PI * 2,
        sway: Math.random() * 0.6 + 0.2,
        a: Math.random() * 0.5 + 0.35,
      };
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const day = isDay();
      ctx.strokeStyle = "rgba(120,150,200,0.35)";
      ctx.lineWidth = 0.8;
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255," + (day ? Math.min(1, f.a + 0.35) : f.a) + ")";
        ctx.fill();
        if (day) ctx.stroke();
      }
    }

    function tick() {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.012;
        f.y += f.vy;
        f.x += Math.sin(f.phase) * f.sway + 0.15;
        if (f.y > h + 10 || f.x > w + 10) flakes[i] = newFlake(false);
      }
      draw();
      requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener("resize", resize);
    if (reduceMotion) draw();
    else requestAnimationFrame(tick);
  }

  /* ==========================================================================
     Кіру
     ========================================================================== */
  function showLogin() {
    $("app").hidden = true;
    $("santa").hidden = true;
    $("login").hidden = false;
    music.hide();
    setTimeout(() => $("nameInput").focus(), 50);
  }

  function initLogin() {
    const form = $("loginForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("nameInput").value.trim().replace(/\s+/g, " ");
      if (!name) {
        form.classList.remove("shake");
        void form.offsetWidth;
        form.classList.add("shake");
        $("nameInput").focus();
        return;
      }
      store.set("advent.name", name);
      enterApp(name);
      music.start(); // «Кіру» басылды — музыка қосылады
    });

    $("logoutBtn").addEventListener("click", () => {
      store.remove("advent.name");
      $("nameInput").value = "";
      showLogin();
    });
  }

  let appStarted = false;

  function enterApp(name) {
    $("login").hidden = true;
    $("app").hidden = false;
    $("studentName").textContent = name;
    $("letterHello").textContent = name + ", бүгінгі сөзім саған:";

    if (!appStarted) {
      appStarted = true;
      renderHeader();
      renderHouse();
      startCountdown();
      initWish();
      initModal();
      initMascot();
      initReply();
      initCertificate();
      initWishSky();
    }
    updateProgress(false);
    showSanta();
    music.show();
    updateStreak();
    trackVisit();
  }

  function currentName() {
    const n = store.get("advent.name", "");
    return typeof n === "string" && n ? n : "Оқушы";
  }

  /* ==========================================================================
     Жоғарғы панель
     ========================================================================== */
  function renderHeader() {
    const d = now();
    $("todayLabel").textContent = d.getDate() + " " + MONTHS[d.getMonth()] + ", " + WEEKDAYS[d.getDay()];
  }

  /* ==========================================================================
     Күндізгі / түнгі режим
     ========================================================================== */
  function isDay() {
    return document.documentElement.dataset.theme === "day";
  }

  function applyTheme(day) {
    if (day) document.documentElement.dataset.theme = "day";
    else delete document.documentElement.dataset.theme;
    const btn = $("themeBtn");
    btn.setAttribute("aria-checked", String(day));
    btn.setAttribute("aria-label", day ? "Түнгі режимге ауысу" : "Күндізгі режимге ауысу");
  }

  function initTheme() {
    applyTheme(isDay());
    $("themeBtn").addEventListener("click", () => {
      const day = !isDay();
      applyTheme(day);
      store.set("advent.theme", day ? "day" : "night");
    });
  }

  /* ==========================================================================
     Таймер
     ========================================================================== */
  function startCountdown() {
    const els = { d: $("tDays"), h: $("tHours"), m: $("tMins"), s: $("tSecs") };

    const finalEl = $("finalCount");
    let wasJanuary = null; // null — бет жаңа ашылды

    $("celebrate").addEventListener("click", () => newYear(12000));

    function update() {
      const d = now();
      if (d.getMonth() === 0) {
        $("timer").hidden = true;
        $("countdownLabel").textContent = "Сағат 00:00 соқты!";
        $("celebrate").hidden = false;
        finalEl.hidden = true;
        if (wasJanuary === false) newYear(40000); // Жаңа жыл дәл қазір келді!
        else if (wasJanuary === null && d.getDate() === 1) newYear(14000); // 1 қаңтарда кірді
        wasJanuary = true;
        return;
      }
      wasJanuary = false;
      const target = new Date(d.getFullYear() + 1, 0, 1, 0, 0, 0);
      let diff = Math.max(0, Math.floor((target - d) / 1000));

      // Соңғы 10 секунд — экран ортасында үлкен сандар
      if (diff >= 1 && diff <= 10) {
        if (finalEl.textContent !== String(diff)) {
          finalEl.hidden = false;
          finalEl.textContent = diff;
          finalEl.classList.remove("tick");
          void finalEl.offsetWidth;
          finalEl.classList.add("tick");
        }
      } else if (!finalEl.hidden) {
        finalEl.hidden = true;
      }
      const days = Math.floor(diff / 86400);
      diff -= days * 86400;
      const hours = Math.floor(diff / 3600);
      diff -= hours * 3600;
      const mins = Math.floor(diff / 60);
      const secs = diff - mins * 60;
      els.d.textContent = pad(days);
      els.h.textContent = pad(hours);
      els.m.textContent = pad(mins);
      els.s.textContent = pad(secs);
    }

    update();
    setInterval(update, 250);
  }

  /* ==========================================================================
     Жаңа жыл салюты
     ========================================================================== */
  let bannerTimer;
  function newYear(ms) {
    const d = now();
    const year = d.getMonth() === 0 ? d.getFullYear() : d.getFullYear() + 1;
    const banner = $("nyBanner");
    $("nyYear").textContent = year;
    $("nyText").textContent = currentName() + ", Жаңа жыл құтты болсын!";
    banner.hidden = false;
    banner.classList.remove("show");
    void banner.offsetWidth;
    banner.classList.add("show");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      banner.classList.remove("show");
      setTimeout(() => (banner.hidden = true), 700);
    }, Math.min(ms, 9000));
    fireworks.start(ms);
  }

  const fireworks = (function () {
    const canvas = $("fireworks");
    const ctx = canvas.getContext("2d");
    const G = 0.06;
    let w = 0, h = 0, rockets = [], sparks = [], until = 0, running = false;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function launch() {
      const x = w * (0.12 + Math.random() * 0.76);
      const targetY = h * (0.12 + Math.random() * 0.33);
      rockets.push({ x, y: h + 4, vx: (Math.random() - 0.5) * 1.4, vy: -Math.sqrt(2 * G * (h - targetY)), hue: Math.random() * 360 });
    }

    function explode(r) {
      const n = 60 + Math.floor(Math.random() * 40);
      const ring = Math.random() < 0.3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
        const s = ring ? 3.6 + Math.random() * 0.4 : 0.8 + Math.random() * 3.8;
        sparks.push({
          x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 1, decay: 0.011 + Math.random() * 0.012,
          hue: r.hue + (Math.random() * 40 - 20), size: 1.4 + Math.random() * 1.4,
        });
      }
    }

    function frame() {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      if (Date.now() < until && Math.random() < 0.06) {
        launch();
        if (Math.random() < 0.25) launch();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += G;
        ctx.fillStyle = "hsl(" + r.hue + ",100%,75%)";
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (r.vy >= -0.6) {
          explode(r);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + G * 0.7;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = "hsla(" + p.hue + ",100%,62%," + p.life + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (Date.now() < until || rockets.length || sparks.length) {
        requestAnimationFrame(frame);
      } else {
        running = false;
        ctx.clearRect(0, 0, w, h);
        canvas.classList.remove("on");
      }
    }

    window.addEventListener("resize", () => running && resize());

    return {
      start(ms) {
        if (reduceMotion) return;
        until = Math.max(until, Date.now() + ms);
        canvas.classList.add("on");
        if (running) return;
        running = true;
        resize();
        for (let i = 0; i < 3; i++) setTimeout(launch, i * 250);
        requestAnimationFrame(frame);
      },
    };
  })();

  /* ==========================================================================
     Қатарынан кіру (streak)
     ========================================================================== */
  function isoDay(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function updateStreak() {
    const d = now();
    const today = isoDay(d);
    let days = store.get("advent.visits", []);
    if (!Array.isArray(days)) days = [];
    if (!days.includes(today)) {
      days.push(today);
      days = days.slice(-90);
      store.set("advent.visits", days);
    }

    const visited = new Set(days);
    const cursor = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    let n = 0;
    while (visited.has(isoDay(cursor))) {
      n++;
      cursor.setDate(cursor.getDate() - 1);
    }

    $("streakNum").textContent = n;
    $("streakText").textContent = n === 1 ? "күн — бастадық!" : "күн қатарынан";
    $("streak").classList.toggle("is-hot", n >= 3);
    $("streak").hidden = false;

    const MILESTONES = [3, 5, 7, 10, 14, 21, 31];
    if (MILESTONES.includes(n) && store.get("advent.streakCheered", "") !== today) {
      store.set("advent.streakCheered", today);
      setTimeout(() => showToast("🔥 Керемет! Сайтқа " + n + " күн қатарынан кірдің. Тоқтама!"), 1800);
    }
  }

  /* ==========================================================================
     Google кестесі: материалдар, хаттар, кірулер
     ========================================================================== */
  let wallWishes = []; // «Тілектер аспанындағы» мақұлданған тілектер
  const SHEET_URL = (function () {
    const u = typeof DATA.sheetUrl === "string" ? DATA.sheetUrl.trim() : "";
    if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) return u;
    // Компьютердегі тексеру үшін ғана
    if (location.hostname === "localhost" && /^http:\/\/localhost(:\d+)?\//.test(u)) return u;
    return "";
  })();

  function loadSheet() {
    if (!SHEET_URL) return;
    const cached = store.get("advent.sheetDays", null);
    if (cached && typeof cached === "object" && !Array.isArray(cached)) DATA.days = cached;
    const cachedWishes = store.get("advent.sheetWishes", []);
    if (Array.isArray(cachedWishes)) wallWishes = cachedWishes;

    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 15000);
    fetch(SHEET_URL, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((j) => {
        if (j && j.ok && j.days && typeof j.days === "object" && !Array.isArray(j.days)) {
          DATA.days = j.days;
          store.set("advent.sheetDays", j.days);
        }
        if (j && j.ok && Array.isArray(j.wishes)) {
          wallWishes = j.wishes;
          store.set("advent.sheetWishes", j.wishes);
          renderSky();
        }
      })
      .catch(() => { /* кесте ашылмаса — content.js немесе соңғы сақталған нұсқа */ })
      .finally(() => clearTimeout(timer));
  }

  function postSheet(payload) {
    return fetch(SHEET_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .then((j) => {
        if (!j || !j.ok) throw new Error("not ok");
        return j;
      });
  }

  /* Күніне бір рет: «бұл құрылғы бүгін кірді» (аты жіберілмейді) */
  function trackVisit() {
    if (!SHEET_URL) return;
    const today = isoDay(new Date());
    if (store.get("advent.visitSent", "") === today) return;
    let id = store.get("advent.device", "");
    if (typeof id !== "string" || !id) {
      id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      store.set("advent.device", id);
    }
    store.set("advent.visitSent", today);
    postSheet({ type: "visit", device: id }).catch(() => store.remove("advent.visitSent"));
  }

  /* Аяз Атаға хат */
  function initReply() {
    if (!SHEET_URL) return;
    const modal = $("replyModal");
    const text = $("replyText");
    const count = $("replyCount");
    const status = $("replyStatus");
    const send = $("replySend");
    const MAX_PER_DAY = 3;

    function setStatus(msg, kind) {
      status.textContent = msg;
      status.className = "reply-status" + (kind ? " is-" + kind : "");
    }

    $("letterReplyBtn").hidden = false;
    $("letterReplyBtn").addEventListener("click", () => {
      $("replyName").textContent = currentName();
      setStatus("", "");
      if (typeof modal.showModal === "function") modal.showModal();
      else modal.setAttribute("open", "");
      setTimeout(() => text.focus(), 60);
    });
    text.addEventListener("input", () => (count.textContent = text.value.length + " / 600"));
    $("replyClose").addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.close();
    });

    $("replyForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const msg = text.value.trim();
      if (msg.length < 3) {
        setStatus("Алдымен хатыңды жазшы 🙂", "error");
        text.focus();
        return;
      }
      const today = isoDay(new Date());
      const sent = store.get("advent.lettersSent", {}) || {};
      const sentToday = sent.day === today ? +sent.n || 0 : 0;
      if (sentToday >= MAX_PER_DAY) {
        setStatus("Бүгін Аяз Атаға " + MAX_PER_DAY + " хат жібердің. Ертең тағы жаза аласың! ❄️", "error");
        return;
      }

      send.disabled = true;
      setStatus("Хат жолға шықты… 🦌", "");
      postSheet({ type: "letter", name: currentName(), text: msg })
        .then(() => {
          store.set("advent.lettersSent", { day: today, n: sentToday + 1 });
          text.value = "";
          count.textContent = "0 / 600";
          setStatus("Хатың Аяз Атаға жетті! Ол міндетті түрде оқиды 🎅✨", "ok");
          setTimeout(() => modal.open && modal.close(), 2800);
        })
        .catch(() => setStatus("Хат жетпей қалды 😔 Интернетті тексеріп, қайта жіберіп көр.", "error"))
        .finally(() => (send.disabled = false));
    });
  }

  /* ==========================================================================
     Үй мен терезелер
     ========================================================================== */
  const LOCK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="#ffd98a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  function seenKey() {
    return "advent.seen." + seasonYear(now());
  }

  function getSeen() {
    const v = store.get(seenKey(), []);
    return Array.isArray(v) ? v : [];
  }

  function markSeen(day) {
    const seen = getSeen();
    if (!seen.includes(day)) {
      seen.push(day);
      store.set(seenKey(), seen);
    }
    document.querySelectorAll('[data-day="' + day + '"]').forEach((el) => el.classList.add("is-seen"));
    updateProgress(true);
  }

  function dayStateClasses(el, day, d, seen) {
    const today = todayInDecember(d);
    const open = isUnlocked(day, d);
    el.classList.add(open ? "is-open" : "is-locked");
    if (today === day) el.classList.add("is-today");
    if (open && seen.includes(day)) el.classList.add("is-seen");
    el.setAttribute(
      "aria-label",
      day + " " + MONTHS[11] + (today === day ? ", бүгін" : "") + (open ? " — ашық" : " — " + day + " желтоқсанда ашылады")
    );
    return { open, isToday: today === day };
  }

  function addCommonParts(el, day, isToday) {
    el.insertAdjacentHTML(
      "beforeend",
      '<span class="win-lock" aria-hidden="true">' + LOCK_SVG + "</span>" +
      '<span class="win-check" aria-hidden="true">✓</span>' +
      (isToday ? '<span class="win-tag" aria-hidden="true">бүгін</span>' : "")
    );
  }

  function renderHouse() {
    const d = now();
    const seen = getSeen();
    const grid = $("windows");
    const frag = document.createDocumentFragment();

    for (let day = 1; day <= TOTAL_DAYS - 1; day++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "win";
      btn.dataset.day = day;
      btn.innerHTML =
        '<span class="win-frame"><span class="win-glass">' +
        '<span class="curtain left"></span><span class="curtain right"></span>' +
        "</span></span>" +
        '<span class="win-sill"></span>' +
        '<span class="win-plate">' + pad(day) + "</span>";
      const { isToday } = dayStateClasses(btn, day, d, seen);
      addCommonParts(btn.querySelector(".win-frame"), day, isToday);
      btn.addEventListener("click", () => onDayClick(day, btn));
      frag.appendChild(btn);

      // Бүгінгі терезенің перделері ашылады
      if (isToday && !seen.includes(day) && !reduceMotion) {
        btn.classList.add("is-opening");
        setTimeout(() => btn.classList.remove("is-opening"), 900);
      }
    }
    grid.appendChild(frag);

    // 31 желтоқсан — үйдің есігі
    const ground = $("groundFloor");
    const wrap = document.createElement("div");
    wrap.className = "door-wrap";
    const door = document.createElement("button");
    door.type = "button";
    door.className = "door";
    door.dataset.day = TOTAL_DAYS;
    door.innerHTML =
      '<span class="door-frame"></span>' +
      '<span class="door-inside"></span>' +
      '<span class="door-leaf"><span class="door-knob"></span></span>' +
      '<span class="wreath" aria-hidden="true"></span>' +
      '<span class="win-plate">' + TOTAL_DAYS + "</span>";
    const doorState = dayStateClasses(door, TOTAL_DAYS, d, seen);
    addCommonParts(door, TOTAL_DAYS, doorState.isToday);
    door.addEventListener("click", () => onDayClick(TOTAL_DAYS, door));
    wrap.appendChild(door);
    wrap.insertAdjacentHTML("beforeend", '<span class="steps" aria-hidden="true"></span>');

    ground.insertAdjacentHTML("beforeend", '<span class="lantern" aria-hidden="true"></span>');
    ground.appendChild(wrap);
    ground.insertAdjacentHTML("beforeend", '<span class="lantern" aria-hidden="true"></span>');

    makeGarland();
  }

  function makeGarland() {
    const g = $("garland");
    const colors = ["#ffc66d", "#ef7b72", "#9ad1ff", "#8fe3a8", "#ffd98a"];
    const n = window.innerWidth < 640 ? 14 : 24;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const y = 22 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * f - 1, 2)));
      const b = document.createElement("span");
      b.className = "bulb";
      b.style.left = f * 100 + "%";
      b.style.top = y - 1 + "px";
      const c = colors[i % colors.length];
      b.style.background = c;
      b.style.boxShadow = "0 0 8px 2px " + c;
      b.style.animationDelay = ((i % 3) * 0.8).toFixed(1) + "s";
      g.appendChild(b);
    }
  }

  function onDayClick(day, el) {
    const d = now();
    if (!isUnlocked(day, d)) {
      el.classList.remove("shake");
      void el.offsetWidth;
      el.classList.add("shake");
      showToast("🔒 Бұл терезе " + day + " желтоқсанда ашылады. Шыдамды бол! ✨");
      return;
    }
    openDay(day);
    markSeen(day);
  }

  /* ==========================================================================
     Материал модалы
     ========================================================================== */
  const TYPES = {
    test: { name: "Тест", action: "Тестті бастау", color: "#e2595a",
      icon: '<path d="M9 11l2 2 4-4"/><rect x="4" y="3" width="16" height="18" rx="2"/>' },
    pdf: { name: "PDF файл", action: "PDF ашу", color: "#d9734a",
      icon: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>' },
    guide: { name: "Гайд", action: "Гайдты оқу", color: "#3f8fd8",
      icon: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>' },
    video: { name: "Бейне", action: "Бейнені көру", color: "#8e5bd6",
      icon: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>' },
    link: { name: "Сілтеме", action: "Ашу", color: "#3fae7c",
      icon: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>' },
  };

  function safeUrl(url) {
    if (typeof url !== "string" || !url.trim()) return null;
    const u = url.trim();
    if (/^(https?:)?\/\//i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return null; // javascript: т.б. рұқсат етілмейді
    return u; // files/day01.pdf сияқты ішкі жол
  }

  function initModal() {
    const modal = $("dayModal");
    $("modalClose").addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.close();
    });
  }

  function openDay(day) {
    const info = (DATA.days && DATA.days[day]) || {};
    const items = Array.isArray(info.items) ? info.items : [];

    $("modalNum").textContent = day;
    $("modalDate").textContent = day + " " + MONTHS[11];
    $("modalTitle").textContent = info.title || day + "-күннің сыйлығы";
    $("modalText").textContent = info.text || "";

    const list = $("modalItems");
    list.innerHTML = "";
    const oldEmpty = list.parentNode.querySelector(".empty");
    if (oldEmpty) oldEmpty.remove();

    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.innerHTML = "<strong>Материал жақында қосылады ⏳</strong>Ұстазың бұл күннің сыйлығын әзірлеп жатыр. Кейінірек қайта кір!";
      list.after(empty);
    }

    items.forEach((it) => {
      const t = TYPES[it.type] || TYPES.link;
      const li = document.createElement("li");
      li.className = "item";

      const icon = document.createElement("span");
      icon.className = "item-icon";
      icon.style.background = t.color;
      icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + t.icon + "</svg>";

      const body = document.createElement("div");
      body.className = "item-body";
      const type = document.createElement("p");
      type.className = "item-type";
      type.textContent = t.name;
      const label = document.createElement("p");
      label.className = "item-label";
      label.textContent = it.label || t.name;
      body.append(type, label);
      if (it.note) {
        const note = document.createElement("p");
        note.className = "item-note";
        note.textContent = it.note;
        body.appendChild(note);
      }

      li.append(icon, body);

      const href = safeUrl(it.url);
      if (href) {
        const a = document.createElement("a");
        a.className = "btn btn-gold";
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = t.action;
        li.appendChild(a);
      }
      list.appendChild(li);
    });

    const modal = $("dayModal");
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  /* ==========================================================================
     Аяз Ата
     ========================================================================== */
  function motivationFor(d) {
    const list = DATA.motivations || [];
    if (!list.length) return "";
    if (d.getMonth() === 11) return list[Math.min(d.getDate(), list.length) - 1];
    if (d.getMonth() === 0) return list[list.length - 1];
    return "Желтоқсан жақындап келеді! Күнтізбенің бірінші терезесі 1 желтоқсанда ашылады.";
  }

  let santaInit = false;

  function showSanta() {
    const santa = $("santa");
    const d = now();
    $("letterMsg").textContent = motivationFor(d);

    const closedToday = store.get("advent.letterClosed", "") === dateKey(d);
    santa.classList.toggle("is-collapsed", closedToday);
    santa.hidden = false;

    if (santaInit) return;
    santaInit = true;

    $("letterClose").addEventListener("click", () => {
      santa.classList.add("is-collapsed");
      store.set("advent.letterClosed", dateKey(now()));
    });

    $("santaBtn").addEventListener("click", () => {
      const collapsed = santa.classList.toggle("is-collapsed");
      if (collapsed) store.set("advent.letterClosed", dateKey(now()));
    });
  }

  /* ==========================================================================
     Бүгінгі тілек
     ========================================================================== */
  function initWish() {
    const gift = $("giftBtn");
    const btn = $("wishBtn");
    const msg = $("wishMsg");
    const wishes = DATA.wishes && DATA.wishes.length ? DATA.wishes : ["Жаңа жылың құтты болсын!"];
    let last = -1;

    function reveal() {
      let i = Math.floor(Math.random() * wishes.length);
      if (wishes.length > 1 && i === last) i = (i + 1) % wishes.length;
      last = i;

      gift.classList.add("is-open");
      msg.classList.remove("pop");
      void msg.offsetWidth;
      msg.textContent = wishes[i];
      msg.classList.add("pop");
      btn.textContent = "Тағы бір тілек";
      burst(gift);
    }

    gift.addEventListener("click", reveal);
    btn.addEventListener("click", reveal);
  }

  function burst(fromEl) {
    if (reduceMotion) return;
    const layer = $("confetti");
    const r = fromEl.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.35;
    const colors = ["#ffd98a", "#f08a80", "#e2595a", "#9ad1ff", "#8fe3a8", "#ffffff"];
    for (let i = 0; i < 34; i++) {
      const p = document.createElement("span");
      p.className = "confetti" + (i % 4 === 0 ? " star-shape" : "");
      p.style.left = cx + "px";
      p.style.top = cy + "px";
      p.style.background = colors[i % colors.length];
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 160;
      p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      p.style.setProperty("--dy", Math.sin(angle) * dist - 60 + "px");
      p.style.setProperty("--rot", Math.random() * 720 - 360 + "deg");
      p.style.animationDelay = Math.random() * 0.08 + "s";
      layer.appendChild(p);
      setTimeout(() => p.remove(), 1400);
    }
  }

  /* ==========================================================================
     Жұлдызша кейіпкер
     ========================================================================== */
  function initMascot() {
    const btn = $("mascotBtn");
    const bubble = $("mascotBubble");
    const wishes = DATA.wishes && DATA.wishes.length ? DATA.wishes : ["Жаңа жылың құтты болсын!"];
    let timer;
    let last = -1;

    btn.addEventListener("click", () => {
      let i = Math.floor(Math.random() * wishes.length);
      if (wishes.length > 1 && i === last) i = (i + 1) % wishes.length;
      last = i;
      bubble.textContent = wishes[i];
      bubble.classList.add("show");
      btn.classList.remove("hop");
      void btn.offsetWidth;
      btn.classList.add("hop");
      clearTimeout(timer);
      timer = setTimeout(() => bubble.classList.remove("show"), 4500);
    });

    // Алғашқы кеңес
    setTimeout(() => {
      if (bubble.classList.contains("show")) return;
      bubble.textContent = "Мені басып көр — тілек айтамын! ✨";
      bubble.classList.add("show");
      timer = setTimeout(() => bubble.classList.remove("show"), 4000);
    }, 2500);
  }

  /* ==========================================================================
     Музыка (YouTube ойнатқышы)
     ========================================================================== */
  const music = (function () {
    const tracks = (Array.isArray(DATA.music) ? DATA.music : []).filter(
      (t) => t && typeof t.id === "string" && /^[A-Za-z0-9_-]{11}$/.test(t.id)
    );
    const root = $("music");
    let player = null;
    let ready = false;
    let apiRequested = false;
    let wantPlay = false;
    let playing = false;
    let errors = 0;
    let idx = store.get("advent.track", 0);
    if (!(idx >= 0 && idx < tracks.length)) idx = 0;

    if (!tracks.length) return { show() {}, hide() {}, start() {} };

    function loadApi() {
      if (apiRequested) return;
      apiRequested = true;
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === "function") prev();
        createPlayer();
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      document.head.appendChild(s);
    }

    function createPlayer() {
      const vars = { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, fs: 0 };
      if (/^https?:/.test(location.protocol)) vars.origin = location.origin;
      player = new YT.Player("ytPlayer", {
        width: "100%",
        height: "100%",
        videoId: tracks[idx].id,
        playerVars: vars,
        events: {
          onReady() {
            ready = true;
            player.setVolume(60);
            if (wantPlay) player.playVideo();
          },
          onStateChange(e) {
            if (e.data === YT.PlayerState.PLAYING) {
              errors = 0;
              setPlaying(true);
            } else if (e.data === YT.PlayerState.PAUSED) {
              setPlaying(false);
            } else if (e.data === YT.PlayerState.ENDED) {
              select(idx + 1);
            }
          },
          onError() {
            // Ән ашылмаса (мысалы, елде шектелген) — келесісіне өтеміз
            errors++;
            if (errors < tracks.length) select(idx + 1);
            else setPlaying(false);
          },
        },
      });
    }

    function setPlaying(v) {
      playing = v;
      root.classList.toggle("is-playing", v);
      $("musicToggle").setAttribute("aria-pressed", String(v));
      $("musicToggle").setAttribute("aria-label", v ? "Музыканы өшіру" : "Музыканы қосу");
      $("musicPlay").setAttribute("aria-label", v ? "Тоқтату" : "Ойнату");
    }

    function renderNow() {
      const t = tracks[idx];
      $("musicNow").innerHTML = "";
      const b = document.createElement("strong");
      b.textContent = t.title;
      const s = document.createElement("span");
      s.textContent = t.artist || "";
      $("musicNow").append(b, s);
      $("musicList").querySelectorAll("li").forEach((li, i) => {
        li.classList.toggle("is-current", i === idx);
      });
    }

    function play() {
      wantPlay = true;
      store.set("advent.music", "on");
      loadApi();
      if (ready) player.playVideo();
    }

    function pause() {
      wantPlay = false;
      store.set("advent.music", "off");
      if (ready) player.pauseVideo();
      setPlaying(false);
    }

    function select(i) {
      idx = (i + tracks.length) % tracks.length;
      store.set("advent.track", idx);
      renderNow();
      wantPlay = true;
      store.set("advent.music", "on");
      loadApi();
      if (ready) player.loadVideoById(tracks[idx].id);
    }

    function setPanel(open) {
      root.classList.toggle("is-open", open);
      $("musicPanel").setAttribute("aria-hidden", String(!open));
      $("musicListBtn").setAttribute("aria-expanded", String(open));
    }

    // Тізім
    const list = $("musicList");
    tracks.forEach((t, i) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      const title = document.createElement("strong");
      title.textContent = t.title;
      const artist = document.createElement("span");
      artist.textContent = t.artist || "";
      b.append(title, artist);
      b.addEventListener("click", () => select(i));
      li.appendChild(b);
      list.appendChild(li);
    });
    renderNow();

    $("musicToggle").addEventListener("click", () => (playing ? pause() : play()));
    $("musicPlay").addEventListener("click", () => (playing ? pause() : play()));
    $("musicPrev").addEventListener("click", () => select(idx - 1));
    $("musicNext").addEventListener("click", () => select(idx + 1));
    $("musicListBtn").addEventListener("click", () => {
      loadApi();
      setPanel(!root.classList.contains("is-open"));
    });
    $("musicClose").addEventListener("click", () => setPanel(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && root.classList.contains("is-open")) setPanel(false);
    });

    // Сайтқа қайта кірген оқушы: браузер дыбысты тек бірінші басудан кейін рұқсат етеді
    function armFirstGesture() {
      if (store.get("advent.music", "on") === "off") return;
      const go = (e) => {
        document.removeEventListener("pointerdown", go, true);
        document.removeEventListener("keydown", go, true);
        if (root.hidden || root.contains(e.target) || wantPlay) return;
        play();
      };
      document.addEventListener("pointerdown", go, true);
      document.addEventListener("keydown", go, true);
    }

    let armed = false;
    return {
      show() {
        root.hidden = false;
        loadApi();
        if (!armed) {
          armed = true;
          armFirstGesture();
        }
      },
      hide() {
        root.hidden = true;
        setPanel(false);
        if (ready) player.pauseVideo();
        wantPlay = false;
        setPlaying(false);
      },
      start() {
        if (store.get("advent.music", "on") !== "off") play();
      },
    };
  })();

  /* ==========================================================================
     Прогресс және сертификат
     ========================================================================== */
  let certPending = false; // 31-терезе жаңа ғана ашылды — модал жабылғанда құттықтаймыз

  function seenTotal() {
    return new Set(getSeen().filter((d) => Number.isInteger(d) && d >= 1 && d <= TOTAL_DAYS)).size;
  }

  function updateProgress(fromClick) {
    const n = seenTotal();
    const done = n >= TOTAL_DAYS;
    const wasDone = !$("certBtn").hidden;
    $("progressNum").textContent = n + " / " + TOTAL_DAYS;
    $("progressFill").style.width = (n / TOTAL_DAYS) * 100 + "%";
    $("progressBar").setAttribute("aria-valuenow", n);
    $("progress").classList.toggle("is-done", done);
    $("certBtn").hidden = !done;
    $("progressHint").textContent = done
      ? "Барлық 31 терезе ашылды! Сертификатың дайын 🎉"
      : n === 0
        ? "31 терезенің бәрін ашсаң — атыңа сертификат аласың! 🎓"
        : "Сертификатқа дейін тағы " + (TOTAL_DAYS - n) + " терезе қалды 🎓";
    if (done && fromClick && !wasDone) certPending = true;
  }

  function initCertificate() {
    const modal = $("certModal");
    const input = $("certName");
    let url = "";
    let blob = null;
    let timer;

    function certName() {
      const v = input.value.trim().replace(/\s+/g, " ");
      return v || currentName();
    }

    function refresh() {
      drawCertificate(certName()).then((canvas) =>
        canvas.toBlob((b) => {
          if (!b) return;
          blob = b;
          if (url) URL.revokeObjectURL(url);
          url = URL.createObjectURL(b);
          $("certPreview").src = url;
        }, "image/png")
      );
    }

    $("certBtn").addEventListener("click", () => {
      input.value = store.get("advent.certName", "") || currentName();
      refresh();
      if (typeof modal.showModal === "function") modal.showModal();
      else modal.setAttribute("open", "");
    });
    $("certClose").addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.close();
    });
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        store.set("advent.certName", input.value.trim());
        refresh();
      }, 350);
    });

    const fileName = () => "Adebtil-sertifikat-" + certName().replace(/[^\p{L}\p{N}]+/gu, "-") + ".png";

    $("certDownload").addEventListener("click", () => {
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    if (navigator.share && navigator.canShare) {
      $("certShare").hidden = false;
      $("certShare").addEventListener("click", () => {
        if (!blob) return;
        const file = new File([blob], fileName(), { type: "image/png" });
        if (!navigator.canShare({ files: [file] })) return showToast("Бұл құрылғыда бөлісу мүмкін емес — жүктеп ал 🙂");
        navigator.share({ files: [file], title: "Әдебтіл адвент-марафоны" }).catch(() => {});
      });
    }

    // 31-терезе ашылып, модал жабылған соң — құттықтау
    $("dayModal").addEventListener("close", () => {
      if (!certPending) return;
      certPending = false;
      const btn = $("certBtn");
      btn.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
      setTimeout(() => {
        burst(btn);
        showToast("🎓 Барлық 31 терезе ашылды! Сертификатыңды ал!");
      }, 600);
    });
  }

  let certAssets = null;
  function loadCertAssets() {
    if (certAssets) return certAssets;
    const img = (src) =>
      new Promise((res) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = src;
      });
    const fonts = document.fonts
      ? Promise.all([
          document.fonts.load('600 96px "Cormorant Garamond"', "СЕРТИФИКАТ"),
          document.fonts.load('500 40px "Cormorant Garamond"', "Әдебтіл"),
          document.fonts.load('100px "Bad Script"', "Әәғқңөұүһі"),
          document.fonts.load('800 26px "Nunito"', "ӘДЕБТІЛ"),
        ]).catch(() => {})
      : Promise.resolve();
    certAssets = Promise.all([img("img/star.png"), img("img/logo.png"), fonts]);
    return certAssets;
  }

  function drawCertificate(name) {
    return loadCertAssets().then(([star, logo]) => {
      const W = 1600, H = 1130;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d");
      const CX = 680; // мәтін ортасы (оң жақта — жұлдызша)
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

      let g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#2d2560");
      g.addColorStop(0.5, "#16204c");
      g.addColorStop(1, "#0b1230");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) {
        x.globalAlpha = 0.2 + rnd() * 0.6;
        x.fillStyle = "#fff";
        x.beginPath();
        x.arc(rnd() * W, rnd() * H, rnd() < 0.1 ? 1.8 : 1, 0, 7);
        x.fill();
      }
      x.globalAlpha = 1;
      g = x.createRadialGradient(1330, 640, 20, 1330, 640, 420);
      g.addColorStop(0, "rgba(255,198,109,0.28)");
      g.addColorStop(1, "rgba(255,198,109,0)");
      x.fillStyle = g;
      x.fillRect(800, 150, 800, 980);

      // Алтын жиек
      const gold = x.createLinearGradient(0, 0, W, H);
      gold.addColorStop(0, "#ffe3a3");
      gold.addColorStop(0.5, "#f2b14c");
      gold.addColorStop(1, "#ffd98a");
      x.strokeStyle = gold;
      x.lineWidth = 5;
      x.beginPath();
      x.roundRect(36, 36, W - 72, H - 72, 28);
      x.stroke();
      x.lineWidth = 1.5;
      x.beginPath();
      x.roundRect(54, 54, W - 108, H - 108, 20);
      x.stroke();
      x.fillStyle = gold;
      x.font = '40px "Cormorant Garamond", serif';
      x.textAlign = "center";
      [[84, 100], [W - 84, 100], [84, H - 68], [W - 84, H - 68]].forEach(([px, py]) => x.fillText("❄", px, py));

      // Логотип
      if (logo) {
        const lh = 46, lw = (lh * logo.width) / logo.height;
        x.drawImage(logo, CX - lw / 2, 96, lw, lh);
      }

      // Тақырып
      x.fillStyle = gold;
      x.font = '600 104px "Cormorant Garamond", serif';
      x.letterSpacing = "16px";
      x.shadowColor = "rgba(242,177,76,0.45)";
      x.shadowBlur = 30;
      x.fillText("СЕРТИФИКАТ", CX + 8, 262);
      x.shadowBlur = 0;
      x.letterSpacing = "6px";
      x.fillStyle = "#e3c48a";
      x.font = '800 24px "Nunito", sans-serif';
      x.fillText("ӘДЕБТІЛ АДВЕНТ-МАРАФОНЫ · " + seasonYear(now()), CX + 3, 316);
      x.letterSpacing = "0px";

      x.fillStyle = "#b9c0dc";
      x.font = '600 28px "Nunito", sans-serif';
      x.fillText("Осы сертификат беріледі", CX, 410);

      // Аты-жөні
      let size = 112;
      x.font = size + 'px "Bad Script", cursive';
      while (x.measureText(name).width > 980 && size > 54) {
        size -= 4;
        x.font = size + 'px "Bad Script", cursive';
      }
      x.fillStyle = "#fff6dc";
      x.shadowColor = "rgba(255,210,120,0.6)";
      x.shadowBlur = 26;
      x.fillText(name, CX, 540);
      x.shadowBlur = 0;
      g = x.createLinearGradient(CX - 460, 0, CX + 460, 0);
      g.addColorStop(0, "rgba(242,177,76,0)");
      g.addColorStop(0.5, "rgba(242,177,76,1)");
      g.addColorStop(1, "rgba(242,177,76,0)");
      x.fillStyle = g;
      x.fillRect(CX - 460, 574, 920, 2);

      x.fillStyle = "#f3ead3";
      x.font = '500 38px "Cormorant Garamond", serif';
      x.fillText("адвент-күнтізбенің барлық отыз бір терезесін ашып,", CX, 660);
      x.fillText("желтоқсан марафонын табанды түрде аяқтағаны үшін", CX, 712);

      // Күні мен қолы
      const d = now();
      const dateText = d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
      const foot = (cx, label, value, script) => {
        x.fillStyle = "rgba(242,177,76,0.8)";
        x.fillRect(cx - 150, 930, 300, 1.5);
        x.fillStyle = "#b9c0dc";
        x.font = '700 20px "Nunito", sans-serif';
        x.letterSpacing = "3px";
        x.fillText(label, cx, 966);
        x.letterSpacing = "0px";
        x.fillStyle = "#fff6dc";
        x.font = script ? '44px "Bad Script", cursive' : '700 30px "Nunito", sans-serif';
        x.fillText(value, cx, 912);
      };
      foot(CX - 250, "КҮНІ", dateText, false);
      foot(CX + 250, "ӘДЕБТІЛ ҰСТАЗДАРЫ", "Әдебтіл", true);

      // Жұлдызша
      if (star) {
        const sh = 620, sw = (sh * star.width) / star.height;
        x.shadowColor = "rgba(0,0,0,0.45)";
        x.shadowBlur = 28;
        x.shadowOffsetY = 14;
        x.drawImage(star, 1330 - sw / 2, 1010 - sh, sw, sh);
        x.shadowColor = "transparent";
      }
      return c;
    });
  }

  /* ==========================================================================
     Тілектер аспаны
     ========================================================================== */
  let skyReady = false;
  const STREAMS = ["01", "11", "21", "31", "41", "51"];
  const SPARK_COLORS = ["#ffd98a", "#ffc66d", "#9ad1ff", "#f08a80", "#8fe3a8", "#ffffff", "#d8b4ff"];

  function cleanWish(w) {
    if (!w || typeof w !== "object") return null;
    const s = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    const out = { name: s(w.name, 60), stream: s(w.stream, 4), curator: s(w.curator, 60), text: s(w.text, 300) };
    return out.text ? out : null;
  }

  function myWishes() {
    const v = store.get("advent.myWishes", []);
    return Array.isArray(v) ? v.map(cleanWish).filter(Boolean) : [];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderSky() {
    if (!skyReady) return;
    const box = $("skyBox");
    box.querySelectorAll(".spark").forEach((s) => s.remove());

    const approved = wallWishes.map(cleanWish).filter(Boolean);
    const seenKeys = new Set(approved.map((w) => w.name + "|" + w.text));
    const mine = myWishes().filter((w) => !seenKeys.has(w.name + "|" + w.text)).map((w) => Object.assign({ mine: true }, w));
    const list = shuffle(approved).slice(0, 90).concat(mine);
    $("skyEmpty").hidden = list.length > 0;

    // Ұшқындар бір-бірінің үстіне түспейтіндей орналастырамыз
    const placed = [];
    list.forEach((w, i) => {
      let px = 0, py = 0;
      for (let t = 0; t < 25; t++) {
        px = 4 + Math.random() * 92;
        py = 8 + Math.random() * 80;
        if (placed.every(([qx, qy]) => Math.hypot(qx - px, (qy - py) * 0.6) > 7)) break;
      }
      placed.push([px, py]);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "spark" + (w.mine ? " is-mine" : "");
      b.setAttribute("aria-label", w.mine ? "Сенің тілегің (тексерілуде)" : "Тілекті оқу");
      b.style.left = px + "%";
      b.style.top = py + "%";
      b.style.setProperty("--c", w.mine ? "#ffd98a" : SPARK_COLORS[i % SPARK_COLORS.length]);
      b.style.setProperty("--s", (w.mine ? 30 : 16 + Math.random() * 14).toFixed(0) + "px");
      b.style.setProperty("--dur", (5 + Math.random() * 5).toFixed(1) + "s");
      b.style.setProperty("--delay", (-Math.random() * 8).toFixed(1) + "s");
      b.addEventListener("click", () => openWish(w));
      box.appendChild(b);
    });
  }

  function openWish(w) {
    $("wvText").textContent = "«" + w.text + "»";
    $("wvName").textContent = w.name || "Белгісіз дос";
    $("wvStream").textContent = w.stream || "—";
    $("wvCurator").textContent = w.curator || "—";
    $("wvPending").hidden = !w.mine;
    const m = $("wishViewModal");
    if (typeof m.showModal === "function") m.showModal();
    else m.setAttribute("open", "");
  }

  function initWishSky() {
    if (!SHEET_URL) return;
    $("wishSky").hidden = false;
    skyReady = true;
    renderSky();

    const formModal = $("wishFormModal");
    const viewModal = $("wishViewModal");
    const f = { name: $("wfName"), stream: $("wfStream"), curator: $("wfCurator"), text: $("wfText") };
    const status = $("wfStatus");
    const send = $("wfSend");
    const MAX_PER_DAY = 3;

    function setStatus(msg, kind) {
      status.textContent = msg;
      status.className = "reply-status" + (kind ? " is-" + kind : "");
    }

    [formModal, viewModal].forEach((m) =>
      m.addEventListener("click", (e) => {
        if (e.target === m) m.close();
      })
    );
    $("wishFormClose").addEventListener("click", () => formModal.close());
    $("wishViewClose").addEventListener("click", () => viewModal.close());

    $("wishWallBtn").addEventListener("click", () => {
      const p = store.get("advent.wishProfile", {}) || {};
      f.name.value = f.name.value || p.name || "";
      f.stream.value = STREAMS.includes(p.stream) ? p.stream : f.stream.value;
      f.curator.value = f.curator.value || p.curator || "";
      setStatus("", "");
      Object.values(f).forEach((el) => el.classList.remove("is-invalid"));
      if (typeof formModal.showModal === "function") formModal.showModal();
      else formModal.setAttribute("open", "");
      setTimeout(() => (f.name.value ? f.text : f.name).focus(), 60);
    });

    f.text.addEventListener("input", () => ($("wfCount").textContent = f.text.value.length + " / 300"));
    Object.values(f).forEach((el) => el.addEventListener("input", () => el.classList.remove("is-invalid")));

    $("wishForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = {
        name: f.name.value.trim().replace(/\s+/g, " "),
        stream: f.stream.value,
        curator: f.curator.value.trim().replace(/\s+/g, " "),
        text: f.text.value.trim(),
      };
      const bad = [];
      if (v.name.length < 2) bad.push(f.name);
      if (!STREAMS.includes(v.stream)) bad.push(f.stream);
      if (v.curator.length < 2) bad.push(f.curator);
      if (v.text.length < 3) bad.push(f.text);
      if (bad.length) {
        bad.forEach((el) => el.classList.add("is-invalid"));
        bad[0].focus();
        setStatus("Барлық өрісті толтыршы: аты-жөнің, ағымың, кураторың және тілегің.", "error");
        return;
      }

      const today = isoDay(new Date());
      const sent = store.get("advent.wishesSent", {}) || {};
      const sentToday = sent.day === today ? +sent.n || 0 : 0;
      if (sentToday >= MAX_PER_DAY) {
        setStatus("Бүгін " + MAX_PER_DAY + " тілек жібердің. Ертең тағы жаза аласың! ✨", "error");
        return;
      }

      send.disabled = true;
      setStatus("Тілегің аспанға ұшып барады… 🚀", "");
      postSheet(Object.assign({ type: "wish" }, v))
        .then(() => {
          store.set("advent.wishesSent", { day: today, n: sentToday + 1 });
          store.set("advent.wishProfile", { name: v.name, stream: v.stream, curator: v.curator });
          store.set("advent.myWishes", myWishes().concat([v]).slice(-5));
          f.text.value = "";
          $("wfCount").textContent = "0 / 300";
          renderSky();
          setStatus("Тілегің жіберілді! Ұстаз тексерген соң аспанда барлығына көрінеді ✨", "ok");
          setTimeout(() => formModal.open && formModal.close(), 2800);
        })
        .catch(() => setStatus("Жіберілмей қалды 😔 Интернетті тексеріп, қайта көр.", "error"))
        .finally(() => (send.disabled = false));
    });
  }

  /* ==========================================================================
     Хабарлама
     ========================================================================== */
  let toastTimer;
  function showToast(text) {
    const t = $("toast");
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
  }

  /* ==========================================================================
     Бастау
     ========================================================================== */
  initTheme();
  loadSheet();
  makeStars();
  startSnow();
  initLogin();

  const saved = store.get("advent.name", "");
  if (saved && typeof saved === "string") enterApp(saved);
  else showLogin();
})();
