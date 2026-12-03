/* ===== Store settings (change here) ===== */
const STORE = {
  name: "BARBER STORE",          // store name: change when you have it
  whatsapp: "34672890115",       // WhatsApp number that receives orders (country code, no +)
  currency: "درهم",
};

const CATS = [
  { id: "all", label: "الكل" },
  { id: "coupe", label: "ماكينات الكوب" },
  { id: "finition", label: "ماكينات الفينيسيون" },
  { id: "rasoirs", label: "رازوارات و العناية" },
  { id: "sechoirs", label: "سيشوارات" },
];

const ORDER = ["coupe", "finition", "rasoirs", "sechoirs"];
const POWER = { "Sans fil": "بلا خيط", "Avec fil": "بالخيط", "Avec et sans fil": "بالخيط و بلا خيط" };
function darija(p) {
  const pw = POWER[p.power] ? ` ${POWER[p.power]}` : "";
  if (p.id === "tondeuse-3-en-1") return "ماكينة 3 ف 1 للنيف، الودنين و الحواجب";
  if (p.id === "combo") return "ماكينة الكوب + ماكينة الفينيسيون";
  if (p.cat === "sechoirs") return "سيشوار احترافي 1700–1900W";
  if (p.cat === "rasoirs") return `رازوار الفينيسيون${pw}`;
  if (p.cat === "finition") return `ماكينة الفينيسيون${pw}`;
  return `ماكينة الكوب${pw}`;
}
const P = (window.PRODUCTS || []).map((p, i) => ({ ...p, i, power: POWER[p.power] || "", desc: darija(p) }))
  .sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || b.i - a.i);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => `${Number(n).toLocaleString("fr-FR")} ${STORE.currency}`;
const waLink = (text) => `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`;
const full = (p) => `${p.name} – ${p.brand}${p.brand === "Wahl" ? " USA" : ""}`;

let cat = "all", query = "", current = null, qty = 1;
const CART_KEY = "barber_cart_v1";
let cart = [];
try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { cart = []; }
const saveCart = () => { localStorage.setItem(CART_KEY, JSON.stringify(cart)); renderCart(); };

/* store name + WhatsApp links */
document.querySelectorAll("[data-store-name]").forEach((e) => (e.textContent = STORE.name));
document.title = `${STORE.name} · معدات الحلاقة الاحترافية`;
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = waLink(`السلام ${STORE.name}، بغيت نعرف معلومات على السلعة ديالكم.`);
  a.target = "_blank"; a.rel = "noopener";
});
$("#year").textContent = new Date().getFullYear();

/* chips */
function renderChips() {
  $("#chips").innerHTML = CATS.map((c) => {
    const n = c.id === "all" ? P.length : P.filter((p) => p.cat === c.id).length;
    return `<button class="chip${c.id === cat ? " on" : ""}" data-cat="${c.id}">${c.label}<span>${n}</span></button>`;
  }).join("");
}
$("#chips").addEventListener("click", (e) => {
  const b = e.target.closest(".chip"); if (!b) return;
  cat = b.dataset.cat; renderChips(); renderGrid();
});

/* grid */
function visible() {
  const q = query.trim().toLowerCase();
  return P.filter((p) => (cat === "all" || p.cat === cat) &&
    (!q || `${p.name} ${p.brand} ${p.desc}`.toLowerCase().includes(q)));
}
function priceHtml(p) {
  return p.price ? `<span class="price">${money(p.price)}</span>` : `<span class="price ask">الثمن عند الطلب</span>`;
}
function renderGrid() {
  const list = visible();
  $("#resultCount").textContent = `${list.length} منتوج`;
  $("#empty").hidden = list.length > 0;
  $("#grid").innerHTML = list.map((p, i) => `
    <article class="card" data-id="${p.id}" style="animation-delay:${Math.min(i, 12) * 30}ms">
      <div class="card-img">
        <img src="${p.id}-sm.jpg" alt="${esc(p.name)}" loading="lazy" width="400" height="400">
        ${p.power ? `<span class="badge">${esc(p.power)}</span>` : ""}
      </div>
      <div class="card-body">
        <span class="card-brand latin">${esc(p.brand)}</span>
        <h3 class="card-name latin">${esc(p.name)}</h3>
        <p class="card-desc">${esc(p.desc)}</p>
        <div class="card-foot">${priceHtml(p)}<button class="add" data-add="${p.id}" aria-label="زيد">+</button></div>
      </div>
    </article>`).join("");
}
$("#grid").addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  if (add) { e.stopPropagation(); addToCart(add.dataset.add, 1); return; }
  const card = e.target.closest(".card"); if (card) openProduct(card.dataset.id);
});
let t;
$("#search").addEventListener("input", (e) => {
  clearTimeout(t);
  t = setTimeout(() => {
    query = e.target.value; renderGrid();
    if (query && window.scrollY < $("#shop").offsetTop - 120) $("#shop").scrollIntoView({ behavior: "smooth" });
  }, 150);
});

