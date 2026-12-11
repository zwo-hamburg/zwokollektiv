/* ==================================================================
   ZWO App 2.0 – öffentliche Seite
   Hauptseite = neutrales ZWO (schwarz/weiß). Jedes Event hat seinen eigenen Stil.
   ================================================================== */
import * as S from "./store.js?v=202612111259";

const $ = id => document.getElementById(id);
const view = $("view");
const eur = n => n.toLocaleString(LANG === "en" ? "en-IE" : "de-DE", { style: "currency", currency: "EUR" }).replace(",00", "");
const eur2 = n => n.toLocaleString(LANG === "en" ? "en-IE" : "de-DE", { style: "currency", currency: "EUR" });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* ---------- Sprache DE / EN ---------- */
let LANG = (() => { try { return localStorage.getItem("zwo-lang") || "de"; } catch (e) { return "de"; } })();
const T = (de, en) => LANG === "en" ? en : de;
const WD = () => LANG === "en" ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] : ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const L = (o, k) => (LANG === "en" && o[k + "_en"]) || o[k];
function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-de]").forEach(el => el.textContent = LANG === "en" ? el.dataset.en : el.dataset.de);
  const b = $("langBtn"); if (b) { b.innerHTML = LANG === "en" ? `DE/<b>EN</b>` : `<b>DE</b>/EN`; b.setAttribute("aria-label", LANG === "en" ? "Auf Deutsch umschalten" : "Switch to English"); }
}
function setLang(l) { LANG = l; try { localStorage.setItem("zwo-lang", l); } catch (e) {} applyLang(); route(); }
const dmy = iso => { const [y, m, d] = iso.split("-"); return `${d}.${m}.${y}`; };
const wd = iso => WD()[new Date(iso + "T12:00:00").getDay()];
function qrSVG(text) { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600); }

/* ---------- Klick-Sounds + Musik ---------- */
const SFX = (() => {
  let ctx = null;
  const on = () => { try { return localStorage.getItem("zwoSound") !== "off"; } catch (e) { return true; } };
  const ac = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx.state === "suspended") ctx.resume(); return ctx; };
  function tone(f0, f1, d, v, type) { const c = ac(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02); }
  return {
    pop() { on() && tone(620, 240, .11, .2); },
    up() { on() && tone(300, 760, .14, .18); },
    down() { on() && tone(700, 260, .12, .16); },
    yay() { if (!on()) return; [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, .16, .16, "triangle"), i * 90)); },
  };
})();
document.addEventListener("click", e => { const el = e.target.closest("button,a"); if (el && !el.matches("#snd,[data-snd=none]")) SFX.pop(); }, true);

/* ---------- ZWO Radio: echte Sets von SoundCloud, läuft weiter auf jeder Seite ---------- */
const SC_BASE = "https://soundcloud.com/zwo-kollektiv/";
/* ZWO Radio = eure Plattensammlung. Neue Platte = eine Zeile hier.
   by: "ZWO" oder Name des Gast-DJs · kind: Single / Mix / Set · event: bei welchem Event gespielt (optional)
   src: eigene Audiodatei (spielt direkt) · sc: 1 = noch von SoundCloud · soon: 1 = Platzhalter, kommt noch */
