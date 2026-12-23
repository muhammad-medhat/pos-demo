const seed = [
  ["حلق دائري ذهبي", "حلقان", 125, 60, 24, "♡"],
  ["عقد لؤلؤ", "عقود وسلاسل", 195, 100, 16, "◈"],
  ["خاتم فضي", "خواتم", 85, 35, 12, "◯"],
  ["إسورة بدلايات", "أساور", 150, 70, 8, "◇"],
  ["ربطة شعر ساتان", "إكسسوارات شعر", 35, 15, 42, "✿"],
  ["مشبك شعر", "إكسسوارات شعر", 55, 25, 3, "✿"],
  ["نظارة شمسية كلاسيكية", "إكسسوارات", 220, 120, 10, "◉"],
  ["حلق كريستال", "حلقان", 95, 40, 18, "✧"],
  ["سلسلة متعددة الطبقات", "عقود وسلاسل", 180, 85, 6, "◈"],
  ["إسورة خرز", "أساور", 75, 30, 4, "◇"],
  ["خاتم قابل للتعديل", "خواتم", 110, 45, 15, "◯"],
  ["حقيبة كتف صغيرة", "إكسسوارات", 350, 190, 7, "▱"],
];
const fresh = () => {
  const data = {
    products: seed.map((p, i) => ({
      id: i + 1,
      sku: "ACC-" + String(i + 1).padStart(3, "0"),
      name: p[0],
      category: p[1],
      price: p[2],
      cost: p[3],
      stock: p[4],
      symbol: p[5],
    })),
    sales: [],
    shop: "المبيعات",
    next: 1,
  };
  const orders = [
    [
      [1, 2],
      [2, 1],
    ],
    [
      [5, 3],
      [8, 1],
    ],
    [
      [4, 1],
      [3, 2],
    ],
    [
      [7, 1],
      [11, 1],
    ],
    [
      [1, 1],
      [9, 1],
    ],
  ];
  orders.forEach((order, i) => {
    const items = order.map(([id, qty]) => {
      const p = data.products.find((p) => p.id === id);
      p.stock -= qty;
      return { name: p.name, sku: p.sku, qty, price: p.price, cost: p.cost };
    });
    const subtotal = items.reduce((a, b) => a + b.qty * b.price, 0),
      discount = i === 0 ? 20 : 0,
      total = subtotal - discount,
      date = new Date();
    date.setMinutes(date.getMinutes() - (orders.length - 1 - i) * 17);
    data.sales.unshift({
      id: data.next++,
      date: date.toISOString(),
      shop: data.shop,
      items,
      subtotal,
      discount,
      total,
      payment: ["نقدي", "بطاقة بنكية", "نقدي", "محفظة إلكترونية", "نقدي"][i],
      received: total,
      change: 0,
    });
  });
  return data;
};
let db;
try {
  db = JSON.parse(localStorage.getItem("aura-pos-v1")) || fresh();
} catch {
  db = fresh();
}
const translations = {
  "Gold hoop earrings": "حلق دائري ذهبي",
  "Pearl necklace": "عقد لؤلؤ",
  "Silver band ring": "خاتم فضي",
  "Charm bracelet": "إسورة بدلايات",
  "Satin scrunchie": "ربطة شعر ساتان",
  "Claw hair clip": "مشبك شعر",
  "Classic sunglasses": "نظارة شمسية كلاسيكية",
  "Crystal studs": "حلق كريستال",
  "Layered chain": "سلسلة متعددة الطبقات",
  "Beaded bracelet": "إسورة خرز",
  "Adjustable ring": "خاتم قابل للتعديل",
  "Mini shoulder bag": "حقيبة كتف صغيرة",
  Earrings: "حلقان",
  Necklaces: "عقود وسلاسل",
  Rings: "خواتم",
  Bracelets: "أساور",
  "Hair accessories": "إكسسوارات شعر",
  "Aura Accessories": "بلانكو ستور",
  Accessories: "إكسسوارات",
  "New sale": "عملية بيع جديدة",
  Inventory: "المخزون",
  Cash: "نقدي",
  Card: "بطاقة بنكية",
  "Mobile wallet": "محفظة إلكترونية",
};
if (db.shop === "Aura Accessories") db.shop = "بلانكو ستور";
db.products.forEach((p) => {
  p.name = translations[p.name] || p.name;
  p.category = translations[p.category] || p.category;
});
db.sales.forEach((s) => {
  if (s.shop === "Aura Accessories") s.shop = "بلانكو ستور";
  s.payment = translations[s.payment] || s.payment;
  s.items.forEach((i) => (i.name = translations[i.name] || i.name));
});
let page = "pos",
  cart = {},
  query = "",
  cat = "كل المنتجات",
  invQuery = "",
  lowOnly = false,
  discount = 0,
  payment = "نقدي",
  toastTimer,
  storageWorks = true;
