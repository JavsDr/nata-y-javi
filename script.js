/* =========================================================
   CONFIGURACIÓN — edita aquí lo que falta 👇
   ========================================================= */
const CONFIG = {
  // Fecha y hora (hora de Chile en diciembre = UTC-3)
  inicio: "2026-12-05T18:00:00-03:00",
  fin: "2026-12-06T03:00:00-03:00",

  // Lugar (si lo dejas vacío, se muestra "por confirmar")
  lugar: "El Tranque 174",
  direccion: "Chicureo, Colina",

  // WhatsApp que recibe las confirmaciones (formato internacional, sin + ni espacios)
  whatsapp: "56956220216",

  // URL de la "Aplicación web" de Google Apps Script (ver apps-script.gs). Vacío = no guarda.
  sheetUrl: "https://script.google.com/macros/s/AKfycbxR1iTua8_md_1aJ_p7srTV4ks0eVCy3hmh6ipl9q7EkeqisvcCmL9k3ZhiPQnFJvk-Ww/exec",
  // La galería usa la misma aplicación; las fotos se guardan en Drive, nunca en localStorage.
  photoApi: "https://script.google.com/macros/s/AKfycbxR1iTua8_md_1aJ_p7srTV4ks0eVCy3hmh6ipl9q7EkeqisvcCmL9k3ZhiPQnFJvk-Ww/exec",
  // Barrera de acceso para el API de fotos. No pide clave al invitado y no vuelve públicos los archivos de Drive.

  // Datos de transferencia: van cifrados (private/bank.json → img/bank.bin, ver encrypt.py)

  // Regalos (precios en CLP)
  regalos: [
    { ico: "🛠️", t: "Un taller para Nata", d: "Su propio espacio para crear lo que se le ocurra.", p: 300000 },
    { ico: "🏄", t: "Una tabla de surf", d: "Olas, allá vamos.", p: 350000 },
    { ico: "⛷️", t: "Una semana esquiando en familia", d: "Las niñas en la escuelita, nosotros en la pista.", p: 900000 },
    { ico: "🧘", t: "Pasajes a Mind & Life", d: "Para seguir explorando la mente (y el mundo).", p: 1200000 },
    { ico: "👨‍🌾", t: "Jardinero por un año", d: "El limonero del pisco sour lo agradece.", p: 2400000 },
    { ico: "😅", t: "…o jardinero por un mes", d: "Igual sirve. Igual lo agradecemos.", p: 200000 },
    { ico: "🏊", t: "Piscina limpia todo el verano", d: "Cero hojas, cero bichos, puro chapuzón.", p: 400000 },
    { ico: "🌸", t: "Plantas nuevas para el jardín", d: "Más flores lilas, como las del parte.", p: 80000 },
    { ico: "🏔️", t: "Un metro del Everest", d: "Faltan 8.849. Si juntamos todos, llegamos a la cumbre.", p: 10000 },
    { ico: "🍦", t: "Helados para las niñas", d: "Soborno oficial para que entren bien con los anillos.", p: 10000 },
    { ico: "💌", t: "Aporte libre", d: "Tú eliges el monto.", p: 0, libre: true },
  ],
};

/* Fotos: archivo + texto de la polaroid */
const HERO = "f09.jpg";
const FOTOS = [
  ["f22.jpg", "Huellas al atardecer"],
  ["f21.jpg", "Cordillera de la mano"],
  ["f19.jpg", "Castillo de noche"],
  ["f18.jpg", "Abrazos entre árboles gigantes"],
  ["f13.jpg", "Cumbre conquistada"],
  ["f20.jpg", "Nata, Javi y las niñas en la tinaja"],
  ["f11.jpg", "Ese árbol era GIGANTE"],
  ["f12.jpg", "Agua, cerros y nosotros"],
  ["f16.jpg", "💍 ¡Sí!"],
  ["f02.jpg", "Recorriendo el mundo"],
  ["f15.jpg", "El equipo completo 😛"],
  ["f07.jpg", "Familia en flor"],
  ["f01.jpg", "Pide un deseo"],
  ["f06.jpg", "Modo elegante"],
  ["f17.jpg", "Domingo perfecto"],
  ["f10.jpg", "Bosque y neblina"],
];
const MEMORICE = ["f02.jpg", "f21.jpg", "f22.jpg", "f08.jpg", "f19.jpg", "f12.jpg", "f14.jpg", "f17.jpg"];