const SETS = [
  { id: "i-dont-know", title: "I Dont Know", by: "ZWO", kind: "Single", cover: "songs/i-dont-know.jpg", src: "songs/i-dont-know.mp3" },
  { id: "no-remix", title: "No Remix", by: "ZWO", kind: "Single", cover: "songs/no-remix.jpg", src: "songs/no-remix.mp3" },
  { id: "zwo-silvester", title: "Silvester Set", by: "ZWO", kind: "Set", event: "ZWO x FLOTT · 31.12.2026", cover: "sets/zwo-silvester.jpg", soon: 1 },
  { id: "lilli-gurung-silvester", title: "Guest Set", by: "Lilli Gurung", kind: "Set", event: "ZWO x FLOTT · 31.12.2026", cover: "sets/lilli-gurung-silvester.jpg", soon: 1 },
  { id: "cote-dazur-set", title: "Cote d'Azur Set", by: "ZWO", kind: "Mix", cover: "sets/cote-dazur.jpg", sc: 1, soon: 1 },
  { id: "groovy-paradise", title: "Groovy Paradise", by: "ZWO", kind: "Mix", cover: "sets/groovy-paradise.jpg", sc: 1, soon: 1 },
  { id: "france-set-1-zwo", title: "France Set 1", by: "ZWO", kind: "Mix", cover: "sets/france-set-1.jpg", sc: 1, soon: 1 },
  { id: "minimal-indie-tech-set", title: "Minimal Indie Tech Set", by: "ZWO", kind: "Mix", cover: "sets/minimal-indie-tech.jpg", sc: 1, soon: 1 },
  { id: "summer-warm-up", title: "Summer Warm-up Set", by: "ZWO", kind: "Mix", cover: "sets/summer-warm-up.jpg", sc: 1, soon: 1 },
];
const setLine = s => [s.by, s.kind, s.event].filter(Boolean).join(" · ");
const bgm = $("bgm"), snd = $("snd");
let CUR = (() => { try { return Math.max(0, SETS.findIndex(s => s.id === localStorage.getItem("zwo-set"))); } catch (e) { return 0; } })();
const soundOn = () => { try { return localStorage.getItem("zwoSound") !== "off"; } catch (e) { return true; } };
const fmt = s => isFinite(s) && s > 0 ? `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ":" : ""}${String(Math.floor(s / 60) % 60).padStart(Math.floor(s / 3600) ? 2 : 1, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "–:––";

/* SoundCloud-Player (unsichtbar). Klappt er nicht (z. B. in der Vorschau), spielen Platzhalter-Töne. */
const SC = { el: null, ok: null, playing: false, pos: 0, dur: 0, want: false, timer: 0 };
const scPost = (method, value) => { try { SC.el.contentWindow.postMessage(JSON.stringify(value === undefined ? { method } : { method, value }), "https://w.soundcloud.com"); } catch (e) {} };
function scLoad(i, play) {
  SC.want = play; SC.pos = 0; SC.dur = 0; SC.playing = false;
  if (SC.el) SC.el.remove();
  const f = document.createElement("iframe");
  f.id = "scw"; f.allow = "autoplay"; f.title = "SoundCloud"; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
  f.src = "https://w.soundcloud.com/player/?url=" + encodeURIComponent(SC_BASE + SETS[i].id) + "&auto_play=" + (play ? "true" : "false") + "&visual=false&show_artwork=false&show_comments=false&sharing=false&buying=false&download=false&show_user=false";
  document.body.appendChild(f); SC.el = f;
  clearTimeout(SC.timer);
  if (SC.ok !== true) SC.timer = setTimeout(() => { if (SC.ok !== true) { SC.ok = false; f.remove(); SC.el = null; if (SC.want && SC.asked) noPlayer(); radioUI(); } }, 4000);
}
addEventListener("message", e => {
  if (e.origin !== "https://w.soundcloud.com" || !SC.el || e.source !== SC.el.contentWindow) return;
  let d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (_) { return; }
  switch (d && d.method) {
    case "ready": SC.ok = true; clearTimeout(SC.timer); ["play", "pause", "finish", "playProgress"].forEach(ev => scPost("addEventListener", ev)); scPost("getDuration"); if (SC.want) scPost("play"); break;
    case "play": SC.playing = true; showSnd(); break;
    case "pause": SC.playing = false; showSnd(); break;
    case "finish": if (!local()) playSet(nextPlayable(CUR)); break;
    case "playProgress": SC.pos = d.value.currentPosition / 1000; radioUI(); break;
    case "getDuration": SC.dur = d.value / 1000; radioUI(); break;
  }
});
/* In der Claude-Vorschau ist SoundCloud gesperrt: dann keine Ersatz-Musik, sondern Hinweis + Link zum echten Set */
function noPlayer() { toast(T("In dieser Vorschau ist SoundCloud gesperrt – auf eurer echten Website spielt es. Hier: „Auf SoundCloud anhören“.", "SoundCloud is blocked in this preview – it plays on your real website. Here: “Listen on SoundCloud”.")); }
const local = () => !!SETS[CUR].src;
const isPlaying = () => local() ? !bgm.paused : (!!SC.ok && SC.playing);
const curPos = () => local() ? (bgm.currentTime || 0) : (SC.ok ? SC.pos : 0);
const curDur = () => local() ? bgm.duration : (SC.ok ? SC.dur : 0);
function localPlay() { const s = SETS[CUR]; if (!bgm.src.endsWith(s.src)) bgm.src = s.src; bgm.play().then(showSnd).catch(showSnd); }
function stopSC() { if (SC.el) { SC.want = false; scPost("pause"); } }
function showSnd() {
  const on = isPlaying(); snd.classList.toggle("on", on); snd.classList.toggle("muted", !on); snd.setAttribute("aria-label", on ? T("Radio aus", "Radio off") : T("Radio an", "Radio on"));
  radioUI();
}
const playable = i => !SETS[i].soon && (!!SETS[i].src || SC.ok !== false);
function nextPlayable(from, dir = 1) { for (let k = 1; k <= SETS.length; k++) { const i = (from + dir * k + SETS.length * 9) % SETS.length; if (playable(i)) return i; } return from; }
function playMusic(asked = true) {
  SC.asked = asked;
  try { localStorage.setItem("zwoSound", "on"); } catch (e) {}
  if (!asked && !local()) { CUR = SETS.findIndex(s => s.src); if (CUR < 0) CUR = 0; }   // Radio-Autostart: immer mit etwas Abspielbarem
  if (local()) return localPlay();
  if (SC.ok === false) { if (asked) noPlayer(); return; }
  if (SC.ok && SC.el) { SC.want = true; scPost("play"); return; }
  scLoad(CUR, true);
}
/* hold = true: Ton startet stumm, bis die Platten-Animation fertig ist (so erlauben es auch iPhones) */
function playSet(i, hold = false) {
  CUR = (i + SETS.length) % SETS.length; try { localStorage.setItem("zwo-set", SETS[CUR].id); localStorage.setItem("zwoSound", "on"); } catch (e) {}
  SC.asked = true;
  if (local()) { stopSC(); bgm.src = SETS[CUR].src; bgm.muted = hold; localPlay(); }
  else { bgm.pause(); if (!hold) { if (SC.ok === false) noPlayer(); else scLoad(CUR, true); } }
  radioUI();
}
function releaseHold() {
  if (local()) { try { bgm.currentTime = 0; } catch (e) {} bgm.muted = false; if (bgm.paused) localPlay(); }
  else if (SC.ok === false) noPlayer(); else scLoad(CUR, true);
  radioUI();
}
function toggleRadio() {
  if (isPlaying()) { if (local()) bgm.pause(); else { SC.want = false; scPost("pause"); } try { localStorage.setItem("zwoSound", "off"); } catch (e) {} showSnd(); }
  else playMusic();
}
function seekTo(frac) { const d = curDur(); if (!d) return; if (local()) bgm.currentTime = frac * d; else if (SC.ok) scPost("seekTo", frac * d * 1000); }
bgm.addEventListener("ended", () => playSet(nextPlayable(CUR)));
bgm.addEventListener("play", showSnd); bgm.addEventListener("pause", showSnd);
bgm.addEventListener("timeupdate", radioUI); bgm.addEventListener("loadedmetadata", radioUI);
snd.addEventListener("click", toggleRadio);
// ZWO Radio startet beim ersten Tippen irgendwo (Browser erlauben vorher keinen Ton)
const first = e => { if (!e.target.closest("#snd,[data-radio],.cv") && soundOn()) playMusic(false); ["pointerdown", "keydown"].forEach(t => removeEventListener(t, first, true)); };
["pointerdown", "keydown"].forEach(t => addEventListener(t, first, true));
let DROPPING = false;
function npUI() {
  const np = $("np"); if (!np) return;
  const s = SETS[CUR], on = isPlaying() && !bgm.muted;
  np.classList.toggle("on", on);
  $("npT").textContent = s.title; $("npW").textContent = setLine(s);
  $("npK").textContent = on ? T("Läuft gerade auf ZWO Radio", "Now playing on ZWO Radio") : T("ZWO Radio · jetzt reinhören", "ZWO Radio · listen now");
  const lab = $("npLab"); if (lab.dataset.c !== s.cover) { lab.dataset.c = s.cover; lab.style.backgroundImage = `url("${s.cover}")`; }
}
function radioUI() {
  npUI();
  const box = $("radio"); if (!box) return;
  const on = isPlaying() && !bgm.muted, s = SETS[CUR];
  box.classList.toggle("playing", on && !DROPPING);
  $("rTitle").textContent = s.title; $("rWho").textContent = setLine(s);
  if (!DROPPING) { const lab = $("recLab"); if (lab && lab.dataset.c !== s.cover) { lab.dataset.c = s.cover; lab.style.backgroundImage = `url("${s.cover}")`; } }
  $("rSc").href = SC_BASE + s.id; $("rSc").hidden = !s.sc; $("rOpen").href = SC_BASE + (s.sc ? s.id : "");
  box.classList.toggle("noplayer", !local() && SC.ok === false);
  $("rPlay").setAttribute("aria-label", on ? "Stop" : "Start");
  const d = curDur(), t = curPos();
  $("rPos").textContent = fmt(t); $("rDur").textContent = fmt(d);
  const bar = $("rBar"); if (bar && !bar._drag) bar.value = d ? (t / d * 1000) : 0;
  document.querySelectorAll(".cv").forEach(c => c.classList.toggle("cur", +c.dataset.set === CUR));
}

/* ---------- Figur folgt Maus / Finger ---------- */
(() => {
  const b = $("buddy"); if (!b || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) { if (b) b.remove(); return; }
  let tx = -200, ty = -200, x = -200, y = -200, vx = 0, last = 0, hideT, run = false;
  const show = () => { b.classList.add("show"); clearTimeout(hideT); };
  const later = ms => { clearTimeout(hideT); hideT = setTimeout(() => b.classList.remove("show"), ms); };
  function tick() {
    const dx = tx - x, dy = ty - y; x += dx * .12; y += dy * .12; vx = vx * .8 + dx * .2;
    const lean = Math.max(-22, Math.min(22, vx * .35));
    b.style.transform = `translate3d(${x}px,${y}px,0) rotate(${lean}deg) scaleX(${vx < -1 ? -1 : 1})`;
    b.classList.toggle("moving", Math.abs(dx) + Math.abs(dy) > 3);
    if (Math.abs(dx) + Math.abs(dy) > .3 || b.classList.contains("show")) requestAnimationFrame(tick); else run = false;
  }
  const go = () => { if (!run) { run = true; requestAnimationFrame(tick); } };
  const at = (cx, cy, touch) => { tx = cx + (touch ? -24 : 16); ty = cy + (touch ? -92 : 14); if (x < -100) { x = tx; y = ty; } show(); go(); };
  addEventListener("mousemove", e => { at(e.clientX, e.clientY, false); later(2500); }, { passive: true });
  document.addEventListener("mouseleave", () => later(0));
  addEventListener("touchstart", e => { const t = e.touches[0]; at(t.clientX, t.clientY, true); }, { passive: true });
  addEventListener("touchmove", e => { const t = e.touches[0]; at(t.clientX, t.clientY, true); }, { passive: true });
  addEventListener("touchend", () => later(1400), { passive: true });
})();

/* ---------- Demo-Menü ---------- */
// Farbkästchen
function setTint(t) {
  if (t === "black") delete document.documentElement.dataset.tint; else document.documentElement.dataset.tint = t;
  document.querySelectorAll(".tints button").forEach(b => b.classList.toggle("on", b.dataset.tint === t));
  try { localStorage.setItem("zwo-tint", t); } catch (e) {}
  setTimeout(() => { const v = $("zlogoV"); if (v && v.paused && v.readyState >= 2) { v.currentTime = v.currentTime; } }, 700);
  const tc = document.getElementById("themeColor"); if (tc) tc.content = getComputedStyle(document.body).getPropertyValue("--bg").trim() || "#ffffff";
}
try { localStorage.removeItem("zwo-tint"); } catch (e) {}
setTint(document.documentElement.dataset.tint || "black");
$("langBtn").addEventListener("click", () => setLang(LANG === "en" ? "de" : "en"));
applyLang();

/* ---------- Bunt / Schwarz-Weiß ---------- */
const PAL = ["#7b3a93", "#c0282c", "#ee86b4", "#2f8a4a", "#f2b63c", "#e0702e"];
function paintBunt() {
  const on = document.documentElement.classList.contains("bunt");
  document.documentElement.dataset.page = (location.hash.split("/")[1] || "home");
}
function setBunt(on, save) {
  document.documentElement.classList.toggle("bunt", on);
  const b = $("colorBtn"); if (b) { b.setAttribute("aria-label", on ? "Schwarz-Weiß einschalten" : "Bunt einschalten"); b.setAttribute("aria-pressed", on ? "true" : "false"); }
  if (save) { try { localStorage.setItem("zwo-color", on ? "bunt" : "sw"); } catch (e) {} }
  paintBunt(); if (typeof mountColor3D === "function") mountColor3D();
}
(() => { let s = null; try { s = localStorage.getItem("zwo-color"); } catch (e) {} setBunt(s === "bunt", false);
  const b = $("colorBtn"); if (b) b.addEventListener("click", () => setBunt(!document.documentElement.classList.contains("bunt"), true)); })();

/* ---------- Text genau auf Breite ziehen ---------- */
function fit() {
  document.querySelectorAll("[data-fit]").forEach(el => {
    const box = el.parentElement.clientWidth; if (!box) return;
    el.style.fontSize = "100px"; el.style.display = "inline-block";
    const w = el.getBoundingClientRect().width;
    el.style.fontSize = (100 * box / w * (+el.dataset.fit || 1)) + "px"; el.style.display = "block";
  });
}
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(fit, 80); });

/* ---------- Echt geschrieben: jeder Buchstabe leicht anders ---------- */
function handwrite(rootEl) {
  rootEl.querySelectorAll(".hw").forEach(box => {
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest("input,textarea,script,style,.hw-done") ? 2 : (n.nodeValue.trim() ? 1 : 2) });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    let seed = 7;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
    nodes.forEach(t => {
      const frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement("span"); w.className = "hw-w";
        [...part].forEach(ch => { const c = document.createElement("span"); c.className = "hw-c"; c.textContent = ch;
          c.style.transform = `translateY(${(r() * .09).toFixed(3)}em) rotate(${(r() * 5).toFixed(2)}deg) scale(${(1 + r() * .08).toFixed(3)})`; w.appendChild(c); });
        frag.appendChild(w);
      });
      t.replaceWith(frag);
    });
    box.classList.add("hw-done");
  });
}

/* ---------- Router ---------- */
const sel = {};
window.addEventListener("hashchange", route);
async function route() {
  const h = location.hash.replace(/^#/, "") || "/";
  const parts = h.split("/").filter(Boolean);
  if (parts[0] === "tickets" || parts[0] === "t" || (parts[0] === "shop" && !SHOP_OPEN)) { location.replace("#/"); return; }
  const nav = parts[0] === "zwo" ? "zwo" : parts[0] === "radio" ? "radio" : parts[0] === "shop" ? "shop" : (parts[0] === "tickets" || parts[0] === "t") ? "tickets" : parts[0] ? "" : "events";
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === nav));
  $("lb").classList.remove("show");
  hideBuy(); if (typeof sheet !== "undefined" && sheet.classList.contains("show") && !sheet.dataset.busy) closeSheet();
  let html = "", style = "";
  if (parts[0] === "e") { const ev = await S.getEvent(parts[1]); style = ev ? ev.style || "" : ""; html = await pageEvent(ev); }
  else if (parts[0] === "zwo") html = pageZwo();
  else if (parts[0] === "radio") html = pageRadio();
  else if (parts[0] === "shop") html = pageShop();
  else html = await pageHome();
  document.body.className = style === "riso-green" ? "ev-riso" : "";
  $("themeColor").content = style === "riso-green" ? "#28965a" : "#ffffff";
  view.innerHTML = `<div class="view">${html}</div>${footer()}`;
  window.scrollTo(0, 0);
  handwrite(view);
  fit(); requestAnimationFrame(fit);
  if (document.fonts) document.fonts.ready.then(fit);
  bind(parts);
  updateBadge(); showSnd();
}

/* ================= Hauptseite (schwarz/weiß) ================= */
function bwLogo() {
  return `<div class="bwlogo" role="img" aria-label="ZWO"><canvas class="zlogo" id="zlogo" width="1080" height="672"></canvas><img class="zlogo-color" src="logo-color.png" alt="" draggable="false">
    <video id="zlogoV" src="zwo-3d-16s.mp4" autoplay muted loop playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video></div>`;
}
/* Logo-Video wird per WebGL durchsichtig gezeichnet: Weiß = unsichtbar, Schwarz = Schriftfarbe. Kein weißes Viereck möglich. */
let stopColorLogo = null;
function mountColor3D() {
  const box = document.querySelector(".bwlogo"); if (!box) return;
  const on = document.documentElement.classList.contains("bunt");
  const has = box.querySelector(".zlogo3c");
  if (on && !has && !box.dataset.c3) {
    box.dataset.c3 = "1";
    import("./logo3d-color.js").then(m => m.mountColorLogo(box)).then(stop => { stopColorLogo = stop; box.classList.add("c3d"); })
      .catch(() => { box.dataset.c3 = ""; });
  }
}
function mountLogo() {
  const cv = $("zlogo"), v = $("zlogoV"); if (!cv) return;
  mountColor3D();
  const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) { cv.replaceWith(Object.assign(document.createElement("img"), { src: "zwo-3d.jpg", className: "zlogo zlogo-img", alt: "" })); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;uniform vec3 k;uniform float bunt;vec3 pal(float x){vec3 a=vec3(.48,.23,.58),b=vec3(.75,.16,.17),c=vec3(.93,.53,.71),d=vec3(.18,.54,.29),e=vec3(.95,.71,.24),f=vec3(.88,.44,.18);if(x<.22)return mix(a,b,smoothstep(.06,.22,x));if(x<.42)return mix(b,c,smoothstep(.30,.42,x));if(x<.58)return mix(c,d,smoothstep(.44,.58,x));if(x<.74)return mix(d,e,smoothstep(.62,.74,x));return mix(e,f,smoothstep(.78,.95,x));}void main(){vec3 c=texture2D(t,u).rgb;float l=dot(c,vec3(.299,.587,.114));float a=clamp((1.-l-.05)/.95,0.,1.);float e=min(min(u.x,1.-u.x),min(u.y,1.-u.y));a*=smoothstep(.004,.012,e);vec3 col=mix(k,pal(u.x)*(1.08-.25*u.y),bunt);gl_FragColor=vec4(col*a,a);}"));
  gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
  const kLoc = gl.getUniformLocation(pr, "k");
  const bLoc = gl.getUniformLocation(pr, "bunt");
  let ink = [0, 0, 0], n = 0;
  const readInk = () => { const m = getComputedStyle(document.body).color.match(/\d+/g); if (m) ink = m.slice(0, 3).map(x => x / 255); };
  const draw = src => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); gl.uniform3fv(kLoc, ink); gl.uniform1f(bLoc, document.documentElement.classList.contains("bunt") ? 1 : 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  readInk();
  const poster = new Image(); poster.onload = () => { if (v.readyState < 2) draw(poster); }; poster.src = "zwo-3d.jpg";
  function tick() {
    if (!cv.isConnected) return;
    if (++n % 15 === 0) readInk();
    if (v.readyState >= 2) draw(v);
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else requestAnimationFrame(tick);
  }
  v.play().catch(() => {});
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else requestAnimationFrame(tick);
  v.addEventListener("loadeddata", () => draw(v), { once: true });
}
function evCard(ev) {
  const name = ev.name || ("ZWO " + ev.title);
  return `<a class="evcard" href="#/e/${ev.id}">
    <div class="cover"><img src="${esc(ev.cover || "")}" alt="${esc(name + " " + dmy(ev.date))}" loading="lazy"></div>
    <div class="evm kid">
      <div class="evm-t">${esc(name)}</div>
      <div class="evm-c">${esc(ev.city)}</div>
      <div class="evm-d">${dmy(ev.date)}</div>
    </div></a>`;
}
/* Past Events: CD-Hüllen im weißen Wandregal. Antippen: CD kommt raus, dreht sich, klappt auf, Event öffnet sich */
const spineCol = ev => ev.spine || (ev.style === "riso-green" ? "#1f6b40" : "#141414");
function shelf(past) {
  return `<div class="wall"><div class="ws" style="--n:${past.length}">
    <div class="ws-back"></div>
    <div class="ws-row">
    ${past.map((ev, i) => `<a class="cdsp ${ev.cd ? "img" : ""} ${i === 0 && !ev.cd ? "lean" : ""}" href="#/e/${ev.id}" data-ev="${ev.id}" data-cover="${esc(ev.cover || "")}" data-col="${spineCol(ev)}" data-title="${esc(ev.name || "ZWO " + ev.title)}" data-date="${dmy(ev.date)}" data-ry="${ev.cd ? 70 : 90}" data-lean="${ev.cd ? 5 : 0}" style="--c:${spineCol(ev)}" aria-label="${esc((ev.name || ev.title) + " " + dmy(ev.date))}">
      ${ev.cd ? `<img src="${esc(ev.cd)}" alt="" draggable="false">` : `<span class="cdsp-in"><b class="kid">${esc(ev.name || "ZWO " + ev.title)}</b><small class="kid">${dmy(ev.date)}</small></span>`}</a>`).join("")}
    </div>
    <div class="ws-side l"></div><div class="ws-side r"></div><div class="ws-floor"></div>
  </div></div>`;
}
function openCD(sp) {
  if (document.querySelector(".cdstage")) return;
  const r = sp.getBoundingClientRect(), col = sp.dataset.col, cover = sp.dataset.cover, title = sp.dataset.title, date = sp.dataset.date, ry0 = +sp.dataset.ry, lean0 = +sp.dataset.lean;
  const H = Math.min(innerHeight * .52, innerWidth * .62, 400), W = H * 1.136, D = H * .16;
  const st = document.createElement("div"); st.className = "cdstage";
  st.innerHTML = `<div class="cdbg"></div><div class="cd3w"><div class="cd3" style="--w:${W}px;--h:${H}px;--d:${D}px;--c:${col}">
      <div class="f tray"></div>
      <div class="disc" style="--img:url('${cover}')"><i></i></div>
      <div class="f lid"><div class="art" style="background-image:url('${cover}')"></div><div class="gloss"></div><div class="lid-back"></div></div>
      <div class="f back"></div>
      <div class="f spine"><b class="kid">${esc(title)}</b><small class="kid">${esc(date)}</small></div>
      <div class="f rside"></div><div class="f top"></div><div class="f bot"></div>
    </div></div>`;
  document.body.appendChild(st);
  const wrap = st.querySelector(".cd3w"), cd = st.querySelector(".cd3"), lid = st.querySelector(".lid"), disc = st.querySelector(".disc");
  sp.classList.add("out"); SFX.up();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, s0 = r.height / H, tx = innerWidth / 2, ty = innerHeight / 2;
  const P = (x, y, s, ry, rx = 0, rz = 0) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${s}) rotateZ(${rz}deg) rotateX(${rx}deg) rotateY(${ry}deg)`;
  st.querySelector(".cdbg").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: "forwards" });
  wrap.animate([
    { transform: P(cx, cy, s0, ry0, 0, -lean0), offset: 0 },
    { transform: P(cx, cy - r.height * .55, s0 * 1.04, ry0, 0, -lean0 * .5), offset: .25, easing: "cubic-bezier(.45,0,.2,1)" },
    { transform: P((cx + tx) / 2, (cy + ty) / 2 - 40, (s0 + 1) / 2, 55, -6), offset: .6 },
    { transform: P(tx, ty, 1, -14, -4), offset: .88 },
    { transform: P(tx, ty, 1, -8, -3), offset: 1 }
  ], { duration: 1500, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }).finished.then(() => {
    lid.animate([{ transform: "translateZ(calc(var(--d) / 2)) rotateY(0)" }, { transform: "translateZ(calc(var(--d) / 2)) rotateY(-118deg)" }], { duration: 750, easing: "cubic-bezier(.5,0,.15,1)", fill: "forwards" });
    return disc.animate([{ transform: "translateZ(calc(var(--d) / 2 - 7px)) translateX(0) rotate(0)" }, { transform: "translateZ(calc(var(--d) / 2 + 30px)) translateX(26%) rotate(140deg)" }], { duration: 950, delay: 350, easing: "cubic-bezier(.3,.8,.2,1)", fill: "forwards" }).finished;
  }).then(() => {
    const dr = disc.getBoundingClientRect();
    revealTo(col, dr.left + dr.width / 2, dr.top + dr.height / 2, () => { location.hash = sp.getAttribute("href"); st.remove(); });
  }).catch(() => { st.remove(); location.hash = sp.getAttribute("href"); });
}
async function pageHome() {
  const evs = await S.getEvents();
  const up = evs.filter(e => !S.isPast(e)), past = evs.filter(S.isPast).reverse();
  return `
  <section class="wrap hero">
    <h1 class="sr">ZWO AFTERS – ${T("DJ-Kollektiv aus Hamburg", "DJ collective from Hamburg")}</h1>
    ${bwLogo()}
    <div class="np" id="np">
      <a class="np-disc" href="#/radio" aria-label="ZWO Radio"><span class="np-lab" id="npLab"></span></a>
      <a class="np-txt" href="#/radio"><small id="npK"></small><b class="kid" id="npT"></b><span id="npW"></span></a>
      <button class="np-play" id="npPlay" data-radio aria-label="ZWO Radio an/aus"></button>
    </div>
  </section>

  <section class="wrap sec" id="events">
    <div class="sec-h"><h2 class="kid">Events</h2></div>
    ${up.length ? `<div class="evgrid">${up.map(evCard).join("")}</div>` : `<p class="kid soon-line">${T("Neues Event kommt bald.", "New event coming soon.")}</p>`}
  </section>
  ${past.length ? `<section class="wrap sec" id="past">
    <div class="sec-h"><h2 class="kid">Past Events</h2></div>
    ${shelf(past)}` : `<section hidden>`}
  </section>

  <section class="wrap sec">
    <a class="who-tease" href="#/zwo">
      <h2 class="kid">${T("Wer ist<br>ZWO", "Who is<br>ZWO")}</h2>
      <p class="kid">${T("Zwei Freunde aus dem Hamburger Westen, ein DJ-Duo. Zu zweit, auf den Punkt, ohne Schnickschnack.", "Two friends from Hamburg's west side, one DJ duo. Two of them, on point, no frills.")} <b>${T("Mehr", "More")} →</b></p>
    </a>
  </section>
  ${newsletter()}`;
}
function newsletter() {
  return ""; // Newsletter kommt später
  return `<section class="nlband penband hw" id="nl"><div class="wrap">
    <h2 class="kid">${T("Zuerst Bescheid", "Hear it first")}</h2>
    <div class="nl-row"><p>${T("Neue Events, Ticketphasen und Guest DJs – per Mail, bevor es auf Insta steht.", "New events, ticket phases and guest DJs – by mail, before it hits Insta.")}</p>
      <form id="nlForm"><label class="sr" for="nlMail">E-Mail</label><input id="nlMail" type="email" placeholder="${T("deine@mail.de", "your@mail.com")}" required autocomplete="email"><button class="btn">${T("Eintragen", "Sign up")}</button></form></div>
    <p class="nl-small">${T("Du bekommst eine Mail zum Bestätigen. Abmelden geht jederzeit", "You'll get a mail to confirm. Unsubscribe any time")} · <a href="datenschutz.pdf" target="_blank">${T("Datenschutz", "Privacy")}</a></p>
  </div></section>`;
}
function footer() {
  return `<footer class="foot"><div class="wrap">
    <div class="foot-row"><span>ZWO Kollektiv · Hamburg</span><span><a href="agb.pdf" target="_blank">${T("AGB", "Terms")}</a> · <a href="datenschutz.pdf" target="_blank">${T("Datenschutz", "Privacy")}</a> · <a href="#/zwo">${T("Impressum", "Imprint")}</a></span></div>
  </div></footer>`;
}

