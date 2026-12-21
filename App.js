const TAX_RATE = 0.08; // 8% tax — change this to whatever you want

// Emoji shown on each product card, by category
const CATEGORY_ICONS = {
  "Fruits & Veg": "🥦",
  "Dairy": "🥛",
  "Bakery": "🍞",
  "Beverages": "🧃",
  "Household": "🧴"
};

// ---------- Starting data (used only the first time) ----------
const SAMPLE_PRODUCTS = [
  { id: 1, name: "Bananas (1kg)", category: "Fruits & Veg", price: 380, stock: 40, image: "src/images/bananas.jpg" },
  { id: 2, name: "Carrots (500g)", category: "Fruits & Veg", price: 220, stock: 30, image: "src/images/carrots.jpg" },
  { id: 3, name: "Fresh Milk 1L", category: "Dairy", price: 450, stock: 25, image: "src/images/milk.jpg" },
  { id: 4, name: "Cheddar Cheese", category: "Dairy", price: 1250, stock: 12, image: "src/images/cheese.jpg" },
  { id: 5, name: "White Bread", category: "Bakery", price: 180, stock: 20, image: "src/images/bread.jpg" },
  { id: 6, name: "Butter Cake", category: "Bakery", price: 650, stock: 8, image: "src/images/cake.jpg" },
  { id: 7, name: "Orange Juice 1L", category: "Beverages", price: 590, stock: 18, image: "src/images/orange-juice.jpg" },
  { id: 8, name: "Mineral Water 1.5L", category: "Beverages", price: 150, stock: 60, image: "src/images/water.jpg" },
  { id: 9, name: "Dish Soap", category: "Household", price: 340, stock: 22, image: "src/images/dish-soap.jpg" },
  { id: 10, name: "Toilet Paper (4)", category: "Household", price: 520, stock: 15, image: "src/images/toilet-paper.jpg" }
];

const SAMPLE_CUSTOMERS = [
  { id: 1, name: "Walk-in Customer", phone: "-", email: "" },
  { id: 2, name: "Nimal Perera", phone: "0771234567", email: "nimal@example.com" },
  { id: 3, name: "Kavindi Silva", phone: "0719876543", email: "" }
];

// ---------- Load / save ----------
function load(key, fallback) {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
}

function save() {
  localStorage.setItem("dm_products", JSON.stringify(products));
  localStorage.setItem("dm_customers", JSON.stringify(customers));
  localStorage.setItem("dm_orders", JSON.stringify(orders));
}

let products = load("dm_products", SAMPLE_PRODUCTS);
let customers = load("dm_customers", SAMPLE_CUSTOMERS);
let orders = load("dm_orders", []);
let cart = []; // [{ productId, qty }]

// Products saved before images were added get their sample image path
products.forEach((p) => {
  if (p.image === undefined) {
    const sample = SAMPLE_PRODUCTS.find((s) => s.id === p.id);
    p.image = sample ? sample.image : "";
  }
});

// ---------- Small helpers ----------
const $ = (id) => document.getElementById(id);

function money(amount) {
  return "Rs. " + amount.toFixed(2);
}

function nextId(list) {
  return list.length ? Math.max(...list.map((x) => x.id)) + 1 : 1;
}

// Stops users breaking the page by typing HTML into a form
function esc(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function findProduct(id) { return products.find((p) => p.id === id); }
function findCustomer(id) { return customers.find((c) => c.id === id); }

// ================================================================
//  Navigation
// ================================================================
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((l) => l.classList.remove("active"));
    document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
    link.classList.add("active");
    $("page-" + link.dataset.page).classList.add("active");
    $("nav").classList.remove("open"); // close mobile menu
  });
});

$("menuBtn").addEventListener("click", () => $("nav").classList.toggle("open"));