/* ========================================================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const clp = n => "$" + Math.round(n).toLocaleString("es-CL");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2800);
}

function party(opts = {}) {
  if (!window.confetti || reduced) return;
  const colors = ["#b98bd0", "#d8b8e8", "#efe2f5", "#8fa07a", "#b8327e", "#ffffff"];
  confetti({ particleCount: 120, spread: 80, origin: { y: .7 }, colors, ...opts });
}

/* ---------- guardar en Google Sheet ---------- */
function guardar(data) {
  if (!CONFIG.sheetUrl) return;
  fetch(CONFIG.sheetUrl, {
    method: "POST", mode: "no-cors", keepalive: true,
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(data),
  }).catch(() => {});
}

/* ---------- pétalos ---------- */
function fallingPetals(container, n = 18) {
  if (reduced) return () => {};
  let alive = true;
  const spawn = () => {
    if (!alive) return;
    const p = document.createElement("span");
    p.className = "petal";
    const x = Math.random() * innerWidth, dur = 6 + Math.random() * 6, drift = (Math.random() - .5) * 240, s = .6 + Math.random() * .8;
    p.style.left = x + "px";
    p.style.transform = `scale(${s})`;
    container.appendChild(p);
    p.animate([
      { transform: `translate(0,0) rotate(0) scale(${s})` },
      { transform: `translate(${drift}px, ${innerHeight + 60}px) rotate(${Math.random() * 720 - 360}deg) scale(${s})` },
    ], { duration: dur * 1000, easing: "linear" }).onfinish = () => p.remove();
    setTimeout(spawn, 6000 / n + Math.random() * 300);
  };
  spawn();
  return () => { alive = false; };
}

function burst(x, y, n = 10) {
  if (reduced) return;
  for (let i = 0; i < n; i++) {
    const b = document.createElement("span");
    b.className = "burst";
    b.style.left = x + "px"; b.style.top = y + "px";
    document.body.appendChild(b);
    const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
    b.animate([
      { transform: "translate(-50%,-50%) scale(1) rotate(0)", opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 30}px) scale(.4) rotate(${Math.random() * 360}deg)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 400, easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = () => b.remove();
  }
}

/* ---------- clave: las fotos están cifradas (AES-CBC + PBKDF2) ---------- */
const URLS = {};
let BANCO = [];
const photo = src => URLS[src.replace(/\.\w+$/, "")] || "";
const normPw = p => p.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "");
const hex = h => new Uint8Array(h.match(/../g).map(b => parseInt(b, 16)));

async function deriveKey(pw) {
  const sec = await (await fetch("secure.json")).json();
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(normPw(pw)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: hex(sec.salt), iterations: sec.iter, hash: "SHA-256" },
    base, { name: "AES-CBC", length: 256 }, false, ["decrypt"]);
}
async function decryptFile(key, path) {
  const buf = await (await fetch(path)).arrayBuffer();
  return crypto.subtle.decrypt({ name: "AES-CBC", iv: buf.slice(0, 16) }, key, buf.slice(16));
}
async function unlock(pw) {
  const key = await deriveKey(pw);
  let ok = false;
  try { ok = new TextDecoder().decode(await decryptFile(key, "img/check.bin")) === "nata&javi"; } catch {}
  if (!ok) return false;
  const names = [...new Set([HERO, ...FOTOS.map(f => f[0]), ...MEMORICE])].map(f => f.replace(/\.\w+$/, ""));
  await Promise.all(names.map(async n => {
    URLS[n] = URL.createObjectURL(new Blob([await decryptFile(key, `img/${n}.bin`)], { type: "image/jpeg" }));
  }));
  try { BANCO = JSON.parse(new TextDecoder().decode(await decryptFile(key, "img/bank.bin"))); } catch {}
  return true;
}

