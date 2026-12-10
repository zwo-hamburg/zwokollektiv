/* ==================================================================
   ZWO App 2.0 – Admin-Bereich (Demo)
   Später: Login über Supabase Auth, Daten live aus der Datenbank.
   ================================================================== */
import * as S from "./store.js";

const $ = id => document.getElementById(id);
const app = $("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = n => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
const dmy = iso => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${d}.${m}.${y}`; };
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2400); }
try { const t = localStorage.getItem("zwoTheme"); if (t && t !== "gruen") document.documentElement.dataset.theme = t; } catch (e) {}

let TAB = "dash", EV = null, EVENTS = [];

/* ---------- Login (Demo) ---------- */
function login() {
  app.innerHTML = `<div class="login"><div class="lg"></div><h2 class="big" style="font-size:42px">Admin</h2>
    <form id="lf"><label class="field" style="text-align:left"><span>E-Mail</span><input type="email" value="zwokollektiv@gmail.com"></label>
    <label class="field" style="text-align:left"><span>Passwort</span><input type="password" id="pw" placeholder="Demo: zwo"></label>
    <button class="btn block">Einloggen</button></form>
    <p class="hint">Demo: Passwort „zwo“. In der echten Version loggt ihr euch mit eurer E-Mail ein (Supabase).</p></div>`;
  $("lf").addEventListener("submit", e => { e.preventDefault(); if ($("pw").value.trim().toLowerCase() !== "zwo") { toast("Falsches Passwort (Demo: zwo)"); return; } sessionStorage.setItem("zwoAdmin", 1); start(); });
}

async function start() {
  EVENTS = await S.getEvents();
  EV = EV || (EVENTS.find(e => !S.isPast(e)) || EVENTS[EVENTS.length - 1]).id;
  render();
}
function shell(body) {
  const tabs = [["dash", "Übersicht"], ["guests", "Gäste"], ["scan", "Einlass"], ["events", "Events & Tickets"], ["news", "Newsletter"]];
  app.innerHTML = `<header class="ahead pat"><div class="ahead-in"><h1 class="big">ZWO Admin</h1><a href="index.html">← zur Website</a><a href="#" id="lo">Abmelden</a></div>
    <nav class="atabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${TAB === k ? "on" : ""}">${l}</button>`).join("")}</nav></header>
    <div class="wrap">${body}</div>`;
  app.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { stopCam(); TAB = b.dataset.tab; render(); });
  $("lo").onclick = e => { e.preventDefault(); sessionStorage.removeItem("zwoAdmin"); stopCam(); login(); };
}
function evPicker() {
  return `<select id="evSel" class="search" style="max-width:320px">${EVENTS.map(e => `<option value="${e.id}" ${e.id === EV ? "selected" : ""}>${dmy(e.date)} · ${esc(e.title)}</option>`).join("")}</select>`;
}
function bindPicker() { const s = $("evSel"); if (s) s.onchange = () => { EV = s.value; render(); }; }

async function render() {
  EVENTS = await S.getEvents();
  const ev = EVENTS.find(e => e.id === EV);
  if (TAB === "dash") dash(ev);
  if (TAB === "guests") guests(ev);
  if (TAB === "scan") scan(ev);
  if (TAB === "events") events(ev);
  if (TAB === "news") news();
  bindPicker();
}