// ================================================================
//  POS page — product grid
// ================================================================
function renderCategoryFilter() {
  const select = $("posCategory");
  const current = select.value;
  const categories = [...new Set(products.map((p) => p.category))];
  select.innerHTML = '<option value="All">All categories</option>' +
    categories.map((c) => `<option>${esc(c)}</option>`).join("");
  select.value = categories.includes(current) ? current : "All";
}

function renderProductGrid() {
  const search = $("posSearch").value.toLowerCase();
  const category = $("posCategory").value;

  const list = products.filter((p) =>
    p.name.toLowerCase().includes(search) &&
    (category === "All" || p.category === category)
  );

  if (list.length === 0) {
    $("productGrid").innerHTML = '<p class="hint">No products found.</p>';
    return;
  }

  $("productGrid").innerHTML = list.map((p) => `
    <div class="product-card ${p.stock === 0 ? "out" : ""}" data-id="${p.id}">
      ${p.image
        ? `<img src="${esc(p.image)}" alt="${esc(p.name)}"
               onerror="this.style.display='none'; this.nextElementSibling.style.display='block'">`
        : ""}
      <div class="emoji" ${p.image ? 'style="display:none"' : ""}>${CATEGORY_ICONS[p.category] || "📦"}</div>
      <div class="name">${esc(p.name)}</div>
      <div class="price">${money(p.price)}</div>
      <div class="stock">${p.stock === 0 ? "Out of stock" : p.stock + " in stock"}</div>
    </div>
  `).join("");
}

$("productGrid").addEventListener("click", (e) => {
  const card = e.target.closest(".product-card");
  if (card) addToCart(Number(card.dataset.id));
});

$("posSearch").addEventListener("input", renderProductGrid);
$("posCategory").addEventListener("change", renderProductGrid);

// ================================================================
//  POS page — cart
// ================================================================
function addToCart(productId) {
  const product = findProduct(productId);
  const item = cart.find((i) => i.productId === productId);
  const inCart = item ? item.qty : 0;

  if (inCart >= product.stock) {
    alert("Not enough stock for " + product.name);
    return;
  }

  if (item) item.qty++;
  else cart.push({ productId, qty: 1 });

  renderCart();
}

function changeQty(productId, change) {
  const item = cart.find((i) => i.productId === productId);
  const product = findProduct(productId);

  if (change > 0 && item.qty >= product.stock) {
    alert("Not enough stock for " + product.name);
    return;
  }

  item.qty += change;
  if (item.qty <= 0) cart = cart.filter((i) => i.productId !== productId);
  renderCart();
}

function calcTotals(items) {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const tax = subtotal * TAX_RATE;
  return { subtotal, tax, total: subtotal + tax };
}

function cartLines() {
  return cart.map((i) => {
    const p = findProduct(i.productId);
    return { productId: p.id, name: p.name, price: p.price, qty: i.qty };
  });
}

function renderCart() {
  if (cart.length === 0) {
    $("cartList").innerHTML = '<li class="empty">Cart is empty. Tap a product to add it.</li>';
  } else {
    $("cartList").innerHTML = cartLines().map((line) => `
      <li class="cart-item">
        <div class="info">
          ${esc(line.name)}<br>
          <small>${money(line.price)} × ${line.qty} = ${money(line.price * line.qty)}</small>
        </div>
        <div class="qty">
          <button data-id="${line.productId}" data-change="-1">−</button>
          <span>${line.qty}</span>
          <button data-id="${line.productId}" data-change="1">+</button>
        </div>
      </li>
    `).join("");
  }

  const t = calcTotals(cartLines());
  $("subtotal").textContent = money(t.subtotal);
  $("tax").textContent = money(t.tax);
  $("total").textContent = money(t.total);
}

$("cartList").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (btn) changeQty(Number(btn.dataset.id), Number(btn.dataset.change));
});

$("clearCartBtn").addEventListener("click", () => {
  cart = [];
  renderCart();
});

function renderCustomerSelect() {
  const select = $("cartCustomer");
  const current = select.value;
  select.innerHTML = customers.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  if (customers.some((c) => String(c.id) === current)) select.value = current;
}