/* ---------- intro: el sobre ---------- */
function setupIntro() {
  $("#albumEntry").addEventListener("click", () => {
    if (albumPass) { location.hash = "fotos"; location.reload(); }
    else $("#albumHelp").hidden = false;
  });
  const intro = $("#intro"), form = $("#unlock"), input = $("#pw"), msg = $("#unlockMsg"), hint = $("#introHint");
  let stop = fallingPetals($(".intro-petals"), 14);
  let unlocked = false, contentReady = false;

  const open = () => {
    if (!unlocked) { form.classList.remove("bad"); void form.offsetWidth; form.classList.add("bad"); input.focus(); return; }
    if (intro.classList.contains("opened")) return;
    intro.classList.add("opened");
    setTimeout(() => party({ particleCount: 160, spread: 100, origin: { y: .55 } }), 900);
    setTimeout(() => {
      intro.classList.add("gone");
      document.body.classList.remove("is-locked");
      document.body.classList.add("ready");
      stop();
      setupPolaroids.layout && setupPolaroids.layout(false);
    }, 2600);
  };

  const onUnlocked = pw => {
    unlocked = true;
    form.hidden = true; hint.hidden = false;
    if (!contentReady) {
      contentReady = true;
      const hero = $("#heroImg");
      hero.onload = () => hero.classList.add("loaded");
      hero.src = photo(HERO);
      setupPolaroids(); setupMemory(); renderBank();
      if (albumPass) setupPhotoBooth();
      else $("#fotos").textContent = "Abre el enlace privado del álbum que comparten los novios.";
    }
  };

  const tryPw = async (pw, auto) => {
    form.classList.add("busy"); msg.textContent = auto ? "" : "Abriendo…";
    let ok = false;
    try { ok = await unlock(pw); } catch (e) { console.error(e); }
    form.classList.remove("busy");
    if (ok) { msg.textContent = ""; onUnlocked(pw); if (!auto) setTimeout(open, 250); }
    else if (!auto) {
      msg.textContent = "Mmm, esa no es. Revisa el mensaje donde te llegó la invitación 💌";
      form.classList.remove("bad"); void form.offsetWidth; form.classList.add("bad");
    }
  };

  form.addEventListener("submit", e => { e.preventDefault(); if (input.value.trim()) tryPw(input.value, false); });
  $("#seal").addEventListener("click", e => { e.stopPropagation(); open(); });
  $("#envelope").addEventListener("click", open);
  $("#replay").addEventListener("click", () => {
    scrollTo({ top: 0 });
    intro.classList.remove("opened", "gone");
    document.body.classList.add("is-locked");
    document.body.classList.remove("ready");
    stop = fallingPetals($(".intro-petals"), 14);
  });

  // siempre se pide la clave: no se acepta por URL ni se recuerda entre visitas
  store.del && store.del("nj-pw");
}