/* ---------- Übersicht ---------- */
function dash(ev) {
  const st = S.stats(ev);
  const cap = ev.capacity || 0;
  const days = Object.entries(st.days).sort(([a], [b]) => a.localeCompare(b));
  const max = Math.max(1, ...days.map(([, n]) => n));
  const recent = S.orders(ev.id).slice().sort((a, b) => b.created.localeCompare(a.created)).slice(0, 8);
  shell(`<div class="row">${evPicker()}</div>
    <div class="kpis">
      <div class="kpi"><span>Tickets verkauft</span><b>${st.n}</b><small>von ${cap} Plätzen</small></div>
      <div class="kpi"><span>Einnahmen (brutto)</span><b>${eur(st.gross)}</b><small>inkl. ${eur(st.fees)} Servicegebühr</small></div>
      <div class="kpi"><span>Eingecheckt</span><b>${st.inside}</b><small>von ${st.n} Gästen</small></div>
      <div class="kpi"><span>Bestellungen</span><b>${S.orders(ev.id).filter(o => o.status === "paid").length}</b><small>${S.orders(ev.id).filter(o => o.status === "refunded").length} erstattet</small></div>
    </div>
    <div class="panel"><h3>Nach Ticketart</h3>${Object.values(st.per).map(p => `<div class="bar"><span>${esc(p.name)}</span><i><em style="width:${Math.round(100 * p.n / Math.max(1, st.n))}%"></em></i><b>${p.n} · ${eur(p.sum)}</b></div>`).join("")}</div>
    <div class="panel"><h3>Verkäufe pro Tag</h3><div class="chart">${days.map(([d, n]) => `<i style="height:${Math.round(100 * n / max)}%" data-t="${dmy(d)}: ${n}"></i>`).join("")}</div>
      <p style="font-size:12px;opacity:.6;margin-top:6px">${days.length ? dmy(days[0][0]) + " – " + dmy(days[days.length - 1][0]) : ""}</p></div>
    <div class="panel"><h3>Letzte Bestellungen</h3><table><tr><th>Zeit</th><th>Käufer</th><th>Tickets</th><th style="text-align:right">Summe</th></tr>
      ${recent.map(o => `<tr class="${o.status === "refunded" ? "ref" : ""}"><td>${dmy(o.created)}</td><td>${esc(o.tickets[0]?.name)}<br><small style="opacity:.6">${esc(o.email)}</small></td><td>${o.tickets.length} × ${esc(o.tickets[0]?.type)}</td><td style="text-align:right">${eur(o.total)}</td></tr>`).join("")}</table></div>`);
}