// ---------- Checkout = CREATE an order ----------
$("checkoutBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    alert("The cart is empty.");
    return;
  }
  if (customers.length === 0) {
    alert("Add a customer first.");
    return;
  }

  const items = cartLines();
  const totals = calcTotals(items);
  const order = {
    id: nextId(orders),
    date: new Date().toLocaleString(),
    customerId: Number($("cartCustomer").value),
    items,
    ...totals,
    status: "Paid"
  };

  // Take the sold items out of stock
  items.forEach((line) => { findProduct(line.productId).stock -= line.qty; });

  orders.push(order);
  cart = [];
  save();
  refreshAll();
  showReceipt(order);
});

// ================================================================
//  Receipt popup
// ================================================================
function showReceipt(order) {
  const customer = findCustomer(order.customerId);
  $("modalContent").innerHTML = `
    <div class="receipt">
      <h3>DailyMart</h3>
      <p>Thank you for shopping with us!</p>
      <hr>
      <div class="line"><span>Order #${order.id}</span><span>${esc(order.status)}</span></div>
      <div>${esc(order.date)}</div>
      <div>Customer: ${customer ? esc(customer.name) : "(deleted)"}</div>
      <hr>
      ${order.items.map((i) => `
        <div class="line"><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>
      `).join("")}
      <hr>
      <div class="line"><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
      <div class="line"><span>Tax</span><span>${money(order.tax)}</span></div>
      <div class="line bold"><span>TOTAL</span><span>${money(order.total)}</span></div>
    </div>
  `;
  $("modal").classList.add("open");
}

$("modalCloseBtn").addEventListener("click", () => $("modal").classList.remove("open"));
$("modalPrintBtn").addEventListener("click", () => window.print());

// ================================================================
//  Products CRUD
// ================================================================
function renderProductTable() {
  $("productTable").innerHTML = products.map((p) => `
    <tr>
      <td>${p.id}</td>
      <td>${esc(p.name)}</td>
      <td>${esc(p.category)}</td>
      <td>${money(p.price)}</td>
      <td>${p.stock}</td>
      <td class="row-buttons">
        <button class="btn btn-light btn-small" onclick="editProduct(${p.id})">Edit</button>
        <button class="btn btn-danger btn-small" onclick="deleteProduct(${p.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

function resetProductForm() {
  $("productForm").reset();
  $("productId").value = "";
  $("productSaveBtn").textContent = "Add";
}

// CREATE and UPDATE
$("productForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    name: $("productName").value.trim(),
    category: $("productCategory").value,
    price: Number($("productPrice").value),
    stock: Number($("productStock").value),
    image: $("productImage").value.trim()
  };

  const id = Number($("productId").value);
  if (id) {
    Object.assign(findProduct(id), data);          // UPDATE
  } else {
    products.push({ id: nextId(products), ...data }); // CREATE
  }

  save();
  resetProductForm();
  refreshAll();
});

// Fill the form so the user can edit
function editProduct(id) {
  const p = findProduct(id);
  $("productId").value = p.id;
  $("productName").value = p.name;
  $("productCategory").value = p.category;
  $("productPrice").value = p.price;
  $("productStock").value = p.stock;
  $("productImage").value = p.image || "";
  $("productSaveBtn").textContent = "Update";
  $("productName").focus();
}

// DELETE
function deleteProduct(id) {
  if (!confirm("Delete this product?")) return;
  products = products.filter((p) => p.id !== id);
  cart = cart.filter((i) => i.productId !== id);
  save();
  refreshAll();
}

$("productCancelBtn").addEventListener("click", resetProductForm);

// ================================================================
//  Customers CRUD
// ================================================================
function renderCustomerTable() {
  $("customerTable").innerHTML = customers.map((c) => `
    <tr>
      <td>${c.id}</td>
      <td>${esc(c.name)}</td>
      <td>${esc(c.phone)}</td>
      <td>${esc(c.email || "-")}</td>
      <td class="row-buttons">
        <button class="btn btn-light btn-small" onclick="editCustomer(${c.id})">Edit</button>
        <button class="btn btn-danger btn-small" onclick="deleteCustomer(${c.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

function resetCustomerForm() {
  $("customerForm").reset();
  $("customerId").value = "";
  $("customerSaveBtn").textContent = "Add";
}

$("customerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    name: $("customerName").value.trim(),
    phone: $("customerPhone").value.trim(),
    email: $("customerEmail").value.trim()
  };

  const id = Number($("customerId").value);
  if (id) {
    Object.assign(findCustomer(id), data);
  } else {
    customers.push({ id: nextId(customers), ...data });
  }

  save();
  resetCustomerForm();
  refreshAll();
});