/* ---------- cuenta regresiva ---------- */
function setupCountdown() {
  const target = new Date(CONFIG.inicio).getTime();
  const els = { d: $("#cd-d"), h: $("#cd-h"), m: $("#cd-m"), s: $("#cd-s") };
  const set = (el, v) => { if (el.textContent !== v) { el.textContent = v; el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick"); } };
  const tick = () => {
    let diff = Math.max(0, target - Date.now());
    if (diff === 0) {
      $("#countdown").hidden = true;
      $("#countdownNote").textContent = "¡Hoy es el día! 🎉";
      return;
    }
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    set(els.d, String(d)); set(els.h, String(h).padStart(2, "0"));
    set(els.m, String(m).padStart(2, "0")); set(els.s, String(s).padStart(2, "0"));
    setTimeout(tick, 1000);
  };
  tick();
}

/* ---------- easter egg en el "&" ---------- */
function setupAmp() {
  if (!$("#amp")) return;
  let clicks = 0;
  const msgs = ["💜", "¿Otra vez?", "Sigue…", "¡Casi!", "🎉 ¡Encontraste la sorpresa! Primer baile asegurado con los novios."];
  $("#amp").addEventListener("click", e => {
    burst(e.clientX, e.clientY, 14);
    toast(msgs[Math.min(clicks, msgs.length - 1)]);
    clicks++;
    if (clicks === 5) {
      const heart = window.confetti && confetti.shapeFromText ? confetti.shapeFromText({ text: "💜", scalar: 2 }) : null;
      party(heart ? { shapes: [heart], scalar: 2, particleCount: 60 } : {});
    }
  });
}

/* ---------- nav ---------- */
function setupNav() {
  const nav = $("#nav");
  const links = $$("a", nav);
  const onScroll = () => nav.classList.toggle("show", scrollY > innerHeight * .6);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => io.observe(s));
}

/* ---------- polaroids arrastrables ---------- */
function setupPolaroids() {
  const table = $("#polaroids");
  let z = 10;
  const cards = FOTOS.map(([src, cap]) => {
    const f = document.createElement("figure");
    f.className = "polaroid";
    f.innerHTML = `<img src="${photo(src)}" alt="${cap}">`;
    f.style.margin = "0";
    table.appendChild(f);
    return f;
  });

  const layout = (random) => {
    const W = table.clientWidth, H = table.clientHeight;
    const cw = cards[0].offsetWidth, ch = cards[0].offsetHeight;
    const cols = Math.max(2, Math.round(W / (cw * .85)));
    const rows = Math.ceil(cards.length / cols);
    cards.forEach((c, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const inRow = Math.min(cols, cards.length - row * cols);
      const step = cols > 1 ? (W - cw) / (cols - 1) : 0;
      const cx = (cols - inRow) * step / 2 + step * col;
      const cy = rows > 1 ? (H - ch) * row / (rows - 1) : 0;
      const jx = random ? (Math.random() - .5) * cw * .5 : (i % 3 - 1) * 10;
      const jy = random ? (Math.random() - .5) * ch * .3 : ((i * 7) % 5 - 2) * 8;
      const x = Math.min(Math.max(0, cx + jx), W - cw), y = Math.min(Math.max(0, cy + jy), H - ch);
      const r = random ? (Math.random() - .5) * 24 : ((i * 37) % 17) - 8;
      c.style.left = x + "px"; c.style.top = y + "px";
      c.style.transform = `rotate(${r}deg)`;
      c.dataset.r = r;
    });
  };
  setupPolaroids.layout = layout;
  requestAnimationFrame(() => layout(false));
  addEventListener("resize", () => layout(false));
  $("#shuffle").addEventListener("click", e => { layout(true); burst(e.clientX, e.clientY); });

  cards.forEach(c => {
    let sx, sy, ox, oy, moved = false, active = false;
    c.addEventListener("pointerdown", e => {
      active = true; moved = false;
      sx = e.clientX; sy = e.clientY; ox = c.offsetLeft; oy = c.offsetTop;
      c.setPointerCapture(e.pointerId);
      c.style.zIndex = ++z;
      c.classList.add("dragging");
      c.style.transform = `rotate(${c.dataset.r}deg) scale(1.06)`;
    });
    c.addEventListener("pointermove", e => {
      if (!active) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
      const W = table.clientWidth - c.offsetWidth, H = table.clientHeight - c.offsetHeight;
      c.style.left = Math.min(Math.max(-20, ox + dx), W + 20) + "px";
      c.style.top = Math.min(Math.max(-20, oy + dy), H + 20) + "px";
    });
    const end = () => {
      if (!active) return;
      active = false;
      c.classList.remove("dragging");
      c.style.transform = `rotate(${c.dataset.r}deg)`;
      if (!moved) openLightbox(c.querySelector("img").src);
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", () => { active = false; c.classList.remove("dragging"); });
  });
}

function openLightbox(src) {
  const lb = $("#lightbox");
  $("img", lb).src = src;
  lb.hidden = false;
}
function setupLightbox() {
  const lb = $("#lightbox");
  lb.addEventListener("click", e => { if (e.target !== $("img", lb)) lb.hidden = true; });
  addEventListener("keydown", e => { if (e.key === "Escape") lb.hidden = true; });
}

/* ---------- coordenadas ---------- */
function setupDetails() {
  if (CONFIG.lugar) $('[data-cfg="lugar"]').textContent = CONFIG.lugar;
  if (CONFIG.direccion) $('[data-cfg="direccion"]').textContent = CONFIG.direccion;

  $$(".card.flip").forEach(c => {
    const flip = () => c.classList.toggle("flipped");
    c.addEventListener("click", flip);
    c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  });

  const fmt = iso => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const where = [CONFIG.lugar, CONFIG.direccion].filter(Boolean).join(", ");
  const title = "Matrimonio Nata & Javi 💍";
  const details = "¡Nos casamos! Pisco sour, ceremonia, cordero al palo y bailoteo. " + location.href.split("#")[0];
  $("#gcal").href = "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(title) +
    "&dates=" + fmt(CONFIG.inicio) + "/" + fmt(CONFIG.fin) +
    "&details=" + encodeURIComponent(details) +
    "&location=" + encodeURIComponent(where);

  const maps = $("#maps");
  if (where) maps.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(where);
  else maps.addEventListener("click", e => { e.preventDefault(); toast("La dirección llega pronto 📍"); });

  $("#ics").addEventListener("click", () => {
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NataJavi//ES", "BEGIN:VEVENT",
      "UID:nata-javi-20261205@matri", "DTSTAMP:" + fmt(new Date().toISOString()),
      "DTSTART:" + fmt(CONFIG.inicio), "DTEND:" + fmt(CONFIG.fin),
      "SUMMARY:" + title, "DESCRIPTION:" + details, "LOCATION:" + where,
      "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:¡Falta una semana para el matri!", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "matri-nata-javi.ics";
    a.click();
    toast("📅 ¡Agendado! Te avisamos una semana antes.");
  });
}

/* ---------- animaciones al hacer scroll ---------- */
function setupReveal() {
  $$(".heading, .cards, .menu, .rsvp, .bank, .memory").forEach(el => el.classList.add("reveal-on-scroll"));
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: .15 });
  $$(".reveal-on-scroll, .timeline li").forEach(el => io.observe(el));

  const tl = $("#timeline");
  const onScroll = () => {
    const r = tl.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / r.height));
    tl.style.setProperty("--progress", p);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- memorice ---------- */