/* ================= Wer ist ZWO ================= */
const ABOUT = {
  de: [
    ["Der Anfang", [
      "Kennengelernt haben sie sich über eine andere Leidenschaft: den Sport. Erst standen sie sich als Gegner auf dem Hockeyfeld gegenüber, später spielten sie im selben Team – und aus der Rivalität wurde von einem Tag auf den anderen eine enge Freundschaft. Angefangen hat dann alles mit einem Satz auf einer Feier: „Du machst doch auch Musik – wieso hast du davon nie was erzählt?“",
      "Hugo hatte in seinem Zimmer mit Rap-Beats angefangen und sie für zehn Euro auf BeatStars angeboten. Inzwischen produzierte er seine ersten Deep-House-Tracks – Tracks, die er auf Feiern heimlich auflegte, wenn er das Aux-Kabel in die Finger bekam. Kurt besaß zu dem Zeitpunkt schon seinen ersten Mixer, stand regelmäßig hinter den Decks und probierte sich ebenfalls am Produzieren aus. Beide wussten, was der andere besser konnte. Also taten sie sich zusammen.",
      "Die ersten gemeinsamen Tracks und Sets luden die beiden auf SoundCloud hoch. Und merkten schnell: Der Sound funktioniert nicht nur für sie selbst."]],
    ["Der Sound", [
      "Hugos Sound liegt zwischen Minimal und Deep Tech House, Kurts zwischen Indie Dance und Indie Tech. Man könnte meinen, das führt zu Reibung – und das tut es. Aber genau diese Reibung bringt beide Welten zusammen und formt ihren Sound: treibende Grooves, harte Bässe, melodische Kanten – unterm Strich irgendwo zwischen Tech House und Indie Dance. Sets, die sich über eine ganze Nacht aufbauen, statt einzelne Peaks abzufeuern.",
      "Wichtig ist den beiden, was dabei aufeinandertrifft: Classics und neue, unentdeckte Musik stehen sich im selben Set gegenüber. Momente zum Mitsingen treffen auf pure Leidenschaft für elektronische Musik."]],
    ["Haltung", ["Zwo spielen, was sich im Moment richtig anfühlt. Den Raum lesen, dem eigenen Gespür folgen – genau das machen die beiden. Ein Set entsteht am Abend. Es ist keine abgearbeitete Trackliste."]],
    ["Unterwegs", [
      "Im vergangenen Sommer haben sie genau diese Fähigkeit auf die Probe gestellt: Sie packten ihr komplettes Equipment ein, kauften das billigste Auto, das sie finden konnten, und fuhren durch Europa. Zwo on Tour – Bars, Clubs, fremde Städte, auflegen, produzieren, Musik leben.",
      "Gespielt haben sie unter anderem in der Praterstraße und im SASS Music Club in Wien, im NOVA Club in München und im Perlone in Nizza. Weitere Termine in Wien, München und Hamburg sind in Planung."]],
    ["Heute", ["Heute studiert Hugo in Wien, Kurt in München. Trotzdem pendeln beide regelmäßig: um gemeinsam auf Events wie „Klang 909“ zu spielen, eigene Veranstaltungen auf die Beine zu stellen und ihren Sound weiterzuentwickeln – zusammen statt jeder für sich."]],
  ],
  en: [
    ["The beginning", [
      "They met through a different passion: sport. First they faced each other as opponents on the hockey field, later they played on the same team – and overnight the rivalry turned into a close friendship. It all started with one sentence at a party: “You make music too – why have you never mentioned it?”",
      "Hugo had started out making rap beats in his bedroom and selling them for ten euros on BeatStars. By then he was producing his first deep house tracks – tracks he secretly played at parties whenever he got hold of the aux cable. Kurt already owned his first mixer, was regularly behind the decks and was trying his hand at producing too. Each knew what the other did better. So they teamed up.",
      "They uploaded their first joint tracks and sets to SoundCloud. And quickly realised: the sound doesn't just work for them."]],
    ["The sound", [
      "Hugo's sound sits between minimal and deep tech house, Kurt's between indie dance and indie tech. You'd think that causes friction – and it does. But exactly that friction brings both worlds together and shapes their sound: driving grooves, hard basslines, melodic edges – all in all somewhere between tech house and indie dance. Sets that build over a whole night instead of firing off single peaks.",
      "What matters to them is what collides along the way: classics and new, undiscovered music face off in the same set. Sing-along moments meet pure passion for electronic music."]],
    ["Attitude", ["Zwo play what feels right in the moment. Reading the room, following their instinct – that's exactly what they do. A set comes together on the night. It's never a pre-planned tracklist."]],
    ["On the road", [
      "Last summer they put exactly that to the test: they packed all their gear, bought the cheapest car they could find and drove across Europe. Zwo on tour – bars, clubs, unfamiliar cities, DJing, producing, living music.",
      "Among other places they've played Praterstraße and SASS Music Club in Vienna, NOVA Club in Munich and Perlone in Nice. More dates in Vienna, Munich and Hamburg are in the works."]],
    ["Today", ["Today Hugo studies in Vienna, Kurt in Munich. Still, both commute regularly: to play events like “Klang 909” together, put on their own nights and keep developing their sound – together rather than each on their own."]],
  ],
};
function pageZwo() {
  return `<section class="wrap sec">
    <div class="sec-h"><h1 class="sr">${T("Wer ist ZWO", "Who is ZWO")}</h1><span class="kid tag">${T("DJ-Duo · Hamburg · gegründet 2025", "DJ duo · Hamburg · founded 2025")}</span></div>
    <div class="about-grid">
<div class="faces-bw" role="img" aria-label="${T("Zwei halbe Gesichter, ein Junge und ein Mädchen, darunter das ZWO-Logo", "Two half faces, a boy and a girl, with the ZWO logo below")}"><i class="fl f-ink"></i><i class="fl f-line"></i><i class="fl f-logo"></i></div>
      <div>
        <p class="lead hw">${T("Zwo Kollektiv ist ein DJ-Duo aus Hugo und Kurt aus dem Hamburger Westen. So simpel der norddeutsche Name ist, so genau sagt er, wofür die beiden stehen: zu zweit, auf den Punkt, ohne Schnickschnack.", "Zwo Kollektiv is a DJ duo made up of Hugo and Kurt from Hamburg's west side. The northern German name is as simple as it gets – and says exactly what they stand for: two of them, on point, no frills.")}</p>
      </div>
    </div>
    <div class="about-cols hw">
      ${ABOUT[LANG].map(([h, ps]) => `<h4>${h}</h4>${ps.map(p => `<p>${p}</p>`).join("")}`).join("")}
    </div>
    <div class="imp hw"><b>${T("Impressum", "Imprint")}</b><br>Hugo Supper / Kurt Kroschewski · Eichenallee 15, 22605 Hamburg<br>zwokollektiv@gmail.com · +49 160 90383614</div>
  </section>
  ${newsletter()}`;
}

