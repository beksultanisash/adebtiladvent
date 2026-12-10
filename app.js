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
     Тексеру үшін: index.html?date=2026-12-15 — сайт сол күнді «бүгін» деп санайды. */
  let timeOffset = 0;
  (function initTestDate() {
    const param = new URLSearchParams(location.search).get("date");
    const m = param && /^(\d{4})-(\d{2})-(\d{2})$/.exec(param);
    if (!m) return;
    const real = new Date();
    const fake = new Date(+m[1], +m[2] - 1, +m[3], real.getHours(), real.getMinutes(), real.getSeconds());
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
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255," + f.a + ")";
        ctx.fill();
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
    }
    showSanta();
  }

  /* ==========================================================================
     Жоғарғы панель
     ========================================================================== */
  function renderHeader() {
    const d = now();
    $("todayLabel").textContent = d.getDate() + " " + MONTHS[d.getMonth()] + ", " + WEEKDAYS[d.getDay()];
    $("seasonKicker").textContent = "Адвент-күнтізбе · " + seasonYear(d);
  }

  /* ==========================================================================
     Таймер
     ========================================================================== */
  function startCountdown() {
    const els = { d: $("tDays"), h: $("tHours"), m: $("tMins"), s: $("tSecs") };

    function update() {
      const d = now();
      if (d.getMonth() === 0) {
        $("timer").hidden = true;
        $("countdownLabel").textContent = "Сағат 00:00 соқты!";
        $("celebrate").hidden = false;
        return;
      }
      const target = new Date(d.getFullYear() + 1, 0, 1, 0, 0, 0);
      let diff = Math.max(0, Math.floor((target - d) / 1000));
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
    setInterval(update, 1000);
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
  makeStars();
  startSnow();
  initLogin();

  const saved = store.get("advent.name", "");
  if (saved && typeof saved === "string") enterApp(saved);
  else showLogin();
})();