function setupMemory() {
  const board = $("#memory");
  const movesEl = $("#moves"), timeEl = $("#time"), bestEl = $("#best"), win = $("#gameWin");
  let first = null, lock = false, moves = 0, found = 0, t0 = 0, timer = null;
  const best = () => { const b = store.get("nj-best"); bestEl.textContent = b ? b + " mov." : "—"; };
  best();

  const start = () => {
    board.innerHTML = ""; win.hidden = true;
    first = null; lock = false; moves = 0; found = 0; t0 = 0;
    clearInterval(timer); movesEl.textContent = 0; timeEl.textContent = "0:00";
    const deck = [...MEMORICE, ...MEMORICE].sort(() => Math.random() - .5);
    deck.forEach(src => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "mcard"; b.dataset.src = src;
      b.setAttribute("aria-label", "Carta");
      b.innerHTML = `<div class="mi"><div class="mf"><svg viewBox="-115 -115 230 230"><use href="#flower"/></svg></div><div class="mb"><img src="${photo(src)}" alt=""></div></div>`;
      b.addEventListener("click", () => flip(b));
      board.appendChild(b);
    });
  };

  const flip = b => {
    if (lock || b === first || b.classList.contains("done")) return;
    if (!t0) { t0 = Date.now(); timer = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); timeEl.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, 500); }
    b.classList.add("open");
    if (!first) { first = b; return; }
    moves++; movesEl.textContent = moves;
    if (first.dataset.src === b.dataset.src) {
      first.classList.add("done"); b.classList.add("done");
      const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 8);
      first = null; found++;
      if (found === MEMORICE.length) finish();
    } else {
      lock = true;
      const a = first; first = null;
      setTimeout(() => { a.classList.remove("open"); b.classList.remove("open"); lock = false; }, 850);
    }
  };

  const finish = () => {
    clearInterval(timer);
    const prev = +store.get("nj-best") || Infinity;
    if (moves < prev) store.set("nj-best", moves);
    best();
    win.hidden = false;
    win.textContent = moves <= 30
      ? `🎉 ¡${moves} movimientos en ${timeEl.textContent}! Muéstrale esto a los novios y cobra tu pisco sour.`
      : `🎉 ¡Lo lograste en ${moves} movimientos! Bajo 30 te ganas un pisco sour… ¿otra?`;
    party({ particleCount: 200, spread: 120 });
  };

  $("#restart").addEventListener("click", start);
  start();
}

/* ---------- fotos de los invitados ---------- */
const guestFragment = /^#album=([a-f0-9-]{72})$/i.exec(location.hash);
const albumPass = guestFragment ? guestFragment[1] : sessionStorage.getItem("nj-album") || "";
if (guestFragment) {
  sessionStorage.setItem("nj-album", albumPass);
  history.replaceState(null, "", location.pathname + location.search + "#fotos");
}

async function guestPost(data, keepalive = false) {
  if (!CONFIG.photoApi) return Promise.reject(new Error("No hay conexión para las fotos."));
  const reply = await fetch(CONFIG.photoApi, {
    method: "POST", credentials: "omit", keepalive, referrerPolicy: "no-referrer",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({...data, key: albumPass}),
  });
  if (!reply.ok || (await reply.text()).trim() !== "ok") throw new Error("No se confirmó el guardado. Vuelve a intentarlo.");
}