const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  fmt = (n) =>
    Number(n).toLocaleString("ar-EG-u-nu-latn", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " ج.م",
  round = (n) => Math.round(n * 100) / 100;
function save() {
  try {
    localStorage.setItem("aura-pos-v1", JSON.stringify(db));
  } catch {
    storageWorks = false;
    notify("التخزين غير متاح. التغييرات مؤقتة.");
  }
}
function notify(text) {
  $("toast").textContent = text;
  $("toast").style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").style.display = "none"), 3200);
}
const nav = [
  ["pos", "▦", "عملية بيع جديدة"],
  ["inventory", "▤", "المخزون"],
  ["sales", "▥", "الفواتير"],
  ["reports", "▥", "التقارير"],
  ["settings", "⚙", "الإعدادات"],
];
function go(p) {
  page = p;
  render();
}
function render() {
  const focus = document.activeElement?.id;
  let selection;
  try {
    selection = document.activeElement.selectionStart;
  } catch {}
  $("app").innerHTML =
    '<div class="shell"><aside><div class="brand"><div class="brand-mark">أ.</div><div><strong>بلانكو ستور</strong><small>إدارة المحل</small></div></div><nav>' +
    nav
      .map(
        ([id, icon, label]) =>
          '<button class="' +
          (page === id ? "active" : "") +
          '" onclick="go(\'' +
          id +
          '\')"><span class="navicon">' +
          icon +
          "</span>" +
          label +
          "</button>",
      )
      .join("") +
    '</nav><div class="asidefoot"><strong>' +
    esc(db.shop) +
    '</strong>نسخة تجريبية · صاحب المحل</div></aside><div><header class="top"><strong>' +
    nav.find((n) => n[0] === page)[2] +
    '</strong><span class="demo"><span class="dot"></span> نسخة تجريبية · ' +
    new Date().toLocaleDateString("ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }) +
    '</span></header><main class="main">' +
    {
      pos: posPage,
      inventory: inventoryPage,
      sales: salesPage,
      reports: reportsPage,
      settings: settingsPage,
    }[page]() +
    "</main></div></div>";
  if (focus && $(focus)) {
    let el = $(focus);
    el.focus();
    try {
      el.setSelectionRange(selection, selection);
    } catch {}
  }
}
function heading(t, d, action = "") {
  return (
    '<div class="heading"><div><h1>' +
    t +
    "</h1><p>" +
    d +
    "</p></div>" +
    action +
    "</div>"
  );
}
function categories() {
  return [...new Set(db.products.map((p) => p.category))];
}
function available(p) {
  return p.stock - (cart[p.id] || 0);
}
function add(id, amount = 1) {
  const p = db.products.find((p) => p.id === id);
  if (!p) return;
  const n = (cart[id] || 0) + amount;
  if (n > p.stock) {
    notify("الكمية المتاحة غير كافية.");
    return;
  }
  if (n <= 0) delete cart[id];
  else cart[id] = n;
  discount = Math.min(discount, subtotal());
  render();
}
function subtotal() {
  return round(
    Object.entries(cart).reduce(
      (s, [id, n]) => s + (db.products.find((p) => p.id == id)?.price || 0) * n,
      0,
    ),
  );
}
function total() {
  return round(Math.max(0, subtotal() - Math.min(discount, subtotal())));
}
function posPage() {
  const ps = db.products.filter(
    (p) =>
      (cat === "كل المنتجات" || cat === p.category) &&
      (p.name + " " + p.sku + " " + p.category)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  return (
    heading("عملية بيع جديدة", "اختر المنتجات وأصدر فاتورة للعميل.") +
    '<div class="pos"><section class="panel panelpad"><div class="search"><input id="search" aria-label="البحث عن المنتجات" placeholder="ابحث بالاسم أو كود المنتج…" value="' +
    esc(query) +
    '" oninput="query=this.value;render()" onkeydown="if(event.key===\'Enter\')scan()"></div><div class="filters">' +
    ["كل المنتجات", ...categories()]
      .map(
        (c) =>
          '<button class="chip ' +
          (cat === c ? "active" : "") +
          '" data-cat="' +
          esc(c) +
          '" onclick="cat=this.dataset.cat;render()">' +
          esc(c) +
          "</button>",
      )
      .join("") +
    '</div><div class="catalog">' +
    (ps.length
      ? ps
          .map(
            (p) =>
              '<button class="product" onclick="add(' +
              p.id +
              ')" ' +
              (available(p) <= 0 ? "disabled" : "") +
              '><div class="tile-icon">' +
              esc(p.symbol || "◇") +
              "</div><strong>" +
              esc(p.name) +
              '</strong><span class="muted">' +
              esc(p.sku) +
              '</span><div class="product-bottom"><span class="price">' +
              fmt(p.price) +
              '</span><span class="stock ' +
              (available(p) <= 5 ? "low" : "") +
              '">' +
              available(p) +
              " متاح</span></div></button>",
          )
          .join("")
      : '<div class="empty">لا توجد منتجات مطابقة.</div>') +
    '</div></section><section class="panel cart-panel"><div class="cart-head"><div><h2>الفاتورة الحالية</h2><span class="muted">فاتورة رقم ' +
    String(db.next).padStart(4, "0") +
    '</span></div><span class="counter">' +
    count +
    ' قطعة</span></div><div class="cart-lines">' +
    (count
      ? Object.entries(cart)
          .map(([id, n]) => {
            const p = db.products.find((p) => p.id == id);
            return (
              '<div class="line"><div><strong>' +
              esc(p.name) +
              '</strong><div class="muted">' +
              fmt(p.price) +
              " للقطعة</div></div><strong>" +
              fmt(p.price * n) +
              '</strong><div class="qty"><button aria-label="تقليل الكمية" onclick="add(' +
              id +
              ',-1)">−</button><span>' +
              n +
              '</span><button aria-label="زيادة الكمية" onclick="add(' +
              id +
              ')" ' +
              (n >= p.stock ? "disabled" : "") +
              '>+</button></div><button class="dangertext" onclick="delete cart[' +
              id +
              '];discount=Math.min(discount,subtotal());render()">حذف</button></div>'
            );
          })
          .join("")
      : '<div class="empty"><div style="font-size:36px;margin-bottom:8px;color:#a5b7ac">▱</div><strong>السلة فارغة</strong><p>اختر منتجًا لبدء البيع.</p></div>') +
    '</div><div class="summary"><div class="sumrow"><span>المجموع الفرعي</span><strong>' +
    fmt(subtotal()) +
    '</strong></div><div class="sumrow"><label for="disc">الخصم (ج.م)</label><input class="discount" id="disc" type="number" min="0" max="' +
    subtotal() +
    '" step=".01" value="' +
    discount +
    '" onchange="discount=round(Math.min(subtotal(),Math.max(0,Number(this.value)||0)));render()"></div><div class="sumrow total"><span>الإجمالي</span><span>' +
    fmt(total()) +
    '</span></div><button class="btn full" onclick="checkout()" ' +
    (count ? "" : "disabled") +
    '>إتمام البيع</button><button class="dangertext" style="display:block;margin:13px auto 0" onclick="clearCart()" ' +
    (count ? "" : "disabled") +
    ">إلغاء البيع</button></div></section></div>"
  );
}
function scan() {
  const p = db.products.find(
    (p) => p.sku.toLowerCase() === query.trim().toLowerCase(),
  );
  if (p) {
    query = "";
    cat = "كل المنتجات";
    add(p.id);
  }
}
function clearCart() {
  if (confirm("هل تريد إلغاء عملية البيع الحالية؟")) {
    cart = {};
    discount = 0;
    render();
  }
}
function modal(title, body) {
  $("modal").innerHTML =
    '<div class="modal-head"><h2>' +
    title +
    '</h2><button class="close" aria-label="إغلاق النافذة" onclick="closeModal()">×</button></div><div class="modal-body">' +
    body +
    "</div>";
  $("modal").showModal();
}
function closeModal() {
  $("modal").close();
}
function checkout() {
  if (!Object.keys(cart).length) return;
  payment = "نقدي";
  modal(
    "إتمام البيع",
    '<div class="sumrow total" style="border:0;padding:0"><span>المبلغ المطلوب</span><span>' +
      fmt(total()) +
      '</span></div><div class="field"><label for="pay">طريقة الدفع</label><select id="pay" onchange="payment=this.value;updateChange()"><option>نقدي</option><option>بطاقة بنكية</option><option>محفظة إلكترونية</option></select></div><div id="cashfield" class="field"><label for="received">المبلغ المستلم (ج.م)</label><input type="number" min="0" step=".01" id="received" value="' +
      total() +
      '" oninput="updateChange()"><p id="change">الباقي: ' +
      fmt(0) +
      '</p></div><div class="modal-actions"><button class="btn secondary" onclick="closeModal()">إلغاء</button><button id="confirmPay" class="btn" onclick="finishSale()">تأكيد وحفظ</button></div>',
  );
}
function updateChange() {
  const cash = payment === "نقدي",
    r = Number($("received").value);
  $("cashfield").style.display = cash ? "grid" : "none";
  $("change").textContent =
    r >= total() ? "الباقي: " + fmt(r - total()) : "المبلغ المستلم غير كافٍ";
  $("confirmPay").disabled = cash && r < total();
}
function finishSale() {
  const entries = Object.entries(cart);
  if (!entries.length) return;
  if (
    entries.some(([id, n]) => db.products.find((p) => p.id == id)?.stock < n)
  ) {
    notify("تغيرت الكمية المتاحة. راجع الفاتورة.");
    return;
  }
  const received = payment === "نقدي" ? Number($("received").value) : total();
  if (!Number.isFinite(received) || received < total()) return;
  const sale = {
    id: db.next++,
    date: new Date().toISOString(),
    shop: db.shop,
    items: entries.map(([id, n]) => {
      const p = db.products.find((p) => p.id == id);
      p.stock -= n;
      return { name: p.name, sku: p.sku, qty: n, price: p.price, cost: p.cost };
    }),
    subtotal: subtotal(),
    discount: Math.min(discount, subtotal()),
    total: total(),
    payment,
    received,
    change: round(received - total()),
  };
  db.sales.unshift(sale);
  cart = {};
  discount = 0;
  save();
  closeModal();
  render();
  showReceipt(sale.id);
  notify("تم حفظ البيع وتحديث المخزون.");
}
function receipt(s) {
  return (
    '<div class="receipt"><h2>' +
    esc(s.shop || db.shop) +
    '</h2><div class="center">إيصال بيع<br>فاتورة رقم ' +
    String(s.id).padStart(4, "0") +
    "<br>" +
    new Date(s.date).toLocaleString("ar-EG") +
    "</div><hr>" +
    s.items
      .map(
        (i) =>
          '<div class="receiptrow"><span>' +
          esc(i.name) +
          " × " +
          i.qty +
          "</span><span>" +
          fmt(i.qty * i.price) +
          "</span></div>",
      )
      .join("") +
    '<hr><div class="receiptrow"><span>المجموع الفرعي</span><span>' +
    fmt(s.subtotal) +
    '</span></div><div class="receiptrow"><span>الخصم</span><span>' +
    fmt(s.discount) +
    '</span></div><div class="receiptrow"><strong>الإجمالي</strong><strong>' +
    fmt(s.total) +
    '</strong></div><div class="receiptrow"><span>طريقة الدفع</span><span>' +
    esc(s.payment) +
    "</span></div>" +
    (s.payment === "نقدي"
      ? '<div class="receiptrow"><span>المبلغ المستلم</span><span>' +
        fmt(s.received) +
        '</span></div><div class="receiptrow"><span>الباقي</span><span>' +
        fmt(s.change) +
        "</span></div>"
      : "") +
    '<hr><div class="center">شكرًا لتسوقكم معنا!<br>إيصال تجريبي — ليس فاتورة ضريبية</div></div>'
  );
}
function showReceipt(id) {
  const s = db.sales.find((s) => s.id === id);
  if (!s) return;
  modal(
    "فاتورة رقم " + String(id).padStart(4, "0"),
    receipt(s) +
      '<div class="modal-actions"><button class="btn secondary" onclick="closeModal()">إغلاق</button><button class="btn" onclick="printReceipt(' +
      id +
      ')">طباعة الإيصال</button></div>',
  );
}
function printReceipt(id) {
  $("printout").innerHTML = receipt(db.sales.find((s) => s.id === id));
  window.print();
}
function stats(items) {
  return (
    '<div class="stats">' +
    items
      .map(
        ([l, v]) =>
          '<div class="panel stat"><label>' +
          l +
          "</label><strong>" +
          v +
          "</strong></div>",
      )
      .join("") +
    "</div>"
  );
}
function stockStatus(p) {
  return (
    '<span class="status ' +
    (p.stock === 0 ? "out" : p.stock <= 5 ? "low" : "") +
    '">' +
    (p.stock === 0 ? "نفد المخزون" : p.stock <= 5 ? "مخزون منخفض" : "متوفر") +
    "</span>"
  );
}
function inventoryPage() {
  const ps = db.products.filter(
    (p) =>
      (!lowOnly || p.stock <= 5) &&
      (p.name + " " + p.sku + " " + p.category)
        .toLowerCase()
        .includes(invQuery.toLowerCase()),
  );
  return (
    heading(
      "المخزون",
      "إدارة المنتجات والأسعار والكميات المتاحة.",
      '<button class="btn" onclick="editProduct()">+ إضافة منتج</button>',
    ) +
    stats([
      ["المنتجات", db.products.length],
      ["الوحدات المتاحة", db.products.reduce((s, p) => s + p.stock, 0)],
      ["مخزون منخفض أو نافد", db.products.filter((p) => p.stock <= 5).length],
      [
        "تكلفة المخزون",
        fmt(db.products.reduce((s, p) => s + p.stock * p.cost, 0)),
      ],
    ]) +
    '<section class="panel"><div class="tabletop"><input id="invSearch" placeholder="ابحث في المخزون…" aria-label="البحث في المخزون" value="' +
    esc(invQuery) +
    '" oninput="invQuery=this.value;render()"><button class="chip ' +
    (lowOnly ? "active" : "") +
    '" onclick="lowOnly=!lowOnly;render()">المخزون المنخفض فقط</button></div><div class="tablewrap"><table><thead><tr><th>المنتج / الكود</th><th>القسم</th><th>سعر الشراء</th><th>سعر البيع</th><th>الكمية</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>' +
    ps
      .map(
        (p) =>
          "<tr><td><strong>" +
          esc(p.name) +
          '</strong><br><span class="muted">' +
          esc(p.sku) +
          "</span></td><td>" +
          esc(p.category) +
          "</td><td>" +
          fmt(p.cost) +
          "</td><td>" +
          fmt(p.price) +
          "</td><td><strong>" +
          p.stock +
          "</strong></td><td>" +
          stockStatus(p) +
          '</td><td><button class="btn secondary" onclick="editProduct(' +
          p.id +
          ')">تعديل</button></td></tr>',
      )
      .join("") +
    "</tbody></table>" +
    (ps.length ? "" : '<div class="empty">لا توجد منتجات مطابقة.</div>') +
    "</div></section>"
  );
}
function editProduct(id) {
  const p = db.products.find((p) => p.id === id) || {
    name: "",
    sku:
      "ACC-" +
      String(Math.max(0, ...db.products.map((p) => p.id)) + 1).padStart(3, "0"),
    category: "",
    price: 0,
    cost: 0,
    stock: 0,
  };
  modal(
    id ? "تعديل المنتج" : "إضافة منتج",
    '<form id="productForm" class="modal-body" style="padding:0" onsubmit="saveProduct(event,' +
      (id || 0) +
      ')"><div class="field"><label for="name">اسم المنتج</label><input id="name" required value="' +
      esc(p.name) +
      '"></div><div class="two"><div class="field"><label for="sku">الكود / الباركود</label><input id="sku" required value="' +
      esc(p.sku) +
      '"></div><div class="field"><label for="category">القسم</label><input id="category" list="categories" required value="' +
      esc(p.category) +
      '"><datalist id="categories">' +
      categories()
        .map((c) => '<option value="' + esc(c) + '">')
        .join("") +
      '</datalist></div></div><div class="two"><div class="field"><label for="cost">سعر الشراء (ج.م)</label><input id="cost" type="number" min="0" step=".01" required value="' +
      p.cost +
      '"></div><div class="field"><label for="price">سعر البيع (ج.م)</label><input id="price" type="number" min="0" step=".01" required value="' +
      p.price +
      '"></div></div><div class="field"><label for="stock">الكمية المتاحة</label><input id="stock" type="number" min="0" step="1" required value="' +
      p.stock +
      '"></div><div class="modal-actions"><button type="button" class="btn secondary" onclick="closeModal()">إلغاء</button><button type="submit" class="btn">حفظ المنتج</button></div></form>',
  );
}
function saveProduct(e, id) {
  e.preventDefault();
  let name = $("name").value.trim(),
    sku = $("sku").value.trim(),
    category = $("category").value.trim(),
    cost = Number($("cost").value),
    price = Number($("price").value),
    stock = Number($("stock").value);
  if (!name || !sku || !category || !Number.isInteger(stock) || stock < 0)
    return;
  if (
    db.products.some(
      (p) => p.id !== id && p.sku.toLowerCase() === sku.toLowerCase(),
    )
  ) {
    notify("كود المنتج مستخدم بالفعل.");
    return;
  }
  if (id && stock < (cart[id] || 0)) {
    notify("لا يمكن أن تقل الكمية عن العدد الموجود في الفاتورة الحالية.");
    return;
  }
  let p = db.products.find((p) => p.id === id);
  if (!p) {
    p = { id: Math.max(0, ...db.products.map((p) => p.id)) + 1, symbol: "◇" };
    db.products.push(p);
  }
  Object.assign(p, {
    name,
    sku,
    category,
    cost: round(cost),
    price: round(price),
    stock,
  });
  discount = Math.min(discount, subtotal());
  save();
  closeModal();
  render();
  notify("تم حفظ المنتج");
}
function salesPage() {
  return (
    heading("الفواتير", "عرض عمليات البيع السابقة وإعادة طباعة الفواتير.") +
    '<section class="panel"><div class="tabletop"><h2>سجل المبيعات</h2><span class="muted">' +
    db.sales.length +
    ' فاتورة</span></div><div class="tablewrap"><table><thead><tr><th>الفاتورة</th><th>التاريخ</th><th>القطع</th><th>طريقة الدفع</th><th>الإجمالي</th><th></th></tr></thead><tbody>' +
    db.sales
      .map(
        (s) =>
          "<tr><td><strong>#" +
          String(s.id).padStart(4, "0") +
          "</strong></td><td>" +
          new Date(s.date).toLocaleString("ar-EG") +
          "</td><td>" +
          s.items.reduce((a, i) => a + i.qty, 0) +
          "</td><td>" +
          esc(s.payment) +
          "</td><td><strong>" +
          fmt(s.total) +
          '</strong></td><td><button class="btn secondary" onclick="showReceipt(' +
          s.id +
          ')">عرض / طباعة</button></td></tr>',
      )
      .join("") +
    "</tbody></table></div>" +
    (db.sales.length
      ? ""
      : '<div class="empty">لا توجد فواتير بعد. أكمل عملية بيع تجريبية.</div>') +
    "</section>"
  );
}
function reportsPage() {
  let today = db.sales.filter(
      (s) => new Date(s.date).toDateString() === new Date().toDateString(),
    ),
    sum = (ss) => ss.reduce((a, s) => a + s.total, 0),
    profits = db.sales.reduce(
      (a, s) => a + s.total - s.items.reduce((b, i) => b + i.cost * i.qty, 0),
      0,
    ),
    tally = {};
  db.sales.forEach((s) =>
    s.items.forEach((i) => (tally[i.name] = (tally[i.name] || 0) + i.qty)),
  );
  let top = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  return (
    heading("التقارير", "نظرة عامة على أداء المحل.") +
    stats([
      ["مبيعات اليوم", fmt(sum(today))],
      ["إجمالي المبيعات", fmt(sum(db.sales))],
      ["مجمل الربح", fmt(profits)],
      ["الفواتير", db.sales.length],
    ]) +
    '<div class="reportgrid"><section class="panel panelpad"><h2>المنتجات الأكثر مبيعًا</h2>' +
    (top.length
      ? top
          .slice(0, 6)
          .map(
            ([n, c]) =>
              '<div class="reportitem"><div class="sumrow"><strong>' +
              esc(n) +
              "</strong><span>" +
              c +
              ' مباعة</span></div><div class="barbg"><div class="bar" style="width:' +
              (100 * c) / top[0][1] +
              '%"></div></div></div>',
          )
          .join("")
      : '<div class="empty">لا توجد مبيعات مسجلة.</div>') +
    '</section><section class="panel panelpad"><h2>المبيعات حسب طريقة الدفع</h2>' +
    ["نقدي", "بطاقة بنكية", "محفظة إلكترونية"]
      .map(
        (p) =>
          '<div class="reportitem sumrow"><span>' +
          p +
          "</span><strong>" +
          fmt(sum(db.sales.filter((s) => s.payment === p))) +
          "</strong></div>",
      )
      .join("") +
    "</section></div>"
  );
}
function settingsPage() {
  return (
    heading("الإعدادات", "تخصيص النسخة التجريبية وإدارة البيانات.") +
    '<div class="settings"><section class="panel panelpad"><h2>بيانات المحل</h2><div class="field"><label for="shop">اسم المحل (يظهر على الفاتورة)</label><input id="shop" value="' +
    esc(db.shop) +
    '"></div><button class="btn" onclick="saveSettings()">حفظ الإعدادات</button></section><section class="panel panelpad"><h2>البيانات التجريبية</h2><p>تُحفظ المبيعات والمخزون في هذا المتصفح فقط. يمكنك تصدير نسخة احتياطية أو إعادة ضبط البيانات التجريبية.</p><button class="btn secondary" onclick="backup()">تصدير نسخة احتياطية</button> <button class="btn secondary" onclick="resetDemo()">إعادة ضبط النسخة</button></section></div>'
  );
}
function saveSettings() {
  if (!$("shop").value.trim()) return;
  db.shop = $("shop").value.trim();
  save();
  render();
  notify("تم حفظ الإعدادات");
}
function backup() {
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "aura-pos-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function resetDemo() {
  if (confirm("هل تريد حذف المبيعات والتغييرات وإعادة البيانات التجريبية؟")) {
    db = fresh();
    cart = {};
    discount = 0;
    query = "";
    cat = "كل المنتجات";
    invQuery = "";
    lowOnly = false;
    save();
    render();
    notify("تمت إعادة ضبط النسخة");
  }
}
render();