function editCustomer(id) {
  const c = findCustomer(id);
  $("customerId").value = c.id;
  $("customerName").value = c.name;
  $("customerPhone").value = c.phone;
  $("customerEmail").value = c.email;
  $("customerSaveBtn").textContent = "Update";
  $("customerName").focus();
}

function deleteCustomer(id) {
  if (!confirm("Delete this customer?")) return;
  customers = customers.filter((c) => c.id !== id);
  save();
  refreshAll();
}

$("customerCancelBtn").addEventListener("click", resetCustomerForm);

// ================================================================
//  Orders CRUD  (Create = Checkout on the POS page)
// ================================================================
function renderOrderTable() {
  if (orders.length === 0) {
    $("orderTable").innerHTML = '<tr><td colspan="7" class="hint">No orders yet.</td></tr>';
    return;
  }

  // Newest first
  $("orderTable").innerHTML = [...orders].reverse().map((o) => {
    const customer = findCustomer(o.customerId);
    const itemCount = o.items.reduce((sum, i) => sum + i.qty, 0);
    return `
      <tr>
        <td>${o.id}</td>
        <td>${esc(o.date)}</td>
        <td>${customer ? esc(customer.name) : "(deleted)"}</td>
        <td>${itemCount}</td>
        <td>${money(o.total)}</td>
        <td>
          <select onchange="updateOrderStatus(${o.id}, this.value)">
            ${["Paid", "Pending", "Cancelled"].map((s) =>
              `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
        <td class="row-buttons">
          <button class="btn btn-light btn-small" onclick="viewOrder(${o.id})">View</button>
          <button class="btn btn-danger btn-small" onclick="deleteOrder(${o.id})">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

// READ
function viewOrder(id) {
  showReceipt(orders.find((o) => o.id === id));
}

// Put items back into stock (sign = +1) or take them out again (sign = -1)
function adjustStock(order, sign) {
  order.items.forEach((line) => {
    const p = findProduct(line.productId);
    if (p) p.stock += sign * line.qty;
  });
}

// UPDATE
function updateOrderStatus(id, newStatus) {
  const order = orders.find((o) => o.id === id);
  if (order.status !== "Cancelled" && newStatus === "Cancelled") adjustStock(order, +1);
  if (order.status === "Cancelled" && newStatus !== "Cancelled") adjustStock(order, -1);
  order.status = newStatus;
  save();
  refreshAll();
}

// DELETE
function deleteOrder(id) {
  if (!confirm("Delete this order?")) return;
  const order = orders.find((o) => o.id === id);
  if (order.status !== "Cancelled") adjustStock(order, +1);
  orders = orders.filter((o) => o.id !== id);
  save();
  refreshAll();
}

// ================================================================
//  Start
// ================================================================
function refreshAll() {
  renderCategoryFilter();
  renderProductGrid();
  renderCustomerSelect();
  renderCart();
  renderProductTable();
  renderCustomerTable();
  renderOrderTable();
}

$("taxRateLabel").textContent = TAX_RATE * 100;
refreshAll();