function guestToken() {
  let token = store.get("nj-photo-token");
  if (token) return token;
  const numbers = new Uint32Array(4);
  crypto.getRandomValues(numbers);
  token = Array.from(numbers).map(n => n.toString(36)).join("");
  store.set("nj-photo-token", token);
  return token;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function resizePhoto(file) {
  if (/heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) {
    throw new Error("Esta foto está en HEIC. En iPhone compártela como «Más compatible» o toma una captura y vuelve a subirla.");
  }
  if (!file.type.startsWith("image/")) throw new Error("Elige una foto.");
  const sourceUrl = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = sourceUrl;
    });
    const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
    const scale = Math.min(1, 1280 / longestSide);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .84));
    if (!blob) throw new Error("No se pudo preparar la foto.");
    if (blob.size > 480000) throw new Error("La foto quedó muy pesada. Prueba una captura.");
    const thumbnail = document.createElement("canvas");
    const thumbnailScale = Math.min(1, 240 / longestSide);
    thumbnail.width = Math.max(1, Math.round(image.naturalWidth * thumbnailScale));
    thumbnail.height = Math.max(1, Math.round(image.naturalHeight * thumbnailScale));
    thumbnail.getContext("2d").drawImage(image, 0, 0, thumbnail.width, thumbnail.height);
    const thumbnailBlob = await new Promise(resolve => thumbnail.toBlob(resolve, "image/jpeg", .64));
    if (!thumbnailBlob || thumbnailBlob.size > 33000) throw new Error("No se pudo preparar la miniatura.");
    return { dataUrl: await readAsDataUrl(blob), thumbnail: await readAsDataUrl(thumbnailBlob), mime: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

function guestJsonp(parameters) {
  return new Promise((resolve, reject) => {
    const callback = "njGallery" + Date.now() + Math.floor(Math.random() * 10000);
    const script = document.createElement("script");
    const finish = (value, error) => {
      clearTimeout(timer);
      delete window[callback];
      script.remove();
      error ? reject(error) : resolve(value);
    };
    const timer = setTimeout(() => finish(null, new Error("Tiempo de espera agotado.")), 12000);
    window[callback] = data => data.error ? finish(null, new Error(data.error)) : finish(data);
    script.onerror = () => finish(null, new Error("No se pudo cargar la galería."));
    const query = new URLSearchParams(parameters);
    query.set("callback", callback);
    query.set("key", albumPass);
    query.set("_", Date.now());
    script.src = CONFIG.photoApi + "?" + query.toString();
    document.head.appendChild(script);
  });
}

function fetchGallery() {
  return guestJsonp({ action: "gallery" });
}

function votedPhotos() {
  try { return new Set(JSON.parse(store.get("nj-photo-votes") || "[]")); }
  catch { return new Set(); }
}

function saveVotedPhotos(ids) {
  store.set("nj-photo-votes", JSON.stringify([...ids].slice(-300)));
}

function buildGalleryCard(item, voted, refresh) {
  const card = document.createElement("article");
  card.className = "guest-photo";
  const image = document.createElement("img");
  image.src = item.thumbnail;
  image.alt = "Foto de invitados: " + item.mission;
  image.loading = "lazy";
  image.referrerPolicy = "no-referrer";
  image.addEventListener("click", async () => {
    toast("Abriendo foto…");
    try {
      const full = await guestJsonp({ action: "photo", id: item.id });
      if (!full || !full.dataUrl) throw new Error("No disponible.");
      openLightbox(full.dataUrl);
    } catch {
      toast("No se pudo abrir esta foto.");
    }
  });
  card.appendChild(image);

  const meta = document.createElement("div");
  meta.className = "photo-meta";
  const label = document.createElement("small");
  label.textContent = item.mission;
  const vote = document.createElement("button");
  vote.type = "button";
  vote.className = "vote-btn";
  vote.textContent = item.votes !== undefined ? item.votes + " votos" : voted.has(item.id) ? "✓ Votaste" : "♡ Votar";
  vote.disabled = item.votes !== undefined || voted.has(item.id);
  vote.addEventListener("click", () => {
    vote.disabled = true;
    vote.textContent = "✓ Voto enviado";
    voted.add(item.id);
    saveVotedPhotos(voted);
    guestPost({ tipo: "voto", fotoId: item.id, token: guestToken() })
      .then(() => {
        toast("¡Voto guardado!");
        setTimeout(refresh, 900);
      })
      .catch(() => {
        voted.delete(item.id);
        saveVotedPhotos(voted);
        vote.disabled = false;
        vote.textContent = "♡ " + Number(item.votes || 0);
        toast("No pudimos guardar tu voto. Intenta otra vez.");
      });
  });
  meta.append(label, vote);
  card.appendChild(meta);
  return card;
}

function setupPhotoBooth() {
  if (setupPhotoBooth.started) return;
  setupPhotoBooth.started = true;
  const form = $("#photoUpload");
  const fileInput = $("#photoFile");
  const pick = $(".upload-pick", form);
  const status = $("#photoStatus");
  const gallery = $("#guestGallery");
  const podium = $("#podium");
  const podiumList = $("#podiumList");
  const voted = votedPhotos();

  const refresh = async () => {
    try {
      const data = await fetchGallery();
      const photos = Array.isArray(data.photos) ? data.photos : [];
      gallery.innerHTML = "";
      if (!photos.length) {
        const empty = document.createElement("p");
        empty.className = "gallery-empty";
        empty.textContent = "Todavía no hay fotos. ¡Sé quien inaugura el álbum!";
        gallery.appendChild(empty);
      } else {
        photos.forEach(item => gallery.appendChild(buildGalleryCard(item, voted, refresh)));
      }
      podium.hidden = !data.reveal;
      podiumList.innerHTML = "";
      if (data.reveal) {
        (data.top || []).slice(0, 3).forEach((item, index) => {
          const row = document.createElement("li");
          const place = document.createElement("b");
          place.textContent = ["🥇", "🥈", "🥉"][index];
          const mission = document.createElement("span");
          mission.textContent = item.mission;
          const votes = document.createElement("span");
          votes.textContent = Number(item.votes || 0) + " votos";
          const preview = document.createElement("img");
          preview.src = item.thumbnail;
          preview.alt = "Foto ganadora";
          preview.width = 60;
          row.append(place, preview, mission, votes);
          podiumList.appendChild(row);
        });
      }
    } catch {
      gallery.innerHTML = "";
      const empty = document.createElement("p");
      empty.className = "gallery-empty";
      empty.textContent = "La galería se está preparando. Actualiza en un momento.";
      gallery.appendChild(empty);
    }
  };

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (file) {
      $("strong", pick).textContent = "Foto elegida";
      $("small", pick).textContent = file.name.length > 48 ? "Lista para subir" : file.name;
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const file = fileInput.files && fileInput.files[0];
    if (!file) { toast("Elige una foto primero 📷"); return; }
    const send = $("#photoSend");
    send.disabled = true;
    status.textContent = "Preparando tu foto…";
    try {
      const prepared = await resizePhoto(file);
      status.textContent = "Subiendo a la galería…";
      await guestPost({
        tipo: "foto",
        dataUrl: prepared.dataUrl,
        thumbnail: prepared.thumbnail,
        mime: prepared.mime,
        mission: $("#photoMission").value,
        equipo: $("#photoTeam").value.trim(),
        token: guestToken(),
      });
      form.reset();
      $("strong", pick).textContent = "Elige una foto";
      $("small", pick).textContent = "Desde tu cámara o galería";
      status.textContent = "¡Listo! Aparecerá en la galería enseguida.";
      party({ particleCount: 90, spread: 90, origin: { y: .72 } });
      setTimeout(refresh, 1000);
    } catch (error) {
      status.textContent = error && error.message ? error.message : "No se pudo subir. Intenta otra vez.";
    } finally {
      send.disabled = false;
    }
  });

  $("#galleryRefresh").addEventListener("click", refresh);
  $("#dedicationForm").addEventListener("submit", async event => {
    event.preventDefault();
    const text = $("#dedicationText").value.trim();
    const note = $("#dedicationStatus");
    if (!text) { toast("Escribe tu dedicatoria primero 💌"); return; }
    note.textContent = "Guardando solo para los novios…";
    try {
      await guestPost({ tipo: "dedicatoria", texto: text, token: guestToken() }, true);
      $("#dedicationText").value = "";
      note.textContent = "Guardada. La leerán Nata y Javi 💜";
    } catch {
      note.textContent = "No se pudo guardar. Intenta otra vez.";
    }
  });

  refresh();
  setInterval(refresh, 30000);
}

