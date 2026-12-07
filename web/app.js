"use strict";

const byId = id => document.getElementById(id);
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const names = { pending: "Chờ xác nhận", shipping: "Đang giao", completed: "Hoàn thành", cancelled: "Hủy" };
const transitions = { pending: ["shipping", "cancelled"], shipping: ["completed", "cancelled"], completed: [], cancelled: [] };
let account;
let editingId;
let catalog = [];
let cart = {};
try { cart = JSON.parse(localStorage.getItem("shop-a-cart")) || {}; } catch { cart = {}; }

function element(tag, value, parent) {
  const item = document.createElement(tag);
  if (value != null) item.textContent = value;
  parent.append(item);
  return item;
}

function action(parent, title, handler) {
  const button = element("button", title, parent);
  button.type = "button";
  button.className = "secondary";
  button.onclick = () => run(handler, button);
}

async function api(path, method = "GET", body) {
  const headers = {};
  if (account) headers.Authorization = "Bearer " + account.access_token;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch("/api" + path, { method, headers, body: JSON.stringify(body) });
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) {
    const message = typeof data.detail === "string" ? data.detail : data.detail?.map(item => item.msg).join(", ");
    throw new Error(message || "Không thể hoàn tất thao tác.");
  }
  return data;
}

async function run(handler, control) {
  byId("notice").hidden = true;
  if (control) control.disabled = true;
  try {
    await handler();
  } catch (error) {
    const notice = byId("notice");
    notice.textContent = error.message;
    notice.hidden = false;
  } finally {
    if (control) control.disabled = false;
  }
}

function bind(id, handler) {
  byId(id).onsubmit = event => {
    event.preventDefault();
    run(() => handler(new FormData(event.target), event.submitter), event.submitter);
  };
}

function saveCart(id, quantity) {
  if (quantity > 0) cart[id] = quantity;
  else delete cart[id];
  localStorage.setItem("shop-a-cart", JSON.stringify(cart));
  renderCart();
}

async function loadCatalog() {
  catalog = await api("/products");
  renderCatalog();
  renderCart();
}

function renderCatalog() {
  const { q, category_id } = Object.fromEntries(new FormData(byId("search")));
  const matched = catalog.filter(product =>
    product.name.toLocaleLowerCase("vi").includes(q.trim().toLocaleLowerCase("vi")) &&
    (!category_id || product.category_id === Number(category_id)));
  const list = byId("products");
  list.replaceChildren();
  if (!matched.length) element("p", "Không tìm thấy sản phẩm.", list);
  for (const product of matched) {
    const card = element("article", null, list);
    if (/^https?:\/\//i.test(product.image_url)) {
      const img = element("img", null, card);
      img.src = product.image_url;
      img.alt = product.name;
      img.loading = "lazy";
    }
    element("h3", product.name, card);
    element("p", money.format(product.price) + " · Còn " + product.stock, card);
    const details = element("details", null, card);
    element("summary", "Chi tiết", details);
    element("p", product.description, details);
    element("p", product.specs, details);
    element("p", product.tags.join(", "), details);
    if (product.stock) action(card, "Thêm vào giỏ", () => {
      const next = Number(cart[product.id] || 0) + 1;
      if (next > Math.min(99, product.stock)) throw new Error("Đã đạt số lượng tối đa có thể đặt.");
      saveCart(product.id, next);
    });
  }
}

function renderCart() {
  const list = byId("cart");
  list.replaceChildren();
  let total = 0;
  if (!Object.keys(cart).length) element("p", "Giỏ hàng đang trống.", list);
  for (const [id, quantity] of Object.entries(cart)) {
    const product = catalog.find(item => item.id === Number(id));
    const row = element("div", null, list);
    row.className = "line";
    element("span", product?.name || "Sản phẩm không còn bán", row);
    if (product) {
      const input = element("input", null, row);
      input.type = "number";
      input.min = 1;
      input.max = Math.min(99, product.stock);
      input.value = quantity;
      input.setAttribute("aria-label", "Số lượng " + product.name);
      input.onchange = () => {
        if (input.checkValidity() && input.value) saveCart(id, Number(input.value));
        else input.value = quantity;
      };
      total += product.price * quantity;
    }
    action(row, "Xóa", () => saveCart(id, 0));
  }
  byId("total").textContent = "Tạm tính " + money.format(total);
}

