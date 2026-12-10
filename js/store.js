/* ==================================================================
   ZWO App 2.0 – Daten-Schicht
   ------------------------------------------------------------------
   DEMO-MODUS: Alles wird im Browser gespeichert (localStorage).
   Später werden genau diese Funktionen durch echte Aufrufe ersetzt:
   - Events / Tickets / Bestellungen  -> Supabase (Datenbank)
   - Bezahlen                          -> Stripe Embedded Checkout
   - Ticket-Mail                       -> Mail-Dienst (z. B. Resend)
   Der Rest der App muss dafür nicht geändert werden.
   ================================================================== */

export const DEMO = true;

const K = { ev: "zwo2.events", orders: "zwo2.orders", mine: "zwo2.mytickets", subs: "zwo2.subs", seed: "zwo2.seed3", now: "zwo2.now" };
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

let BASE = null;
async function base() {
  if (!BASE) BASE = await (await fetch("data/events.json", { cache: "no-store" })).json();
  return BASE;
}

/* ---------- Zeit (Demo: "Zeitreise" nach der Party möglich) ---------- */
export function now() { const t = load(K.now, null); return t ? new Date(t) : new Date(); }
export function setNow(iso) { iso ? save(K.now, iso) : localStorage.removeItem(K.now); }
export function isOver(ev) { return new Date(ev.date + "T23:59:00+01:00").getTime() + 7 * 3600e3 < now().getTime(); }

/* Vergangen = Datum vorbei ODER im Admin als "Past Event" markiert */
export function isPast(ev) { return !!ev.archived || isOver(ev); }

/* ---------- Events ---------- */
export async function getEvents() {
  const b = await base();
  const over = load(K.ev, {});
  const list = b.events.map(e => over[e.id] ? { ...e, ...over[e.id] } : e);
  Object.values(over).forEach(e => { if (!list.find(x => x.id === e.id)) list.push(e); });
  list.sort((a, b) => a.date.localeCompare(b.date));
  // Demo: Fotos für vergangene Events, wenn keine eingetragen sind
  
  return list;
}
export async function getEvent(id) { return (await getEvents()).find(e => e.id === id); }
export async function saveEvent(ev) { const over = load(K.ev, {}); over[ev.id] = ev; save(K.ev, over); }
export async function deleteEventOverride(id) { const over = load(K.ev, {}); delete over[id]; save(K.ev, over); }

/* ---------- Codes ---------- */
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function code(n = 8) { let s = ""; const a = new Uint32Array(n); crypto.getRandomValues(a); a.forEach(x => s += ABC[x % ABC.length]); return s; }

/* ---------- Kaufen ---------- */
export function priceOf(ev, items) {
  let n = 0, sum = 0;
  items.forEach(it => { const t = ev.tickets.find(x => x.id === it.ticketId); if (t) { n += it.qty; sum += it.qty * t.price; } });
  const fee = n * (ev.fee || 0);
  return { n, sub: sum, fee, total: sum + fee };
}

// DEMO: "bezahlt" sofort. Später: Stripe-Session erstellen, nach Zahlung legt der Server die Tickets an.
export async function createOrder({ eventId, items, email, names, newsletter }) {
  seed();
  const ev = await getEvent(eventId);
  await new Promise(r => setTimeout(r, 1200));
  const id = "B-" + code(6);
  const tickets = [];
  let k = 0;
  items.forEach(it => {
    const t = ev.tickets.find(x => x.id === it.ticketId);
    for (let i = 0; i < it.qty; i++) tickets.push({ code: "ZWO-" + code(8), type: t.name, typeId: t.id, price: t.price, name: names[k++] || "", event: ev.id, checkedIn: null });
  });
  const p = priceOf(ev, items);
  const order = { id, event: ev.id, email, created: new Date().toISOString(), total: p.total, fee: p.fee, status: "paid", tickets, demo: true };
  const orders = load(K.orders, []); orders.push(order); save(K.orders, orders);
  const mine = load(K.mine, []); tickets.forEach(t => mine.push(t.code)); save(K.mine, mine);
  // Kontingent runterzählen (Demo)
  const over = load(K.ev, {}); const e2 = over[ev.id] || JSON.parse(JSON.stringify(ev));
  items.forEach(it => { const t = e2.tickets.find(x => x.id === it.ticketId); if (t && typeof t.left === "number") { t.left = Math.max(0, t.left - it.qty); if (!t.left) t.status = "sold_out"; } });
  over[ev.id] = e2; save(K.ev, over);
  if (newsletter) await subscribe(email, "Ticketkauf");
  return order;
}

export async function getTicket(c) {
  for (const o of allOrders()) { const t = o.tickets.find(x => x.code === c); if (t) return { ...t, order: o.id, email: o.email, status: o.status }; }
  return null;
}
export async function myTickets() {
  const codes = load(K.mine, []); const out = [];
  for (const c of codes) { const t = await getTicket(c); if (t) out.push(t); }
  return out;
}