/* ---------- Gäste ---------- */
function guests(ev, q = "") {
  const rows = [];
  S.orders(ev.id).forEach(o => o.tickets.forEach(t => rows.push({ ...t, order: o })));
  rows.sort((a, b) => (a.name.split(" ").pop() || "").localeCompare(b.name.split(" ").pop() || ""));
  shell(`<div class="row">${evPicker()}<button class="sbtn dark" id="csv">Liste als CSV</button></div>
    <input class="search" id="q" placeholder="Name, E-Mail oder Code suchen …" value="${esc(q)}" autocomplete="off">
    <div class="panel" style="margin-top:12px;overflow-x:auto"><table id="gt"></table></div>`);
  const draw = () => {
    const s = $("q").value.trim().toLowerCase();
    const f = rows.filter(r => !s || r.name.toLowerCase().includes(s) || r.order.email.includes(s) || r.code.toLowerCase().includes(s));
    $("gt").innerHTML = `<tr><th>Name</th><th>Ticket</th><th>Status</th><th></th></tr>` + f.slice(0, 400).map(r => `<tr class="${r.order.status === "refunded" ? "ref" : ""}">
      <td><b>${esc(r.name)}</b><br><small style="opacity:.6">${esc(r.order.email)} · ${esc(r.code)}</small></td><td>${esc(r.type)}</td>
      <td>${r.checkedIn ? `<span class="tag in">drin ${new Date(r.checkedIn).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span>` : `<span class="tag">offen</span>`}</td>
      <td style="text-align:right;white-space:nowrap">${r.order.status === "paid" ? `<button class="sbtn ${r.checkedIn ? "" : "dark"}" data-ci="${r.code}" data-undo="${r.checkedIn ? 1 : ""}">${r.checkedIn ? "Rückgängig" : "Einchecken"}</button> <button class="sbtn red" data-rf="${r.order.id}">Erstatten</button>` : `<span class="tag">erstattet</span>`}</td></tr>`).join("") +
      `<tr><td colspan="4" style="opacity:.6;font-size:12px">${f.length} von ${rows.length} Tickets</td></tr>`;
    $("gt").querySelectorAll("[data-ci]").forEach(b => b.onclick = () => { const r = S.checkIn(b.dataset.ci, !!b.dataset.undo); toast(r.ok ? (b.dataset.undo ? "Rückgängig gemacht" : "Eingecheckt ✓") : r.reason); guests(ev, $("q").value); });
    $("gt").querySelectorAll("[data-rf]").forEach(b => b.onclick = () => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Wirklich? Nochmal tippen"; setTimeout(() => { delete b.dataset.sure; b.textContent = "Erstatten"; }, 3000); return; }
      S.refund(b.dataset.rf); toast("Erstattet (Demo – echt: Geld geht über Stripe zurück)"); guests(ev, $("q").value); });
  };
  $("q").oninput = draw; draw();
  $("csv").onclick = () => {
    const lines = [["Name", "Ticket", "Code", "E-Mail", "Bestellung", "Status", "Eingecheckt"]].concat(rows.map(r => [r.name, r.type, r.code, r.order.email, r.order.id, r.order.status, r.checkedIn || ""]));
    const csv = "﻿" + lines.map(l => l.map(x => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `gaesteliste-${ev.id}.csv`; a.click();
  };
}

/* ---------- Einlass (Scanner) ---------- */
let STREAM = null, RAF = 0, LAST = "", LAST_T = 0;
function stopCam() { cancelAnimationFrame(RAF); if (STREAM) STREAM.getTracks().forEach(t => t.stop()); STREAM = null; }
function beep(ok) { try { const c = new (window.AudioContext || window.webkitAudioContext)(); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = ok ? 880 : 220; o.type = ok ? "sine" : "square"; g.gain.value = .15; o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + (ok ? .15 : .4)); } catch (e) {} if (navigator.vibrate) navigator.vibrate(ok ? 60 : [80, 60, 80]); }
function scan(ev) {
  const st = S.stats(ev);
  shell(`<div class="row">${evPicker()}<span class="tag in" id="cnt">${st.inside} / ${st.n} drin</span></div>
    <div class="scan">
      <div><div class="cam" id="cam"><div><p style="font-weight:700;margin-bottom:12px">Kamera für den Einlass</p><button class="btn" id="go" style="background:#fff;color:#111">Kamera starten</button></div></div>
        <form id="man" class="row" style="margin-top:10px"><input class="search grow" id="code" placeholder="oder Code eintippen: ZWO-XXXXXXXX" autocapitalize="characters"><button class="btn">Prüfen</button></form></div>
      <div><div class="res" id="res"><p style="opacity:.9">Bereit. QR-Code vom Ticket vor die Kamera halten.</p></div>
        <div class="panel" style="margin-top:12px"><h3>Zuletzt</h3><div id="hist" style="font-size:14px;opacity:.85">–</div></div>
        <p style="font-size:12px;opacity:.6">Tipp Demo: Kauf auf der Website ein Ticket, öffne es unter „Tickets“ auf einem zweiten Handy und scanne den Code hier.</p></div>
    </div>`);
  const hist = [];
  function show(r) {
    const box = $("res"); box.className = "res " + (r.ok ? "ok" : "bad");
    box.innerHTML = r.ok ? `<div class="big">✓ Rein</div><b>${esc(r.t.name)}</b><p>${esc(r.t.type)}${r.t.typeId && r.t.typeId.startsWith("eb") ? " · Early Bird: Einlass bis 1:00" : ""}</p>`
                         : `<div class="big">✕ Stopp</div><b>${esc(r.reason)}</b>${r.t ? `<p>${esc(r.t.name)} · ${esc(r.t.type)}</p>` : ""}`;
    beep(r.ok);
    hist.unshift(`${new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} · ${r.ok ? "✓" : "✕"} ${esc(r.t ? r.t.name : "unbekannt")}${r.ok ? "" : " – " + esc(r.reason)}`);
    $("hist").innerHTML = hist.slice(0, 8).join("<br>");
    const s2 = S.stats(ev); $("cnt").textContent = `${s2.inside} / ${s2.n} drin`;
  }
  $("man").onsubmit = e => { e.preventDefault(); const c = $("code").value.trim(); if (c) { show(S.checkIn(c)); $("code").value = ""; } };
  $("go").onclick = async () => {
    try {
      STREAM = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const v = document.createElement("video"); v.setAttribute("playsinline", ""); v.muted = true; v.srcObject = STREAM; await v.play();
      const cam = $("cam"); cam.innerHTML = ""; cam.appendChild(v); const fr = document.createElement("div"); fr.className = "frame"; cam.appendChild(fr);
      const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
      const tick = () => {
        if (!STREAM) return;
        if (v.readyState === v.HAVE_ENOUGH_DATA) {
          const w = 480, h = Math.round(480 * v.videoHeight / v.videoWidth); c.width = w; c.height = h; x.drawImage(v, 0, 0, w, h);
          const q = window.jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
          if (q && q.data && (q.data !== LAST || Date.now() - LAST_T > 3000)) { LAST = q.data; LAST_T = Date.now(); show(S.checkIn(q.data.replace(/^.*\//, ""))); }
        }
        RAF = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) { toast("Kamera nicht erlaubt – Code eintippen geht immer."); }
  };
}

/* ---------- Events & Tickets ---------- */
function events(ev) {
  const t = ev.tickets;
  shell(`<div class="row">${evPicker()}<button class="sbtn dark" id="newEv">+ Neues Event</button></div>
    <div class="panel edit"><h3>Event</h3>
      <div class="grid2">
        <label class="field"><span>Datum</span><input type="date" id="f_date" value="${ev.date}"></label>
        <label class="field"><span>Name (nach dem Datum)</span><input id="f_title" value="${esc(ev.title)}"></label>
        <label class="field"><span>Untertitel</span><input id="f_sub" value="${esc(ev.subtitle)}"></label>
        <label class="field"><span>Ort</span><input id="f_venue" value="${esc(ev.venue)}"></label>
        <label class="field"><span>Einlass</span><input id="f_doors" value="${esc(ev.doors)}"></label>
        <label class="field"><span>Ende</span><input id="f_end" value="${esc(ev.end)}"></label>
        <label class="field"><span>Kapazität</span><input type="number" id="f_cap" value="${ev.capacity || 0}"></label>
        <label class="field"><span>Servicegebühr pro Ticket (€)</span><input type="number" step="0.05" id="f_fee" value="${ev.fee}"></label>
      </div></div>
    <div class="panel edit" style="overflow-x:auto"><h3>Ticketphasen</h3>
      <table><tr><th>Name</th><th>Hinweis</th><th>Preis €</th><th>Übrig</th><th>Status</th></tr>
      ${t.map((x, i) => `<tr><td><input data-k="name" data-i="${i}" value="${esc(x.name)}"></td><td><input data-k="note" data-i="${i}" value="${esc(x.note || "")}"></td>
        <td style="width:90px"><input type="number" data-k="price" data-i="${i}" value="${x.price}"></td><td style="width:90px"><input type="number" data-k="left" data-i="${i}" value="${x.left ?? ""}" placeholder="–"></td>
        <td style="width:150px"><select data-k="status" data-i="${i}">${[["on_sale", "Im Verkauf"], ["sold_out", "Ausverkauft"], ["soon", "Bald"], ["hidden", "Versteckt"]].map(([v, l]) => `<option value="${v}" ${x.status === v ? "selected" : ""}>${l}</option>`).join("")}</select></td></tr>`).join("")}
      </table><button class="sbtn" id="addT" style="margin-top:10px">+ Phase hinzufügen</button></div>
    <div class="panel"><h3>Fotos nach dem Event</h3><div class="ph" id="ph">${(ev.photos || []).map((p, i) => `<div><img src="${p}"><button data-del="${i}" aria-label="Löschen">×</button></div>`).join("")}</div>
      <label class="btn ghost" style="margin-top:10px">+ Fotos hochladen<input type="file" accept="image/*" multiple id="up" hidden></label>
      <p style="font-size:12px;opacity:.6;margin-top:8px">Demo: Fotos werden verkleinert und nur auf diesem Gerät gespeichert. Echt: Upload in euren Speicher, sofort auf der Website.</p></div>
    <button class="btn" id="save">Speichern &amp; live stellen</button>`);
  const draft = JSON.parse(JSON.stringify(ev));
  app.querySelectorAll("[data-k]").forEach(inp => inp.onchange = () => { const x = draft.tickets[+inp.dataset.i]; const k = inp.dataset.k; x[k] = (k === "price") ? +inp.value : (k === "left") ? (inp.value === "" ? undefined : +inp.value) : inp.value; });
  $("addT").onclick = () => { draft.tickets.push({ id: "t" + Date.now().toString(36), name: "Neue Phase", note: "", price: 20, status: "soon" }); saveDraft(); events(draft); };
  $("up").onchange = async e => { for (const f of e.target.files) draft.photos = [...(draft.photos || []), await shrink(f)]; saveDraft(); toast("Fotos hinzugefügt"); events(draft); };
  app.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { draft.photos.splice(+b.dataset.del, 1); saveDraft(); events(draft); });
  $("newEv").onclick = async () => { const id = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10); const ne = { ...JSON.parse(JSON.stringify(ev)), id, date: id, subtitle: "Neues Event", lineup: [{ name: "ZWO", role: "Hugo & Kurt", time: "" }], tickets: [{ id: "eb", name: "Early Bird", note: "", price: 12, status: "soon" }], photos: [] }; await S.saveEvent(ne); EV = id; toast("Event angelegt"); render(); };
  function saveDraft() {
    draft.date = $("f_date").value; draft.title = $("f_title").value; draft.subtitle = $("f_sub").value; draft.venue = $("f_venue").value;
    draft.doors = $("f_doors").value; draft.end = $("f_end").value; draft.capacity = +$("f_cap").value; draft.fee = +$("f_fee").value;
    try { S.saveEvent(draft); } catch (e) { toast("Speicher voll (Demo)"); }
  }
  $("save").onclick = () => { saveDraft(); toast("Gespeichert – auf der Website sichtbar"); };
}
function shrink(file) { return new Promise(res => { const img = new Image(); img.onload = () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = img.width * s; c.height = img.height * s; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .75)); }; img.src = URL.createObjectURL(file); }); }

/* ---------- Newsletter ---------- */
function news() {
  const subs = S.subscribers();
  shell(`<div class="kpis"><div class="kpi"><span>Auf der Liste</span><b>${subs.length}</b><small>bestätigte E-Mails</small></div>
      <div class="kpi"><span>Über Ticketkauf</span><b>${subs.filter(s => s.source === "Ticketkauf").length}</b><small>Rest über die Website</small></div></div>
    <div class="grid2">
      <div class="panel"><h3>Neue Mail schreiben</h3>
        <label class="field"><span>Betreff</span><input id="sub" value="Phase 3 ist live 🪩"></label>
        <label class="field"><span>Text</span><textarea id="txt" rows="8">Hey!

Die nächsten Tickets für die ZWO AFTERS am 31.12. sind ab jetzt im Verkauf. Wie immer gilt: wer zuerst kommt …

→ Tickets: zwo-hamburg.github.io

See you on the dancefloor
Hugo & Kurt</textarea></label>
        <button class="btn" id="send">An ${subs.length} Personen senden</button></div>
      <div class="panel"><h3>Vorschau</h3><div class="mail-prev" id="prev"></div><p style="font-size:12px;opacity:.6;margin-top:8px">Unten in jeder Mail steht automatisch ein Abmelde-Link.</p></div>
    </div>
    <div class="panel" style="overflow-x:auto"><h3>Liste</h3><table><tr><th>E-Mail</th><th>Quelle</th><th>Seit</th></tr>${subs.slice().reverse().map(s => `<tr><td>${esc(s.email)}</td><td>${esc(s.source)}</td><td>${dmy(s.created)}</td></tr>`).join("")}</table></div>`);
  const pv = () => $("prev").textContent = `Betreff: ${$("sub").value}\n\n${$("txt").value}\n\n—\nDu bekommst diese Mail, weil du auf der ZWO Liste stehst. Abmelden`;
  $("sub").oninput = pv; $("txt").oninput = pv; pv();
  $("send").onclick = () => toast(`Demo: würde jetzt an ${subs.length} Personen gehen`);
}

sessionStorage.getItem("zwoAdmin") ? start() : login();