/* overlay / panels */
function openPanel(el) { $("#overlay").classList.add("on"); el.classList.add("on"); el.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
function closePanels() {
  document.querySelectorAll(".sheet.on,.cart.on").forEach((el) => { el.classList.remove("on"); el.setAttribute("aria-hidden", "true"); });
  $("#overlay").classList.remove("on"); document.body.style.overflow = "";
}
$("#overlay").addEventListener("click", closePanels);
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closePanels));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePanels(); });

/* product sheet */
function openProduct(id) {
  const p = P.find((x) => x.id === id); if (!p) return;
  current = p; qty = 1; $("#qVal").textContent = 1;
  $("#pdImg").src = `${p.id}.jpg`; $("#pdImg").alt = p.name;
  $("#pdBrand").textContent = p.brand === "Wahl" ? "Wahl USA" : p.brand;
  $("#pdName").textContent = p.name;
  $("#pdDesc").textContent = p.desc;
  $("#pdTags").innerHTML = [p.power, "أصلية", "مضمونة"].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("");
  $("#pdPrice").innerHTML = p.price ? money(p.price) : `<span class="ask">الثمن عند الطلب</span>`;
  $("#pdWa").href = waLink(`السلام، شحال الثمن ديال: ${full(p)}؟`);
  $("#pdWa").textContent = p.price ? "طلب ف واتساب" : "سول على الثمن ف واتساب";
  closePanels(); openPanel($("#productSheet"));
}
$("#qMinus").onclick = () => { qty = Math.max(1, qty - 1); $("#qVal").textContent = qty; };
$("#qPlus").onclick = () => { qty = Math.min(99, qty + 1); $("#qVal").textContent = qty; };
$("#pdAdd").onclick = () => { if (current) { addToCart(current.id, qty); closePanels(); } };

/* cart */
function addToCart(id, n) {
  const row = cart.find((r) => r.id === id);
  if (row) row.q = Math.min(99, row.q + n); else cart.push({ id, q: n });
  saveCart();
  const p = P.find((x) => x.id === id);
  toast(`✓ ${p ? p.name : "المنتوج"} تزاد للسلة`);
  const c = $("#cartCount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
}
function renderCart() {
  const rows = cart.map((r) => ({ ...r, p: P.find((x) => x.id === r.id) })).filter((r) => r.p);
  const n = rows.reduce((s, r) => s + r.q, 0);
  $("#cartCount").textContent = n; $("#cartCount").hidden = n === 0;
  $("#cartEmpty").hidden = rows.length > 0;
  $("#orderForm").hidden = rows.length === 0;
  $("#cartItems").innerHTML = rows.map((r) => `
    <div class="ci">
      <img src="${r.p.id}-sm.jpg" alt="">
      <div><b>${esc(r.p.name)}</b><small>${esc(r.p.brand)} · ${r.p.price ? money(r.p.price) : "الثمن عند الطلب"}</small></div>
      <div class="ci-q"><button data-dec="${r.id}" aria-label="نقص">−</button><span>${r.q}</span><button data-inc="${r.id}" aria-label="زيد">+</button></div>
    </div>`).join("");
  const priced = rows.every((r) => r.p.price);
  const total = rows.reduce((s, r) => s + (r.p.price || 0) * r.q, 0);
  $("#cartTotal").innerHTML = rows.length ? `<span>${n} منتوج</span><span>${priced ? money(total) : "الثمن كيتأكد ف واتساب"}</span>` : "";
}
$("#cartItems").addEventListener("click", (e) => {
  const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
  if (inc) { const r = cart.find((x) => x.id === inc.dataset.inc); if (r) r.q = Math.min(99, r.q + 1); }
  if (dec) { const r = cart.find((x) => x.id === dec.dataset.dec); if (r) { r.q--; if (r.q <= 0) cart = cart.filter((x) => x !== r); } }
  if (inc || dec) saveCart();
});
$("#cartBtn").onclick = () => { renderCart(); openPanel($("#cart")); };

$("#orderForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const rows = cart.map((r) => ({ ...r, p: P.find((x) => x.id === r.id) })).filter((r) => r.p);
  if (!rows.length) return;
  const lines = rows.map((r) => `• ${r.q} × ${full(r.p)}${r.p.price ? ` (${money(r.p.price)})` : ""}`);
  const msg = [
    `🛒 *طلب جديد – ${STORE.name}*`, "",
    ...lines, "",
    `👤 الاسم: ${f.get("name")}`,
    `📞 الهاتف: ${f.get("phone")}`,
    `🏙️ المدينة: ${f.get("city")}`,
    f.get("address") ? `📍 العنوان: ${f.get("address")}` : "",
    "", "💵 الخلاص عند الاستلام",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  window.open(waLink(msg), "_blank", "noopener");
  cart = []; saveCart(); e.target.reset(); closePanels();
  toast("✓ تصيفط الطلب ف واتساب");
});

function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2200);
}

renderChips(); renderGrid(); renderCart();