/* ---------- Newsletter (später mit Bestätigungs-Mail = Double-Opt-in) ---------- */
export async function subscribe(email, source = "Website") {
  const s = load(K.subs, []);
  if (!s.find(x => x.email.toLowerCase() === email.toLowerCase())) s.push({ email, source, created: new Date().toISOString(), confirmed: true });
  save(K.subs, s); return true;
}
export function subscribers() { seed(); return load(K.subs, []); }

/* ---------- Admin ---------- */
function allOrders() { seed(); return load(K.orders, []); }
export function orders(eventId) { return allOrders().filter(o => !eventId || o.event === eventId); }
export function refund(orderId) { const o = load(K.orders, []); const x = o.find(y => y.id === orderId); if (x) x.status = "refunded"; save(K.orders, o); }
export function checkIn(c, undo = false) {
  const o = load(K.orders, []);
  for (const ord of o) { const t = ord.tickets.find(x => x.code === c.trim().toUpperCase()); if (t) {
    if (ord.status !== "paid") return { ok: false, reason: "Bestellung erstattet", t };
    if (undo) { t.checkedIn = null; save(K.orders, o); return { ok: true, t }; }
    if (t.checkedIn) return { ok: false, reason: "Schon eingecheckt um " + new Date(t.checkedIn).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), t };
    t.checkedIn = new Date().toISOString(); save(K.orders, o); return { ok: true, t };
  } }
  return { ok: false, reason: "Ticket nicht gefunden" };
}
export function stats(ev) {
  const os = orders(ev.id).filter(o => o.status === "paid");
  const per = {}; ev.tickets.forEach(t => per[t.id] = { name: t.name, n: 0, sum: 0 });
  let n = 0, gross = 0, fees = 0, inside = 0;
  const days = {};
  os.forEach(o => { gross += o.total; fees += o.fee; const d = o.created.slice(0, 10); days[d] = (days[d] || 0) + o.tickets.length;
    o.tickets.forEach(t => { n++; if (t.checkedIn) inside++; if (per[t.typeId]) { per[t.typeId].n++; per[t.typeId].sum += t.price; } }); });
  return { n, gross, fees, inside, per, days };
}
export function resetDemo() { Object.values(K).forEach(k => localStorage.removeItem(k)); BASE = null; }

/* ---------- Beispieldaten (nur Demo, ausgedachte Namen) ---------- */
function seed() {
  if (load(K.seed, false)) return;
  const F = ["Lena","Paul","Mia","Jonas","Emma","Finn","Lea","Ben","Clara","Noah","Marie","Elias","Sophie","Luis","Hanna","Felix","Ida","Anton","Frieda","Theo","Mila","Jakob","Greta","Moritz","Lotta","Henri","Nele","Oskar","Paula","Leo"];
  const L = ["Albers","Brandt","Carstens","Dittmer","Ehlers","Fock","Gerdes","Hansen","Jessen","Kruse","Lorenzen","Meyer","Nissen","Petersen","Quast","Reimers","Schulz","Thomsen","Ulrich","Vogt","Wulff","Zander","Bock","Haase","Möller"];
  const r = (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })();
  const plan = [["eb1", "Early Bird", 10, 50, "2026-11-20"], ["n1", "Normales Ticket", 15, 200, "2026-11-21"], ["eb2", "Early Bird Phase 2", 14, 45, "2026-12-05"], ["n2", "Normales Phase 2", 18, 5, "2026-12-06"]];
  const out = [];
  plan.forEach(([id, name, price, count, start]) => {
    let left = count, day = new Date(start + "T12:00:00");
    while (left > 0) {
      const q = Math.min(left, r() < .75 ? 1 : r() < .7 ? 2 : 3);
      const fn = F[Math.floor(r() * F.length)], ln = L[Math.floor(r() * L.length)];
      const tickets = [];
      for (let i = 0; i < q; i++) tickets.push({ code: "ZWO-" + code(8), type: name, typeId: id, price, name: i ? F[Math.floor(r() * F.length)] + " " + L[Math.floor(r() * L.length)] : fn + " " + ln, event: "2026-12-31", checkedIn: null });
      out.push({ id: "B-" + code(6), event: "2026-12-31", email: (fn + "." + ln).toLowerCase().replace("ö", "oe") + "@beispiel.de", created: new Date(day.getTime() + r() * 86400e3 * (id === "n1" ? 9 : 2)).toISOString(), total: q * (price + 1.25), fee: q * 1.25, status: "paid", tickets, demo: true });
      left -= q;
    }
  });
  save(K.orders, out);
  save(K.subs, Array.from({ length: 64 }, (_, i) => ({ email: `fan${i + 1}@beispiel.de`, source: i % 3 ? "Website" : "Ticketkauf", created: new Date(Date.UTC(2026, 10, 15 + (i % 20))).toISOString(), confirmed: true })));
  save(K.seed, true);
}