/* ================= ZWO Radio: Plattenkiste + Plattenspieler ================= */
function pageRadio() {
  const whos = [...new Set(SETS.map(s => s.by))];
  const cards = SETS.map((s, i) => `<button class="cv ${s.soon ? "soon" : ""}" data-set="${i}" data-by="${esc(s.by)}" aria-label="${esc(s.title)} – ${esc(s.by)}">${s.soon ? `<em class="cv-soon kid">coming soon</em>` : ""}
      <span class="cv-face"><img src="${s.cover}" alt="" draggable="false"></span>
      <span class="cv-spine"><b>${esc(s.title)}</b><i>${esc(s.by)}</i></span><span class="cv-spine r"><b>${esc(s.title)}</b><i>${esc(s.by)}</i></span></button>`).join("");
  return `<section class="wrap radiopage">
    <div class="sec-h rp-h"><h2 class="kid">ZWO Radio</h2><span class="kid tag">${T("läuft immer · oben bei den Männchen an und aus", "always on · switch it on and off with the dancers up top")}</span></div>
    <div class="rp-grid">
      <div class="crate-wrap">
      <div class="chips" id="chips"><button class="on" data-by="">${T("Alle", "All")} <small>${SETS.length}</small></button>${whos.map(w => `<button data-by="${esc(w)}">${esc(w)} <small>${SETS.filter(s => s.by === w).length}</small></button>`).join("")}</div>
      <div class="crate" id="crate"><div class="crate-in" id="crateIn">${cards}</div>
        <p class="r-hint">${T("Ziehen oder scrollen · Platte antippen zum Auflegen", "Drag or scroll · tap a record to play it")}</p></div>
        <p class="crate-cap" id="crateCap"></p>
      </div>
      <div class="deck" id="radio">
        <div class="tt">
          <div class="tt-plat" id="plat"><div class="tt-mat"></div><div class="rec" id="rec"><div class="rec-lab" id="recLab"></div></div><i class="tt-pin"></i></div>
          <svg class="tt-arm" id="arm" viewBox="0 0 100 300" aria-hidden="true"><defs><linearGradient id="armg" x1="0" x2="1"><stop offset="0" stop-color="#f4f4f0"/><stop offset=".5" stop-color="#b9bbb4"/><stop offset="1" stop-color="#8d8f88"/></linearGradient></defs>
            <circle cx="50" cy="40" r="30" fill="#2a2a2a"/><circle cx="50" cy="40" r="20" fill="url(#armg)"/><rect x="44" y="5" width="12" height="22" rx="3" fill="#ddd"/>
            <path d="M50 40 L50 215 L30 262" stroke="url(#armg)" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="12" y="252" width="30" height="40" rx="5" transform="rotate(25 27 272)" fill="#2b2b2b"/><rect x="20" y="282" width="10" height="8" fill="#c9c9c9" transform="rotate(25 27 272)"/></svg>
          <button class="tt-ss" id="rPlay" data-radio>start · stop</button>
          <div class="tt-pitch" aria-hidden="true"><i></i></div>
          <span class="tt-brand kid">ZWO</span>
          <span class="tt-led" aria-hidden="true"></span>
        </div>
        <div class="r-now">
          <div class="r-main">
            <div class="kid r-title" id="rTitle"></div>
            <div class="r-who" id="rWho"></div>
            <input type="range" class="r-bar" id="rBar" min="0" max="1000" value="0" aria-label="${T("Position", "Position")}">
            <div class="r-time"><span id="rPos">0:00</span><a id="rSc" class="r-sc" href="${SC_BASE}" target="_blank" rel="noopener">SoundCloud ↗</a><span id="rDur">–:––</span></div>
          </div>
          <div class="r-ctl"><button data-radio data-r="prev" aria-label="${T("Vorherige Platte", "Previous record")}">⏮</button><button data-radio data-r="next" aria-label="${T("Nächste Platte", "Next record")}">⏭</button></div>
        </div>
        <a class="r-open" id="rOpen" href="${SC_BASE}" target="_blank" rel="noopener">${T("Auf SoundCloud anhören", "Listen on SoundCloud")} ↗<small>${T("Für dieses Set kommt die Datei noch. In der Vorschau spielt SoundCloud nicht.", "The file for this set is coming. SoundCloud can't play in this preview.")}</small></a>
      </div>
    </div>
  </section>`;
}
let CRATE = null;
function bindRadio() {
  const box = $("radio"); if (!box) return;
  $("rPlay").onclick = () => { toggleRadio(); };
  box.querySelectorAll("[data-r]").forEach(b => b.onclick = () => dropRecord(nextPlayable(CUR, b.dataset.r === "next" ? 1 : -1)));
  const bar = $("rBar");
  bar.addEventListener("pointerdown", () => bar._drag = true);
  bar.addEventListener("change", () => { seekTo(bar.value / 1000); bar._drag = false; });
  // Plattenkiste: Coverflow mit Rücken
  const crate = $("crate"), all = [...crate.querySelectorAll(".cv")]; let cards = all.slice();
  const st = CRATE = { f: 0, t: 0, drag: false, moved: 0, x0: 0, f0: 0 };
  const lay = () => {
    if (!cards.length) return;
    const s = cards[0].offsetWidth;
    cards.forEach((c, i) => {
      const d = i - st.f, ad = Math.abs(d), sg = Math.sign(d), near = Math.min(ad, 1);
      const x = sg * (near * s * .66 + Math.max(ad - 1, 0) * s * .2);
      const z = -near * s * .55 - Math.max(ad - 1, 0) * s * .06;
      const r = -sg * near * 62;
      c.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${r.toFixed(1)}deg)`;
      c.style.zIndex = 100 - Math.round(ad * 10);
      c.classList.toggle("focus", ad < .5);
    });
  };
  const cap = () => { const c = cards[Math.round(st.t)]; if (!c) return; const s = SETS[+c.dataset.set]; $("crateCap").innerHTML = `<b class="kid">${esc(s.title)}</b> <span>${esc(setLine(s))}${s.soon ? " · coming soon" : ""}</span>`; };
  (function tick() { if (!crate.isConnected) return; st.f += (st.t - st.f) * .14; lay(); if (st.capT !== Math.round(st.t)) { st.capT = Math.round(st.t); cap(); } requestAnimationFrame(tick); })();
  $("chips").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; $("chips").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    const by = b.dataset.by; cards = all.filter(c => !by || c.dataset.by === by); all.forEach(c => c.hidden = !cards.includes(c));
    const ci = cards.findIndex(c => +c.dataset.set === CUR); st.t = st.f = ci >= 0 ? ci : 0; st.capT = -1; });
  const clampT = v => Math.max(0, Math.min(cards.length - 1, v));
  crate.addEventListener("wheel", e => { e.preventDefault(); st.t = clampT(st.t + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .006); clearTimeout(st.sn); st.sn = setTimeout(() => st.t = Math.round(st.t), 160); }, { passive: false });
  crate.addEventListener("pointerdown", e => { st.drag = true; st.moved = 0; st.x0 = e.clientX; st.f0 = st.t; st.pid = e.pointerId; });
  crate.addEventListener("pointermove", e => { if (!st.drag) return; const dx = e.clientX - st.x0; st.moved = Math.max(st.moved, Math.abs(dx)); if (st.moved > 6 && !crate.classList.contains("dragging")) { try { crate.setPointerCapture(st.pid); } catch (_) {} crate.classList.add("dragging"); } st.t = clampT(st.f0 - dx / (cards[0].offsetWidth * .45)); });
  const up = () => { if (!st.drag) return; st.drag = false; crate.classList.remove("dragging"); st.t = Math.round(st.t); };
  crate.addEventListener("pointerup", up); crate.addEventListener("pointercancel", up);
  all.forEach(c => c.addEventListener("click", e => { if (st.moved > 6) { e.preventDefault(); return; } const i = +c.dataset.set, s = SETS[i]; st.t = cards.indexOf(c);
    if (s.soon) { toast(`${s.title} · coming soon`); SFX.down && SFX.down(); return; }
    if (i === CUR && isPlaying()) return; dropRecord(i, c); }));
  st.t = st.f = Math.max(0, cards.findIndex(c => +c.dataset.set === CUR));
  radioUI();
}
/* Platte kommt aus der Hülle, fliegt auf den Plattenspieler, Tonarm schwenkt, Musik startet */
function dropRecord(i, card) {
  const deck = $("radio"), rec = $("rec");
  if (!deck || DROPPING) { playSet(i); return; }
  card = card || document.querySelector(`.cv[data-set="${i}"]`);
  const s = SETS[i];
  DROPPING = true; playSet(i, true);
  deck.classList.add("swap"); deck.classList.remove("playing");
  const fr = card.querySelector(".cv-face").getBoundingClientRect(), pr = rec.getBoundingClientRect();
  const size = Math.min(fr.width, fr.height) || 120;
  const fly = document.createElement("div"); fly.className = "fly";
  fly.style.cssText = `left:${fr.left + fr.width / 2 - size / 2}px;top:${fr.top + fr.height / 2 - size / 2}px;width:${size}px;height:${size}px`;
  fly.innerHTML = `<div class="fly-disc"><div class="rec-lab" style="background-image:url('${s.cover}')"></div></div><div class="fly-sleeve" style="background-image:url('${s.cover}')"></div>`;
  document.body.appendChild(fly); SFX.up();
  const disc = fly.firstChild, sleeve = fly.lastChild;
  const ease = "cubic-bezier(.5,0,.15,1)";
  disc.animate([{ transform: "translateX(0) rotate(0)" }, { transform: "translateX(58%) rotate(40deg)" }], { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" }).finished.then(() => {
    sleeve.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(18px) scale(.94)" }], { duration: 380, fill: "forwards" });
    const dx = pr.left + pr.width / 2 - (fr.left + fr.width / 2) - size * .58, dy = pr.top + pr.height / 2 - (fr.top + fr.height / 2), sc = pr.width / size;
    return disc.animate([{ transform: "translateX(58%) rotate(40deg) scale(1)" },
      { transform: `translate(calc(58% + ${dx * .55}px), ${dy * .55 - 60}px) rotate(260deg) scale(${(1 + sc) / 2 * 1.08})`, offset: .55 },
      { transform: `translate(calc(58% + ${dx}px), ${dy}px) rotate(400deg) scale(${sc})` }], { duration: 900, easing: ease, fill: "forwards" }).finished;
  }).then(() => {
    const lab = $("recLab"); if (lab) { lab.dataset.c = s.cover; lab.style.backgroundImage = `url("${s.cover}")`; }
    deck.classList.remove("swap"); deck.classList.add("land"); fly.remove();
    setTimeout(() => deck.classList.remove("land"), 400);
    setTimeout(() => { DROPPING = false; releaseHold(); }, 650);   // Tonarm schwenkt (CSS), dann Ton
  }).catch(() => { fly.remove(); deck.classList.remove("swap"); DROPPING = false; releaseHold(); });
}

/* ================= Merch-Shop ================= */
/* ===== Ticket Tailor: hier kommen die echten Links rein =====
   store: Link zu eurem Ticket-Tailor-Shop (Warenkorb oben rechts)
   bei jedem Produkt: tt = Link zum Produkt in Ticket Tailor
   bei jedem Event (data/events.json): "tt" = Link zur Ticket-Kasse */
/* Shop: auf true stellen, sobald die ersten Produkte online sind */
const SHOP_OPEN = false;
const TT = { store: "https://www.tickettailor.com/events/zwoafters/store" };
const PRODUCTS = [
  { id: "staff-tee", cut: "merch/cut/staff-tee.png", cat: "staff", big: ["ZWO", "STAFF", "SHOP"], note: "nur 8 Stück", note_en: "only 8 made", spec: "Longsleeve · weiß · 100 % Baumwolle", spec_en: "Longsleeve · white · 100% cotton", tt: TT.store, name: "ZWO STAFF T-Shirt", price: 35, img: "merch/staff-tee.jpg", sizes: null,
    d: "Limitiertes ZWO STAFF Longsleeve, weiß, buntes ZWO-Logo auf der Brust. Nur 8 Stück. Zzgl. 1,50 € Gebühr.", d_en: "Limited ZWO STAFF longsleeve, white, colourful ZWO logo on the chest. Only 8 made. Plus €1.50 fee." },
  { id: "tee-black", cut: "merch/cut/tee-black.png", cat: "tees", spec: "Oversize · schwer · Bio-Baumwolle", spec_en: "Oversized · heavy · organic cotton", tt: "", name: "ZWO Tee Black", price: 30, img: "merch/tee-black.jpg", sizes: ["S", "M", "L", "XL", "XXL"],
    d: "Schweres Bio-Baumwoll-Shirt, Oversize-Schnitt. Tanzendes ZWO-Logo weiß gedruckt.", d_en: "Heavy organic cotton tee, oversized fit. Dancing ZWO logo printed in white." },
  { id: "tee-white", cut: "merch/cut/tee-white.png", cat: "tees", spec: "Oversize · schwer · Bio-Baumwolle", spec_en: "Oversized · heavy · organic cotton", tt: "", name: "ZWO Tee White", price: 30, img: "merch/tee-white.jpg", sizes: ["S", "M", "L", "XL", "XXL"],
    d: "Schweres Bio-Baumwoll-Shirt, Oversize-Schnitt. Tanzendes ZWO-Logo schwarz gedruckt.", d_en: "Heavy organic cotton tee, oversized fit. Dancing ZWO logo printed in black." },
  { id: "tote", cut: "merch/cut/tote.png", cat: "bags", spec: "Baumwolle · passt eine Plattentasche rein", spec_en: "Cotton · fits a record bag", tt: "", name: "ZWO Tote Bag", price: 18, img: "merch/tote.jpg", sizes: null,
    d: "Stoffbeutel aus Baumwolle, passt eine Plattentasche rein.", d_en: "Cotton tote, fits a record bag." },
  { id: "poster", cut: "merch/cut/poster.png", cat: "poster", spec: "Riso-Look · A3 / A2 · 31.12.2026", spec_en: "Riso look · A3 / A2 · 31.12.2026", tt: "", name: "Poster ZWO x FLOTT", price: 15, img: "merch/poster.jpg", sizes: ["A3", "A2"],
    d: "Das Silvester-Plakat 31.12.2026 im Riso-Look. A3 15 €, A2 22 €.", d_en: "The New Year's Eve 31.12.2026 poster in riso style. A3 €15, A2 €22.", sizePrice: { A2: 22 } },
  { id: "stickers", cat: "sticker", spec: "6 Figuren aus dem bunten Logo", spec_en: "6 figures from the colourful logo", tt: "", name: "Sticker Pack", price: 5, img: "merch/stickers.jpg", sizes: null,
    d: "Alle sechs Figuren aus dem bunten Logo als Sticker.", d_en: "All six figures from the colourful logo as stickers." },
];
const SHIP = 4.9;
const ld = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch (e) { return f; } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const cart = () => ld("zwo-cart", []);
const priceFor = (p, size) => (p.sizePrice && p.sizePrice[size]) || p.price;
const cartSum = c => c.reduce((a, it) => a + it.qty * priceFor(PRODUCTS.find(p => p.id === it.id), it.size), 0);
const cartN = c => c.reduce((a, it) => a + it.qty, 0);
function pageShop() {
  const feat = PRODUCTS.find(p => p.tt) || PRODUCTS[0], rest = PRODUCTS.filter(p => p !== feat);
  const cats = [...new Set(PRODUCTS.map(p => p.cat))];
  const menu = (on, cls = "") => `<nav class="sp-menu kid ${cls}">${cats.map(c => `<a href="#/shop" data-cat="${c}" class="${c === on ? "on" : ""}">${c}</a>`).join("")}</nav>`;
  const price = p => `${p.sizePrice ? T("ab ", "from ") : ""}${eur(p.price)}`;
  const rot = [-6, 5, -3, 7, -5, 4];
  return `<section class="shop2">
    <button class="sp-hero" data-prod="${feat.id}" aria-label="${esc(feat.name)}">
      <span class="sp-big kid" aria-hidden="true">${(feat.big || ["ZWO", "SHOP"]).map(w => `<span>${esc(w)}</span>`).join("")}</span>
      <img class="sp-who" src="${feat.cut || feat.img}" alt="${esc(feat.name)}">
      <span class="sp-tag">${feat.note ? `<small>${esc(L(feat, "note"))}</small>` : ""}<b class="kid">${price(feat)}</b><span class="kid">${feat.tt ? T("kaufen", "buy") : T("bald", "soon")} ☛</span></span>
      <span class="sp-vt">${esc(feat.name)} · ${esc(L(feat, "spec") || "")}</span>
    </button>
    ${menu(feat.cat, "top")}
    <div class="sp-line kid"><span>${T("jedes teil ist wie", "each piece is like")}</span><span>${T("ein kleines stück zwo", "a little piece of zwo")}</span></div>
    <div class="sp-list">${rest.map((p, i) => `
      <button class="sp-it ${i % 2 ? "r" : ""}" data-prod="${p.id}" id="p-${p.id}" data-c="${p.cat}">
        <span class="sp-img ${p.cut ? "" : "card"}" style="--r:${rot[i % rot.length]}deg"><img src="${p.cut || p.img}" alt="${esc(p.name)}" loading="lazy"></span>
        <span class="sp-info"><b>${esc(p.name)}</b><span>${esc(L(p, "spec") || "")}</span>${p.sizes ? `<span>${T("Größen", "Sizes")} ${p.sizes.join(" · ")}</span>` : ""}
          <i class="kid sp-pr">${price(p)}</i><i class="kid sp-buy">${p.tt ? T("kaufen", "buy") : T("kommt bald", "coming soon")}</i></span>
      </button>${i === 1 ? menu("", "mid") : ""}`).join("")}
    </div>
  </section>`;
}
function openProduct(id) {
  const p = PRODUCTS.find(x => x.id === id), url = p.tt || "";
  sIn.innerHTML = `<div class="grab"></div><div class="sh-head"><h3 class="big">${esc(p.name)}</h3><button class="sh-x" data-close aria-label="${T("Schließen", "Close")}">×</button></div>
    <img class="pd-img" src="${p.img}" alt="${esc(p.name)}">
    <p class="pd-price">${p.sizePrice ? T("ab ", "from ") : ""}${eur(p.price)}</p>
    <p class="pd-d">${esc(L(p, "d"))}</p>
    ${p.sizes ? `<p class="pd-l">${T("Größen", "Sizes")}: ${p.sizes.join(" · ")}</p>` : ""}
    ${url ? `<button class="btn block" id="ttBuy">${T("Kaufen", "Buy")} →</button><p class="pd-l muted">${T("Größe, Anzahl und Lieferadresse wählst du im nächsten Schritt.", "Choose size, quantity and delivery address in the next step.")}</p>`
          : `<button class="btn block" disabled>${T("Kommt bald", "Coming soon")}</button>`}`;
  sIn.querySelector("[data-close]").onclick = closeSheet;
  if (url) $("ttBuy").onclick = () => openTT(url, p.name);
  openSheet();
}
/* ================= Event-Seite (im Stil des Events) ================= */
async function pageEvent(ev) {
  if (!ev) return `<section class="wrap sec"><p class="k">${T("Event nicht gefunden.", "Event not found.")}</p></section>`;
  const past = S.isPast(ev);
  const anyOn = ev.tickets.some(t => t.status === "on_sale") && !past;
  const tickets = ev.tickets.filter(t => t.status !== "hidden").map(t => {
    const on = t.status === "on_sale" && !past;
    return `<div class="tk ${on ? "" : "off"}">
      <div class="nm"><b>${esc(L(t, "name"))}</b><small>${esc(L(t, "note") || "")}</small></div>
      <span class="pr">${eur(t.price)}</span>
      ${on ? "" : `<span class="pill line">${t.status === "soon" ? T("Bald", "Soon") : T("Ausverkauft", "Sold out")}</span>`}
    </div>`;
  }).join("");
  return `
  <section class="wrap evhero">
    <a class="k back" href="#/">← ${past ? "Past Events" : T("Alle Events", "All events")}</a>
    <h1 class="xl evh-t"><span data-fit="1">${esc(ev.name || "ZWO " + ev.title)}</span></h1>
    <div class="evh-row">
      <div class="xl evh-d">${dmy(ev.date)}</div>
      <p class="hand evh-q">${esc(ev.quote || "")}</p>
    </div>
    <div class="evh-facts">
      <div><span>${wd(ev.date)}</span><b>${esc(L(ev, "subtitle"))}</b></div>
      <div><span>${T("Zeit", "Time")}</span><b>${esc(ev.doors)} – ${esc(ev.end)}</b></div>
      <div><a href="${esc(ev.maps)}" target="_blank" rel="noopener"><span>${esc(ev.venue)}</span><b>${esc(ev.city)} ↗</b></a></div>
      <div><span>${T("Alter", "Age")}</span><b>${ev.age}+</b></div>
    </div>
  </section>

  <section class="wrap evbody">
    <div class="col">
      <h2 class="xl h2">Line-up</h2>
      <div class="lu">${ev.lineup.map(l => `<div class="card">
          ${l.image ? `<div class="pic"><img src="${l.image}" alt="${esc(l.name)}"></div>` : `<div class="zwo-pic"></div>`}
          <div class="txt"><p class="label">${esc(l.role)}</p><b class="big">${esc(l.name)}</b>${l.time ? `<p class="lt">Playtime ${esc(l.time)}</p>` : ""}${l.genres ? `<p class="lt muted">${esc(l.genres)}</p>` : ""}</div>
        </div>`).join("")}</div>
      <h2 class="xl h2">Infos</h2>
      <section class="card"><ul class="rules">${(L(ev, "rules") || []).map(r => `<li>${esc(r)}</li>`).join("")}</ul></section>
    </div>
    <div class="col side">
      ${past ? "" : `<h2 class="xl h2">Tickets</h2>
      <section class="card" id="tix">${tickets}${anyOn ? (ev.tt ? `<button class="btn block tt-go" id="ttBuy">${T("Tickets kaufen", "Buy tickets")} →</button>` : `<p class="fee-note">${T("Ticketverkauf startet bald.", "Ticket sales start soon.")}</p>`) : ""}
        ${anyOn ? "" : `<div class="soon-box"><span class="pill">Next</span><div class="big">Phase 3</div><img src="tanz.webp" alt=""><div class="hand">soon</div></div>`}
      </section>`}
    </div>
  </section>

  <section class="wrap sec">
    <h2 class="xl h2">${T("Fotos", "Photos")}</h2>
    ${ev.photos && ev.photos.length ? photoGrid(ev) : `<section class="card">${photoGrid(ev)}</section>`}
  </section>`;
}
function photoGrid(ev) {
  if (!ev.photos || !ev.photos.length) return `<div class="empty"><div class="hand">${T("Fotos kommen nach der Party", "Photos coming after the party")}</div><p class="muted">${T(`Schau nach dem ${dmy(ev.date)} wieder vorbei.`, `Check back after ${dmy(ev.date)}.`)}</p></div>`;
  return carousel(ev.photos.map((p, i) => ({ img: p, photo: i, k: `${String(i + 1).padStart(2, "0")} / ${String(ev.photos.length).padStart(2, "0")}`, label: T("Foto", "Photo") + " " + (i + 1) })), { photos: ev.photos, color: "#0b0b0b" });
}

/* ================= Kaufen ================= */
function hideBuy() { $("buybar").classList.remove("show"); }
async function bind(parts) {
  setTimeout(paintBunt, 0);
  const f = $("nlForm");
  if (f) f.addEventListener("submit", async e => { e.preventDefault(); const m = $("nlMail").value.trim(); await S.subscribe(m); f.innerHTML = `<p style="font-weight:700">${T("Fast geschafft! Bestätige noch die Mail an", "Almost done! Confirm the mail sent to")} ${esc(m)}. <span style="opacity:.6">(${T("Demo: sofort eingetragen", "demo: signed up right away")})</span></p>`; SFX.yay(); });
  if (parts[0] === "radio") bindRadio();
  if ($("npPlay")) { $("npPlay").onclick = () => toggleRadio(); npUI(); }
  if (parts[0] === "shop") {
    document.querySelectorAll("[data-prod]").forEach(b => b.onclick = () => openProduct(b.dataset.prod));
    document.querySelectorAll("[data-cat]").forEach(a => a.onclick = e => { e.preventDefault(); const c = a.dataset.cat, el = document.querySelector(`.sp-hero[data-prod] , [data-c="${c}"]`);
      const t = PRODUCTS.find(p => p.cat === c), tgt = t && (document.getElementById("p-" + t.id) || document.querySelector(".sp-hero"));
      document.querySelectorAll(".sp-menu a").forEach(x => x.classList.toggle("on", x.dataset.cat === c));
      if (tgt) tgt.scrollIntoView({ behavior: "smooth", block: "center" }); });
  }
  if (parts[0] === "e" && $("ttBuy")) { const ev = await S.getEvent(parts[1]); $("ttBuy").onclick = () => openTT(ev.tt, "Tickets"); }
  initCarousels(); if (!crRAF) crRAF = requestAnimationFrame(crTick);
  document.querySelectorAll(".cdsp").forEach(a => a.addEventListener("click", e => { e.preventDefault(); openCD(a); }));
  document.querySelectorAll(".tcard").forEach(a => a.addEventListener("click", e => { e.preventDefault(); const r = a.querySelector(".tc-img").getBoundingClientRect(); revealTo(a.dataset.color, r.left + r.width / 2, r.top + r.height / 2, () => { location.hash = a.getAttribute("href"); }); }));
  document.querySelectorAll('a[href="#nl"]:not(*)').forEach(a => a.addEventListener("click", e => { e.preventDefault(); $("nl").scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => $("nlMail") && $("nlMail").focus({ preventScroll: true }), 700); }));
  mountLogo();
}
/* ---------- Kasse (Ticket Tailor) ---------- */
const TT_FRAME = /github\.io$|zwo|localhost|127\.0\.0\.1/.test(location.hostname);
function ttUrl(u) { return u + (u.includes("?") ? "&" : "?") + "ref=website_widget"; }
function openTT(url, title) {
  if (!url) { toast(T("Kommt bald", "Coming soon")); SFX.down(); return; }
  if (!TT_FRAME) { window.open(url, "_blank", "noopener"); return; }
  sIn.innerHTML = `<div class="grab"></div><div class="sh-head"><h3 class="big">${esc(title)}</h3><button class="sh-x" data-close aria-label="${T("Schließen", "Close")}">×</button></div>
    <div class="ttwrap"><iframe class="ttframe" src="${esc(ttUrl(url))}" title="${T("Kasse", "Checkout")}" allow="payment *"></iframe></div>
    <a class="tt-alt" href="${esc(url)}" target="_blank" rel="noopener">${T("Kasse lädt nicht? In neuem Tab öffnen", "Checkout not loading? Open in a new tab")} ↗</a>`;
  sIn.querySelector("[data-close]").onclick = closeSheet;
  sheet.classList.add("tt"); sheet.scrollTop = 0; openSheet();
}
const sheet = $("sheet"), sheetBg = $("sheetBg"), sIn = $("sheetIn");
function openSheet() { sheet.classList.add("show"); sheetBg.classList.add("show"); document.body.style.overflow = "hidden"; SFX.up(); }
function closeSheet() { sheet.classList.remove("show", "tt"); sheetBg.classList.remove("show"); document.body.style.overflow = ""; }
sheetBg.addEventListener("click", () => { if (!sheet.dataset.busy) closeSheet(); });
/* ---------- Fotos groß ---------- */
let LB = [], LI = 0;
function openLb(list, i) { LB = list; LI = i; $("lbImg").src = LB[LI]; $("lb").classList.add("show"); }
$("lbX").onclick = () => $("lb").classList.remove("show");
$("lbP").onclick = e => { e.stopPropagation(); LI = (LI - 1 + LB.length) % LB.length; $("lbImg").src = LB[LI]; };
$("lbN").onclick = e => { e.stopPropagation(); LI = (LI + 1) % LB.length; $("lbImg").src = LB[LI]; };
$("lb").addEventListener("click", e => { if (e.target.id === "lb") $("lb").classList.remove("show"); });
let tx = null; $("lb").addEventListener("touchstart", e => tx = e.touches[0].clientX, { passive: true });
$("lb").addEventListener("touchend", e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) (dx < 0 ? $("lbN") : $("lbP")).click(); tx = null; });

function updateBadge() { $("tBadge").hidden = true; }
$("cartBtn").addEventListener("click", e => { if (!SHOP_OPEN) { e.preventDefault(); return; } openBasket(); });
if (!SHOP_OPEN) {
  document.documentElement.classList.add("shop-closed");
  document.querySelectorAll('a[href="#/shop"]').forEach(a => { a.setAttribute("aria-disabled", "true"); a.tabIndex = -1; a.addEventListener("click", e => e.preventDefault()); });
  $("cartBtn").setAttribute("aria-disabled", "true"); $("cartBtn").tabIndex = -1;
}
function openBasket() {
  if (TT.store) { openTT(TT.store, T("Warenkorb", "Cart")); return; }
  sIn.innerHTML = `<div class="grab"></div><div class="sh-head"><h3 class="big">${T("Warenkorb", "Cart")}</h3><button class="sh-x" data-close aria-label="${T("Schließen", "Close")}">×</button></div>
    <div class="empty"><div class="hand">${T("Noch leer", "Still empty")}</div><p class="muted">${T("Tickets findest du bei den Events, Shirts & Co. im Shop.", "Find tickets at the events, shirts & more in the shop.")}</p></div>
    <a class="btn block" href="#/shop" data-close>${T("Zum Shop", "To the shop")} →</a>`;
  sIn.querySelectorAll("[data-close]").forEach(x => x.addEventListener("click", closeSheet));
  openSheet();
}

/* ---------- Karten-Karussell (endlos, zum Ziehen, Karten neigen sich) ---------- */
function pastItem(ev) {
  return { img: ev.cover, href: `#/e/${ev.id}`, color: ev.style === "riso-green" ? "#28965a" : "#0b0b0b", k: dmy(ev.date), title: ev.name || "ZWO " + ev.title, sub: ev.city, pill: ev.photos && ev.photos.length ? T("Fotos", "Photos") : L(ev, "subtitle"), label: (ev.name || ev.title) + " " + dmy(ev.date) };
}
function carousel(items, opt = {}) {
  return `<div class="cr" data-cr ${opt.photos ? `data-photos='${esc(JSON.stringify(opt.photos))}'` : ""} data-color="${opt.color || ""}">
    <div class="cr-track">${items.map((it, i) => `<button class="cr-it ${it.photo != null ? "ph" : ""}" data-i="${i}" ${it.href ? `data-href="${it.href}"` : ""} data-color="${it.color || opt.color || "#0b0b0b"}" aria-label="${esc(it.label || it.title || "")}">
      <div class="cr-img"><img src="${esc(it.img)}" alt="" loading="lazy" draggable="false"></div>
      ${it.title ? `<div class="cr-cap"><span class="cr-k">${esc(it.k)}</span><b class="kid">${esc(it.title)}</b><span class="cr-s kid">${esc(it.sub || "")}</span>${it.pill ? `<em class="cr-pill">${esc(it.pill)}</em>` : ""}</div>` : `<div class="cr-cap"><span class="cr-k">${esc(it.k)}</span></div>`}
    </button>`).join("")}</div>
    <div class="cr-bar"><i class="cr-dot"></i>${items.map(() => "<b></b>").join("")}</div>
  </div>`;
}
const CRS = [];
function initCarousels() {
  CRS.length = 0;
  document.querySelectorAll("[data-cr]").forEach(root => {
    const track = root.querySelector(".cr-track"); let its = [...track.children];
    const st = { x: 0, v: 0, drag: false, moved: 0, root, track, its, loop: false, sp: 0, L: 0, idle: 0 };
    function measure() {
      const w = its[0].offsetWidth, gap = parseFloat(getComputedStyle(track).columnGap) || 24;
      st.sp = w + gap; st.L = its.length * st.sp;
      const W = root.clientWidth;
      st.loop = its.length > 1 && its.length * st.sp >= W * .9;
      if (st.loop && st.L < W + st.sp * 2) {      // zu wenige Karten: auffüllen, damit es endlos läuft
        const orig = its.slice(0, +root.dataset.n || its.length); root.dataset.n = orig.length;
        while (its.length * st.sp < W + st.sp * 2) orig.forEach(o => { const c = o.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.tabIndex = -1; track.appendChild(c); its.push(c); });
        st.its = its; st.L = its.length * st.sp;
      }
      root.classList.toggle("static", !st.loop);
      if (!st.loop) its.forEach(el => el.style.transform = "");
    }
    measure(); st.measure = measure;
    let px0 = 0, x0 = 0, lastX = 0, lastT = 0;
    root.addEventListener("pointerdown", e => { if (!st.loop) return; st.drag = true; st.moved = 0; px0 = lastX = e.clientX; x0 = st.x; lastT = performance.now(); st.pid = e.pointerId; });
    root.addEventListener("pointermove", e => { if (!st.drag) return; const now = performance.now(); st.x = x0 + (e.clientX - px0); st.moved = Math.max(st.moved, Math.abs(e.clientX - px0)); if (st.moved > 6 && !root.classList.contains("dragging")) { try { root.setPointerCapture(st.pid); } catch (_) {} root.classList.add("dragging"); } st.v = (e.clientX - lastX) / Math.max(1, now - lastT) * 16; lastX = e.clientX; lastT = now; st.idle = 0; });
    const up = () => { st.drag = false; root.classList.remove("dragging"); };
    root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
    root.addEventListener("wheel", e => { if (!st.loop || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); st.v -= e.deltaX * .12; st.idle = 0; }, { passive: false });
    root.addEventListener("click", e => {
      const it = e.target.closest(".cr-it"); if (!it) return;
      if (st.moved > 6) { e.preventDefault(); e.stopPropagation(); st.moved = 0; return; }
      const r = it.getBoundingClientRect();
      if (it.dataset.href) revealTo(it.dataset.color, r.left + r.width / 2, r.top + r.height / 2, () => { location.hash = it.dataset.href; });
      else if (root.dataset.photos) { const list = JSON.parse(root.dataset.photos), n = list.length; revealTo("#080808", r.left + r.width / 2, r.top + r.height / 2, () => openLb(list, +it.dataset.i % n)); }
    }, true);
    CRS.push(st);
  });
}
let crRAF = 0;
function crTick() {
  CRS.forEach(st => {
    if (!st.loop || !st.root.isConnected) return;
    if (!st.drag) { st.x += st.v; st.v *= .94; st.idle++; if (Math.abs(st.v) < .45 && st.idle > 40) st.v += (-.45 - st.v) * .02; }
    const L = st.L, sp = st.sp;
    const tilt = Math.max(-9, Math.min(9, st.v * .55)), lift = Math.min(16, Math.abs(st.v) * 1.2);
    st.its.forEach((el, i) => {
      const p = (((i * sp + st.x) % L) + L) % L - sp;
      const sgn = i % 2 ? 1 : -1;
      el.style.transform = `translate3d(${p - i * sp}px,${(sgn * lift).toFixed(1)}px,0) rotate(${(tilt * (i % 2 ? 1 : -.7)).toFixed(2)}deg)`;
    });
    const n = +st.root.dataset.n || st.its.length, frac = ((((-st.x) % (n * sp)) + n * sp) % (n * sp)) / (n * sp);
    const dot = st.root.querySelector(".cr-dot"); if (dot) dot.style.left = (frac * 100).toFixed(2) + "%";
  });
  crRAF = requestAnimationFrame(crTick);
}
addEventListener("resize", () => CRS.forEach(st => st.measure()));
function revealTo(color, x, y, then) {
  const o = document.createElement("div"); o.className = "reveal"; o.style.background = color; o.style.setProperty("--x", x + "px"); o.style.setProperty("--y", y + "px");
  document.body.appendChild(o); SFX.up();
  requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("go")));
  setTimeout(() => { then(); setTimeout(() => { o.classList.add("out"); setTimeout(() => o.remove(), 400); }, 120); }, 620);
}

route();