/* ---------- RSVP ---------- */
function setupRsvp() {
  const form = $("#rsvpForm");
  const sync = () => form.classList.toggle("not-going", form.va.value === "no");
  $$('input[name="va"]', form).forEach(r => r.addEventListener("change", () => { sync(); if (form.va.value === "si") party({ particleCount: 60 }); }));
  sync();

  $$(".stepper button", form).forEach(btn => btn.addEventListener("click", () => {
    const inp = btn.parentElement.querySelector("input");
    inp.value = Math.min(+inp.max, Math.max(+inp.min, (+inp.value || 0) + +btn.dataset.step));
  }));

  form.addEventListener("submit", e => {
    e.preventDefault();
    const nombre = form.nombre.value.trim();
    if (!nombre) { form.nombre.classList.add("invalid"); form.nombre.focus(); setTimeout(() => form.nombre.classList.remove("invalid"), 600); return; }
    const va = form.va.value === "si";
    const lines = va ? [
      `💍 *Confirmación matri Nata & Javi*`,
      `✅ ¡Vamos!`,
      `👤 ${nombre}`,
      `🧑 Adultos: ${form.adultos.value}  ·  🧒 Niños: ${form.ninos.value}`,
      form.comida.value.trim() && `🍽️ Restricción: ${form.comida.value.trim()}`,
      form.cancion.value.trim() && `🎶 Canción: ${form.cancion.value.trim()}`,
      form.mensaje.value.trim() && `💌 ${form.mensaje.value.trim()}`,
    ] : [
      `💍 *Confirmación matri Nata & Javi*`,
      `❌ ${nombre} no podrá ir 😢`,
      form.mensaje.value.trim() && `💌 ${form.mensaje.value.trim()}`,
    ];
    const text = lines.filter(Boolean).join("\n");
    guardar({
      tipo: "rsvp", nombre, va,
      adultos: va ? +form.adultos.value : 0, ninos: va ? +form.ninos.value : 0,
      comida: va ? form.comida.value.trim() : "", cancion: va ? form.cancion.value.trim() : "",
      mensaje: form.mensaje.value.trim(),
    });
    if (va) party({ particleCount: 220, spread: 120 });
    toast(va ? "¡Qué alegría! Abriendo WhatsApp…" : "Te vamos a extrañar 💜");
    setTimeout(() => open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`, "_blank"), 700);
  });
}

/* ---------- regalos ---------- */
function setupGifts() {
  const wrap = $("#gifts");
  const qty = CONFIG.regalos.map(() => 0);
  let libre = 0;

  CONFIG.regalos.forEach((g, i) => {
    const el = document.createElement("article");
    el.className = "gift";
    el.innerHTML = g.libre
      ? `<span class="g-ico">${g.ico}</span><h3>${g.t}</h3><p>${g.d}</p>
         <input class="free" type="text" inputmode="numeric" placeholder="$ monto en CLP" aria-label="Monto libre">`
      : `<span class="g-ico">${g.ico}</span><h3>${g.t}</h3><p>${g.d}</p>
         <div class="g-foot"><span class="price">${clp(g.p)}</span>
         <div class="qty"><button type="button" data-d="-1" aria-label="Quitar">−</button><b>0</b><button type="button" data-d="1" aria-label="Agregar">+</button></div></div>`;
    wrap.appendChild(el);
    if (g.libre) {
      const inp = $("input", el);
      inp.addEventListener("input", () => {
        libre = +inp.value.replace(/\D/g, "") || 0;
        inp.value = libre ? libre.toLocaleString("es-CL") : "";
        el.classList.toggle("sel", libre > 0);
        update();
      });
    } else {
      $$("button", el).forEach(b => b.addEventListener("click", e => {
        qty[i] = Math.max(0, qty[i] + +b.dataset.d);
        $("b", el).textContent = qty[i];
        el.classList.toggle("sel", qty[i] > 0);
        if (+b.dataset.d > 0) burst(e.clientX, e.clientY, 6);
        update();
      }));
    }
  });

  const update = () => {
    const total = CONFIG.regalos.reduce((s, g, i) => s + g.p * qty[i], 0) + libre;
    $("#giftTotal").textContent = clp(total);
    $("#giftSend").disabled = total === 0;
    return total;
  };

  $("#giftSend").addEventListener("click", () => {
    const items = CONFIG.regalos.map((g, i) => qty[i] ? `• ${g.ico} ${g.t} x${qty[i]}` : null).filter(Boolean);
    if (libre) items.push(`• 💌 Aporte libre ${clp(libre)}`);
    const nameEl = $("#giftName"), nombre = nameEl.value.trim();
    if (!nombre) { nameEl.classList.remove("invalid"); void nameEl.offsetWidth; nameEl.classList.add("invalid"); nameEl.focus(); toast("Cuéntanos quién eres 😊"); return; }
    const total = update();
    const text = `🎁 *Regalo para Nata & Javi*\nDe: ${nombre}\n${items.join("\n")}\nTotal: ${clp(total)}\n\n(¡Ya les transfiero!)`;
    guardar({ tipo: "regalo", nombre, regalos: items.join("\n").replace(/• /g, ""), total, mensaje: "" });
    party({ particleCount: 120 });
    open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`, "_blank");
  });

  $("#copyBank").addEventListener("click", async () => {
    const txt = BANCO.map(([k, v]) => `${k}: ${v}`).join("\n");
    try { await navigator.clipboard.writeText(txt); toast("📋 Datos copiados"); }
    catch { toast("No se pudo copiar, cópialos a mano 🙏"); }
  });
}

function renderBank() {
  $("#bankData").innerHTML = BANCO.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
}

/* ---------- pétalos al tocar ---------- */
function setupClickPetals() {
  document.addEventListener("click", e => {
    if (e.target.closest("button, a, input, textarea, label, .polaroid, .mcard, .lightbox")) return;
    burst(e.clientX, e.clientY, 7);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupIntro();
  if (albumPass && location.hash === "#fotos") {
    document.body.classList.add("album-only");
    document.body.classList.remove("is-locked");
    setupPhotoBooth();
    setupLightbox();
    return;
  }
  setupCountdown();
  setupAmp();
  setupNav();
  setupLightbox();
  setupDetails();
  setupReveal();
  setupRsvp();
  setupGifts();
  setupClickPetals();
});