function renderAccount() {
  byId("auth").hidden = Boolean(account);
  byId("session").hidden = !account;
  byId("account-email").textContent = account?.email || "";
  const admin = account?.role === "admin";
  byId("admin").hidden = !admin;
  byId("admin-link").hidden = !admin;
  if (!admin) {
    byId("admin-products").replaceChildren();
    byId("admin-orders").replaceChildren();
    resetProduct();
  }
}

function resetProduct() {
  editingId = undefined;
  byId("manage-product").reset();
  byId("save-product").textContent = "Thêm sản phẩm";
}

async function loadAdminProducts() {
  const list = byId("admin-products");
  list.replaceChildren();
  for (const product of await api("/admin/products")) {
    const row = element("div", null, list);
    row.className = "line";
    element("span", product.name + " · Tồn " + product.stock + (product.active ? "" : " · Đã ẩn"), row);
    if (!product.active) continue;
    action(row, "Sửa", () => {
      editingId = product.id;
      const fields = byId("manage-product").elements;
      for (const key of ["category_id", "name", "description", "specs", "image_url", "price", "stock"]) {
        fields[key].value = product[key];
      }
      fields.tags.value = product.tags.join(", ");
      byId("save-product").textContent = "Lưu thay đổi";
      fields.name.focus();
    });
    action(row, "Ẩn khỏi danh mục", async () => {
      await api("/admin/products/" + product.id, "DELETE");
      if (editingId === product.id) resetProduct();
      await Promise.all([loadAdminProducts(), loadCatalog()]);
    });
  }
}

async function loadOrders() {
  const orders = await api("/admin/orders");
  const list = byId("admin-orders");
  list.replaceChildren();
  if (!orders.length) element("p", "Chưa có đơn hàng.", list);
  for (const order of orders) {
    const row = element("div", null, list);
    row.className = "line";
    element("span", [order.order_code, order.recipient, order.phone, order.address, money.format(order.total), names[order.status]].join(" · "), row);
    if (!transitions[order.status].length) continue;
    const select = element("select", null, row);
    select.setAttribute("aria-label", "Trạng thái mới cho đơn " + order.order_code);
    for (const status of transitions[order.status]) element("option", names[status], select).value = status;
    action(row, "Cập nhật", async () => {
      await api("/admin/orders/" + order.order_code + "/status", "PATCH", { status: select.value });
      await Promise.all([loadOrders(), loadAdminProducts(), loadCatalog()]);
    });
  }
}

bind("auth", async (form, submitter) => {
  const payload = Object.fromEntries(form);
  if (submitter?.value === "register") await api("/auth/register", "POST", payload);
  account = { ...await api("/auth/login", "POST", payload), email: payload.email };
  byId("auth").reset();
  renderAccount();
  if (account.role === "admin") await Promise.all([loadAdminProducts(), loadOrders()]);
});
byId("logout").onclick = () => { account = undefined; renderAccount(); };
bind("search", renderCatalog);
bind("buy", async form => {
  if (!account) throw new Error("Hãy đăng nhập trước khi đặt hàng.");
  const items = Object.entries(cart).map(([id, quantity]) => ({ product_id: Number(id), quantity }));
  if (!items.length) throw new Error("Hãy thêm sản phẩm vào giỏ.");
  const result = await api("/orders", "POST", { ...Object.fromEntries(form), items });
  cart = {};
  localStorage.removeItem("shop-a-cart");
  renderCart();
  byId("buy").reset();
  byId("placed").textContent = "Đã đặt hàng. Mã đơn " + result.order_code + " · " + money.format(result.total);
  byId("track").elements.code.value = result.order_code;
  await loadCatalog();
});
bind("track", async form => {
  byId("tracked").textContent = "";
  const result = await api("/orders/" + encodeURIComponent(form.get("code").trim()));
  byId("tracked").textContent = result.order_code + " · " + names[result.status];
});
bind("manage-product", async form => {
  const values = Object.fromEntries(form);
  const payload = {
    ...values, category_id: Number(values.category_id), price: Number(values.price),
    stock: Number(values.stock), tags: values.tags.split(",").map(tag => tag.trim()).filter(Boolean),
  };
  await api(editingId ? "/admin/products/" + editingId : "/admin/products", editingId ? "PUT" : "POST", payload);
  resetProduct();
  await Promise.all([loadAdminProducts(), loadCatalog()]);
});
byId("reset-product").onclick = resetProduct;
byId("reload-orders").onclick = () => run(loadOrders, byId("reload-orders"));

run(async () => {
  const categories = await api("/categories");
  for (const category of categories) {
    for (const id of ["search", "manage-product"]) {
      element("option", category.name, byId(id).elements.category_id).value = category.id;
    }
  }
  await loadCatalog();
});
