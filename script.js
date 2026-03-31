const products = [
  {
    id: "prado-tx-2020",
    name: "Toyota Prado TX",
    category: "SUVs",
    priceValue: 5200000,
    year: "2020",
    mileage: "56,000 km",
    fuel: "Diesel",
    transmission: "Automatic",
    description: "Powerful and reliable SUV perfect for family and long-distance travel.",
    image: "images/cars/prado-tx-2020.svg"
  },
  {
    id: "mazda-cx5-2019",
    name: "Mazda CX-5",
    category: "SUVs",
    priceValue: 3150000,
    year: "2019",
    mileage: "68,000 km",
    fuel: "Petrol",
    transmission: "Automatic",
    description: "Stylish crossover with a comfortable interior and smooth drive.",
    image: "images/cars/mazda-cx5-2019.svg"
  },
  {
    id: "toyota-corolla-2018",
    name: "Toyota Corolla",
    category: "Sedans",
    priceValue: 2050000,
    year: "2018",
    mileage: "79,000 km",
    fuel: "Petrol",
    transmission: "Automatic",
    description: "Efficient and practical sedan suitable for daily commuting.",
    image: "images/cars/toyota-corolla-2018.svg"
  },
  {
    id: "honda-accord-2019",
    name: "Honda Accord",
    category: "Sedans",
    priceValue: 2800000,
    year: "2019",
    mileage: "62,000 km",
    fuel: "Petrol",
    transmission: "Automatic",
    description: "Premium sedan with comfort, safety, and impressive fuel economy.",
    image: "images/cars/honda-accord-2019.svg"
  },
  {
    id: "mercedes-c200-2020",
    name: "Mercedes-Benz C200",
    category: "Luxury Cars",
    priceValue: 4900000,
    year: "2020",
    mileage: "45,000 km",
    fuel: "Petrol",
    transmission: "Automatic",
    description: "Executive-class luxury car with refined performance and technology.",
    image: "images/cars/mercedes-c200-2020.svg"
  },
  {
    id: "bmw-320i-2019",
    name: "BMW 320i",
    category: "Luxury Cars",
    priceValue: 4600000,
    year: "2019",
    mileage: "51,000 km",
    fuel: "Petrol",
    transmission: "Automatic",
    description: "Sporty luxury sedan that combines power and elegance.",
    image: "images/cars/bmw-320i-2019.svg"
  },
  {
    id: "nissan-leaf-2020",
    name: "Nissan Leaf",
    category: "Electric & Hybrid",
    priceValue: 2400000,
    year: "2020",
    mileage: "39,000 km",
    fuel: "Electric",
    transmission: "Automatic",
    description: "Fully electric hatchback offering low running costs and clean energy.",
    image: "images/cars/nissan-leaf-2020.svg"
  },
  {
    id: "toyota-prius-2018",
    name: "Toyota Prius",
    category: "Electric & Hybrid",
    priceValue: 2300000,
    year: "2018",
    mileage: "84,000 km",
    fuel: "Hybrid",
    transmission: "Automatic",
    description: "Hybrid efficiency leader designed for eco-conscious city mobility.",
    image: "images/cars/toyota-prius-2018.svg"
  },
  {
    id: "isuzu-dmax-2021",
    name: "Isuzu D-Max",
    category: "Pickup Trucks",
    priceValue: 3750000,
    year: "2021",
    mileage: "33,000 km",
    fuel: "Diesel",
    transmission: "Manual",
    description: "Tough pickup truck ideal for commercial transport and utility.",
    image: "images/cars/isuzu-dmax-2021.svg"
  },
  {
    id: "toyota-hilux-2021",
    name: "Toyota Hilux",
    category: "Pickup Trucks",
    priceValue: 4100000,
    year: "2021",
    mileage: "29,000 km",
    fuel: "Diesel",
    transmission: "Manual",
    description: "Durable and high-performance pickup trusted for heavy-duty work.",
    image: "images/cars/toyota-hilux-2021.svg"
  },
  {
    id: "mazda-demio-2017",
    name: "Mazda Demio",
    category: "Compact Cars",
    priceValue: 1350000,
    year: "2017",
    mileage: "97,000 km",
    fuel: "Petrol",
    transmission: "Automatic",
    description: "Compact and affordable city car with great fuel efficiency.",
    image: "images/cars/mazda-demio-2017.svg"
  },
  {
    id: "suzuki-swift-2018",
    name: "Suzuki Swift",
    category: "Compact Cars",
    priceValue: 1480000,
    year: "2018",
    mileage: "88,000 km",
    fuel: "Petrol",
    transmission: "Automatic",
    description: "Fun and economical compact car for everyday urban driving.",
    image: "images/cars/suzuki-swift-2018.svg"
  }
];

const CART_KEY = "velocity_cart";
const ORDER_KEY = "velocity_orders";
const CONTACT_KEY = "velocity_contact_messages";
const INVENTORY_KEY = "velocity_inventory_status";
const ORDERS_AUTH_KEY = "velocity_orders_admin_auth";
const ORDERS_AUTH_TOKEN_KEY = "velocity_orders_admin_token";
const CHECKOUT_COOLDOWN_KEY = "velocity_checkout_last_submit";
const CONTACT_COOLDOWN_KEY = "velocity_contact_last_submit";
const ORDER_STATUSES = ["pending-verification", "confirmed", "paid", "shipped", "completed"];
const API_BASE_URL = (() => {
  const fromWindow =
    typeof window !== "undefined" && typeof window.VELOCITY_API_BASE_URL === "string"
      ? window.VELOCITY_API_BASE_URL
      : "";
  const fromMeta =
    typeof document !== "undefined"
      ? document.querySelector('meta[name="velocity-api-base"]')?.getAttribute("content") || ""
      : "";
  const isFileProtocol = typeof window !== "undefined" && window.location?.protocol === "file:";
  const defaultBase = isFileProtocol ? "http://localhost:3000/api" : `${window.location.origin}/api`;
  return (fromWindow || fromMeta || defaultBase).replace(/\/+$/, "");
})();
let ordersFeedbackTimeoutId;
let contactFeedbackTimeoutId;
let remoteInventoryMap = {};

const carGrid = document.getElementById("carGrid");
const filtersWrap = document.getElementById("filters");
const shopGrid = document.getElementById("shopGrid");
const cartItemsWrap = document.getElementById("cartItems");
const cartSubtotalWrap = document.getElementById("cartSubtotal");

function toKES(value) {
  return `KES ${value.toLocaleString()}`;
}

function safeText(text) {
  return String(text).replace(/[<>]/g, "");
}

function formatStatusLabel(status) {
  return String(status || "")
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function isValidPhone(phone) {
  const normalized = String(phone || "").replace(/\s+/g, "");
  return /^(\+?254|0)\d{9}$/.test(normalized);
}

function isOnCooldown(key, cooldownMs) {
  const lastSubmit = Number(localStorage.getItem(key) || 0);
  if (!lastSubmit) return { blocked: false, secondsLeft: 0 };

  const elapsed = Date.now() - lastSubmit;
  if (elapsed >= cooldownMs) return { blocked: false, secondsLeft: 0 };

  const secondsLeft = Math.ceil((cooldownMs - elapsed) / 1000);
  return { blocked: true, secondsLeft };
}

function setCooldownNow(key) {
  localStorage.setItem(key, String(Date.now()));
}

function getSavedAdminToken() {
  return sessionStorage.getItem(ORDERS_AUTH_TOKEN_KEY) || "";
}

function setSavedAdminToken(token) {
  if (token) {
    sessionStorage.setItem(ORDERS_AUTH_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(ORDERS_AUTH_TOKEN_KEY);
  }
}

async function apiRequest(path, options = {}, adminPin = "") {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getSavedAdminToken();
  const pin = adminPin;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (pin) {
    headers["x-admin-pin"] = pin;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const isJson = String(response.headers.get("content-type") || "").includes("application/json");
  const data = isJson ? await response.json() : null;
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
}

async function verifyAdminPinViaApi(pin) {
  try {
    await apiRequest("/admin/verify", {
      method: "POST",
      body: JSON.stringify({ pin })
    }, pin);
    return true;
  } catch {
    return false;
  }
}

async function loginAdminViaApi(username, password) {
  const result = await apiRequest("/admin/login", {
    method: "POST",
    body: JSON.stringify({ username, password })
  });
  if (!result?.token) {
    throw new Error("Login failed");
  }
  setSavedAdminToken(result.token);
  return result;
}

async function syncInventoryFromServer() {
  try {
    const result = await apiRequest("/inventory", { method: "GET" });
    if (result?.map && typeof result.map === "object") {
      remoteInventoryMap = result.map;
      saveInventoryStatusMap({ ...getInventoryStatusMap(), ...result.map });
      renderCars();
      renderShopGrid();
      renderCartPanel();
      renderCheckoutSummary();
    }
  } catch {
    remoteInventoryMap = {};
  }
}

async function syncOrdersFromServer() {
  try {
    const result = await apiRequest("/orders", { method: "GET" });
    const orders = Array.isArray(result?.orders) ? result.orders : [];
    saveOrders(orders);
    return true;
  } catch {
    return false;
  }
}

function getInventoryStatusMap() {
  try {
    const saved = JSON.parse(localStorage.getItem(INVENTORY_KEY) || "{}");
    return typeof saved === "object" && saved ? saved : {};
  } catch {
    return {};
  }
}

function saveInventoryStatusMap(statusMap) {
  localStorage.setItem(INVENTORY_KEY, JSON.stringify(statusMap));
}

function getProductAvailability(productId) {
  if (remoteInventoryMap && remoteInventoryMap[productId]) {
    return remoteInventoryMap[productId] === "sold" ? "sold" : "available";
  }
  const statusMap = getInventoryStatusMap();
  return statusMap[productId] === "sold" ? "sold" : "available";
}

function isProductAvailable(productId) {
  return getProductAvailability(productId) === "available";
}

function getProductById(id) {
  return products.find((item) => item.id === id);
}

function getCart() {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function addToCart(productId) {
  if (!isProductAvailable(productId)) {
    return false;
  }

  const cart = getCart();
  const existing = cart.find((item) => item.productId === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ productId, qty: 1 });
  }
  saveCart(cart);
  return true;
}

function removeFromCart(productId) {
  const cart = getCart().filter((item) => item.productId !== productId);
  saveCart(cart);
}

function updateQuantity(productId, qty) {
  const cart = getCart();
  const entry = cart.find((item) => item.productId === productId);
  if (!entry) return;
  const normalized = Math.max(1, Math.min(3, Number(qty) || 1));
  entry.qty = normalized;
  saveCart(cart);
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
  updateCartCount();
}

function getOrders() {
  try {
    const orders = JSON.parse(localStorage.getItem(ORDER_KEY) || "[]");
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  localStorage.setItem(ORDER_KEY, JSON.stringify(orders));
}

function getCartDetails() {
  return getCart()
    .map((item) => {
      const product = getProductById(item.productId);
      if (!product) return null;
      const total = product.priceValue * item.qty;
      const availability = getProductAvailability(item.productId);
      return { ...item, product, total, availability };
    })
    .filter(Boolean);
}

function getCartSubtotal() {
  return getCartDetails().reduce((sum, item) => sum + item.total, 0);
}

function updateCartCount() {
  const total = getCart().reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = total;
  });
}

function renderCars(selectedCategory = "All") {
  if (!carGrid) return;

  const filtered = selectedCategory === "All"
    ? products
    : products.filter((car) => car.category === selectedCategory);

  carGrid.innerHTML = filtered
    .map(
      (car) => {
        const availability = getProductAvailability(car.id);
        const isSold = availability === "sold";
        return `
        <article class="card">
          <img class="car-img" src="${car.image}" alt="${car.name}" loading="lazy" decoding="async" fetchpriority="low" onerror="this.onerror=null;this.src='https://via.placeholder.com/1200x700?text=Vehicle+Image';" />
          <h3>${car.name}</h3>
          <p class="small ${isSold ? "status-sold" : "status-available"}"><strong>Status:</strong> ${formatStatusLabel(availability)}</p>
          <p><strong>Category:</strong> ${car.category}</p>
          <p><strong>Year:</strong> ${car.year}</p>
          <p><strong>Price:</strong> ${toKES(car.priceValue)}</p>
          <p>${car.description}</p>
          <div class="card-actions">
            <button class="btn btn-sm add-to-cart-btn" data-product-id="${car.id}" type="button" ${isSold ? "disabled" : ""}>${isSold ? "Sold Out" : "Add to Cart"}</button>
            <a class="btn btn-secondary btn-sm" href="shop.html">Shop Now</a>
          </div>
        </article>
      `;
      }
    )
    .join("");
}

function renderFilters() {
  if (!filtersWrap) return;
  const categories = ["All", ...new Set(products.map((car) => car.category))];

  filtersWrap.innerHTML = categories
    .map(
      (category, index) =>
        `<button class="filter-btn ${index === 0 ? "active" : ""}" data-category="${category}">${category}</button>`
    )
    .join("");

  filtersWrap.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    filtersWrap.querySelectorAll(".filter-btn").forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    renderCars(button.dataset.category);
  });
}

function setupAddToCartEvents() {
  const container = document.body;
  container.addEventListener("click", (event) => {
    const button = event.target.closest(".add-to-cart-btn");
    if (!button) return;
    const productId = button.dataset.productId;
    if (!productId) return;
    const added = addToCart(productId);
    if (!added) {
      button.textContent = "Sold Out";
      return;
    }
    button.textContent = "Added";
    setTimeout(() => {
      button.textContent = "Add to Cart";
    }, 800);
    renderCartPanel();
  });
}

function renderShopGrid() {
  if (!shopGrid) return;
  shopGrid.innerHTML = products
    .map((car) => {
      const availability = getProductAvailability(car.id);
      const isSold = availability === "sold";
      return `
        <article class="card">
          <img class="car-img" src="${car.image}" alt="${car.name}" loading="lazy" decoding="async" fetchpriority="low" onerror="this.onerror=null;this.src='https://via.placeholder.com/1200x700?text=Vehicle+Image';" />
          <h3>${car.name}</h3>
          <p class="small ${isSold ? "status-sold" : "status-available"}"><strong>Status:</strong> ${formatStatusLabel(availability)}</p>
          <p><strong>${toKES(car.priceValue)}</strong></p>
          <p>${car.year} • ${car.transmission} • ${car.fuel}</p>
          <p>${car.mileage}</p>
          <p>${car.description}</p>
          <button class="btn add-to-cart-btn" data-product-id="${car.id}" type="button" ${isSold ? "disabled" : ""}>${isSold ? "Sold Out" : "Add to Cart"}</button>
        </article>
      `;
    })
    .join("");
}

function renderCartPanel() {
  if (!cartItemsWrap || !cartSubtotalWrap) return;
  const items = getCartDetails();

  if (!items.length) {
    cartItemsWrap.innerHTML = `<p class="muted">Your cart is empty. Add vehicles to continue.</p>`;
    cartSubtotalWrap.textContent = toKES(0);
    return;
  }

  cartItemsWrap.innerHTML = items
    .map(
      (item) => `
        <div class="cart-item">
          <div>
            <h4>${item.product.name}</h4>
            <p>${toKES(item.product.priceValue)} each</p>
            ${item.availability === "sold" ? `<p class="small status-sold"><strong>Unavailable:</strong> This vehicle is sold.</p>` : ""}
          </div>
          <div class="cart-controls">
            <input type="number" min="1" max="3" value="${item.qty}" data-qty-for="${item.productId}" />
            <button class="link-btn" data-remove-item="${item.productId}" type="button">Remove</button>
          </div>
        </div>
      `
    )
    .join("");

  cartSubtotalWrap.textContent = toKES(getCartSubtotal());
}

function setupCartPanelEvents() {
  if (!cartItemsWrap) return;

  cartItemsWrap.addEventListener("change", (event) => {
    const input = event.target.closest("input[data-qty-for]");
    if (!input) return;
    updateQuantity(input.dataset.qtyFor, input.value);
    renderCartPanel();
  });

  cartItemsWrap.addEventListener("click", (event) => {
    const removeButton = event.target.closest("button[data-remove-item]");
    if (!removeButton) return;
    removeFromCart(removeButton.dataset.removeItem);
    renderCartPanel();
  });

  const clearCartBtn = document.getElementById("clearCartBtn");
  if (clearCartBtn) {
    clearCartBtn.addEventListener("click", () => {
      clearCart();
      renderCartPanel();
    });
  }
}

function renderCheckoutSummary() {
  const checkoutItems = document.getElementById("checkoutItems");
  const checkoutTotal = document.getElementById("checkoutTotal");
  if (!checkoutItems || !checkoutTotal) return;

  const items = getCartDetails();
  if (!items.length) {
    checkoutItems.innerHTML = `<p class="muted">Your cart is empty. Please add a vehicle before checkout.</p>`;
    checkoutTotal.textContent = toKES(0);
    return;
  }

  checkoutItems.innerHTML = items
    .map((item) => `<p>${item.product.name} × ${item.qty} <strong>${toKES(item.total)}</strong></p>`)
    .join("");

  checkoutTotal.textContent = toKES(getCartSubtotal());
}

function setupCheckoutForm() {
  const checkoutForm = document.getElementById("checkoutForm");
  const resultWrap = document.getElementById("checkoutResult");
  if (!checkoutForm || !resultWrap) return;
  let checkoutFeedbackTimeoutId;

  const setCheckoutFeedback = (message, type = "error", isHtml = false) => {
    if (checkoutFeedbackTimeoutId) {
      window.clearTimeout(checkoutFeedbackTimeoutId);
    }

    resultWrap.classList.remove("checkout-feedback-fading");
    resultWrap.classList.remove("checkout-feedback-success", "checkout-feedback-error");
    resultWrap.classList.add(type === "success" ? "checkout-feedback-success" : "checkout-feedback-error");
    if (isHtml) {
      resultWrap.innerHTML = message;
    } else {
      resultWrap.textContent = message;
    }
    resultWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });

    if (type === "success") {
      checkoutFeedbackTimeoutId = window.setTimeout(() => {
        resultWrap.classList.add("checkout-feedback-fading");
        window.setTimeout(() => {
          resultWrap.textContent = "";
          resultWrap.classList.remove("checkout-feedback-success", "checkout-feedback-fading");
        }, 450);
      }, 7000);
    }
  };

  checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const cooldown = isOnCooldown(CHECKOUT_COOLDOWN_KEY, 20000);
    if (cooldown.blocked) {
      setCheckoutFeedback(`Please wait ${cooldown.secondsLeft} seconds before submitting another order.`);
      return;
    }

    const cartItems = getCartDetails();
    if (!cartItems.length) {
      setCheckoutFeedback("Cart is empty. Add at least one vehicle before placing order.");
      return;
    }

    const unavailableItem = cartItems.find((item) => item.availability === "sold");
    if (unavailableItem) {
      setCheckoutFeedback(`${unavailableItem.product.name} is no longer available. Remove it from cart to continue.`);
      return;
    }

    const customerName = safeText(checkoutForm.customerName.value.trim());
    const customerEmail = safeText(checkoutForm.customerEmail.value.trim());
    const customerPhone = safeText(checkoutForm.customerPhone.value.trim());
    const deliveryMode = safeText(checkoutForm.deliveryMode.value);
    const paymentMode = safeText(checkoutForm.paymentMode.value);
    const acceptTerms = checkoutForm.acceptTerms.checked;

    if (!customerName || !customerEmail || !customerPhone || !deliveryMode || !paymentMode) {
      setCheckoutFeedback("Please complete all checkout fields.");
      return;
    }

    if (!isValidEmail(customerEmail)) {
      setCheckoutFeedback("Please enter a valid email address.");
      return;
    }

    if (!isValidPhone(customerPhone)) {
      setCheckoutFeedback("Please enter a valid Kenyan phone number (e.g. 0797670230 or +254797670230).");
      return;
    }

    if (!acceptTerms) {
      setCheckoutFeedback("You must accept Terms of Sale and Privacy Policy to continue.");
      return;
    }

    const orderId = `VVC-${Date.now().toString().slice(-8)}`;
    const orderPayload = {
      orderId,
      createdAt: new Date().toISOString(),
      customerName,
      customerEmail,
      customerPhone,
      deliveryMode,
      paymentMode,
      items: cartItems,
      total: getCartSubtotal(),
      status: "pending-verification"
    };

    const existingOrders = getOrders();
    existingOrders.push(orderPayload);
    saveOrders(existingOrders);
    let serverSaved = true;
    try {
      await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify(orderPayload)
      });
    } catch {
      serverSaved = false;
    }
    setCooldownNow(CHECKOUT_COOLDOWN_KEY);

    clearCart();
    renderShopGrid();
    renderCars();
    renderCheckoutSummary();
    setCheckoutFeedback(`✅ Order ${orderId} placed successfully. Our sales team will contact you shortly for verification and payment confirmation. <a href="orders.html">View Orders</a>. Quick contact: <a href="https://wa.me/254797670230?text=Hello%20Velocity%20Car%20Ventures%2C%20I%20have%20placed%20order%20${orderId}" target="_blank" rel="noopener noreferrer">WhatsApp</a> or <a href="mailto:omondijosephat24@gmail.com?subject=Order%20${orderId}%20Follow-up">Email</a>.${serverSaved ? "" : " <span class=\"status-sold\">Server sync pending (offline mode).</span>"}`,"success",true);
    checkoutForm.reset();
  });
}

function renderOrdersAdmin() {
  const ordersWrap = document.getElementById("ordersList");
  const ordersCount = document.getElementById("ordersCount");
  const ordersSearch = document.getElementById("ordersSearch");
  const ordersStatusFilter = document.getElementById("ordersStatusFilter");
  if (!ordersWrap) return;

  const orders = getOrders().sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });

  const query = String(ordersSearch?.value || "").trim().toLowerCase();
  const statusFilter = String(ordersStatusFilter?.value || "all");
  const filteredOrders = orders.filter((order) => {
    const customerName = String(order.customerName || "").toLowerCase();
    const customerEmail = String(order.customerEmail || "").toLowerCase();
    const orderId = String(order.orderId || "").toLowerCase();
    const statusMatches = statusFilter === "all" ? true : order.status === statusFilter;
    const textMatches = !query || customerName.includes(query) || customerEmail.includes(query) || orderId.includes(query);
    return statusMatches && textMatches;
  });

  if (ordersCount) {
    if (query || statusFilter !== "all") {
      ordersCount.textContent = `Showing ${filteredOrders.length} of ${orders.length} orders`;
    } else {
      const label = orders.length === 1 ? "order" : "orders";
      ordersCount.textContent = `${orders.length} ${label} found`;
    }
  }

  if (!orders.length) {
    ordersWrap.innerHTML = `<p class="muted">No orders submitted yet.</p>`;
    return;
  }

  if (!filteredOrders.length) {
    ordersWrap.innerHTML = `<p class="muted">No orders match your current filters.</p>`;
    return;
  }

  ordersWrap.innerHTML = filteredOrders
    .map((order, index) => {
      const submittedAt = order.createdAt ? new Date(order.createdAt).toLocaleString() : "Unknown time";
      const items = Array.isArray(order.items) ? order.items : [];
      const itemLines = items.length
        ? items
            .map((item) => {
              const itemName = safeText(item?.product?.name || "Vehicle");
              const itemQty = Number(item?.qty) || 1;
              const itemTotal = Number(item?.total) || 0;
              return `<li>${itemName} × ${itemQty} — ${toKES(itemTotal)}</li>`;
            })
            .join("")
        : "<li>No item details available.</li>";

      const currentStatus = ORDER_STATUSES.includes(order.status) ? order.status : "pending-verification";
      const statusOptions = ORDER_STATUSES
        .map((status) => {
          const selected = status === currentStatus ? "selected" : "";
          return `<option value="${status}" ${selected}>${formatStatusLabel(status)}</option>`;
        })
        .join("");

      return `
        <article class="card submitted-message-item">
          <p><strong>Order #${index + 1}</strong></p>
          <p><strong>Order ID:</strong> ${safeText(order.orderId || "N/A")}</p>
          <p><strong>Customer:</strong> ${safeText(order.customerName || "N/A")}</p>
          <p><strong>Email:</strong> ${safeText(order.customerEmail || "N/A")}</p>
          <p><strong>Phone:</strong> ${safeText(order.customerPhone || "N/A")}</p>
          <p><strong>Delivery:</strong> ${safeText(order.deliveryMode || "N/A")}</p>
          <p><strong>Payment:</strong> ${safeText(order.paymentMode || "N/A")}</p>
          <p><strong>Total:</strong> ${toKES(Number(order.total) || 0)}</p>
          <p class="muted small"><strong>Submitted:</strong> ${safeText(submittedAt)}</p>
          <label class="small" for="status-${safeText(order.orderId || String(index))}">Order Status</label>
          <select id="status-${safeText(order.orderId || String(index))}" data-order-status="${safeText(order.orderId || "")}">
            ${statusOptions}
          </select>
          <button class="btn btn-sm" type="button" data-mark-sold="${safeText(order.orderId || "")}">Mark Ordered Items as Sold</button>
          <button class="btn btn-secondary btn-sm" type="button" data-delete-order="${safeText(order.orderId || "")}">Delete Order</button>
          <ul>
            ${itemLines}
          </ul>
        </article>
      `;
    })
    .join("");
}

function showOrdersFeedback(node, message) {
  if (!node) return;
  node.textContent = message;

  if (ordersFeedbackTimeoutId) {
    window.clearTimeout(ordersFeedbackTimeoutId);
  }

  ordersFeedbackTimeoutId = window.setTimeout(() => {
    node.textContent = "";
  }, 3500);
}

function exportOrdersAsCsv() {
  const orders = getOrders();
  if (!orders.length) return false;

  const rows = [
    ["orderId", "createdAt", "customerName", "customerEmail", "customerPhone", "deliveryMode", "paymentMode", "status", "total"]
  ];

  orders.forEach((order) => {
    rows.push([
      String(order.orderId || ""),
      String(order.createdAt || ""),
      String(order.customerName || ""),
      String(order.customerEmail || ""),
      String(order.customerPhone || ""),
      String(order.deliveryMode || ""),
      String(order.paymentMode || ""),
      String(order.status || ""),
      String(order.total || "")
    ]);
  });

  const csv = rows
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `velocity-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  return true;
}

function hasOrdersAdminAccess() {
  return sessionStorage.getItem(ORDERS_AUTH_KEY) === "granted";
}

function setOrdersAdminAccess(granted) {
  if (granted) {
    sessionStorage.setItem(ORDERS_AUTH_KEY, "granted");
  } else {
    sessionStorage.removeItem(ORDERS_AUTH_KEY);
    setSavedAdminToken("");
  }
}

function renderOrdersAccessState() {
  const gate = document.getElementById("ordersAuthGate");
  const content = document.getElementById("ordersAdminContent");
  const granted = hasOrdersAdminAccess();
  if (gate) {
    gate.style.display = granted ? "none" : "block";
  }
  if (content) {
    content.style.display = granted ? "block" : "none";
  }
  return granted;
}

function setupOrdersAdmin() {
  const ordersWrap = document.getElementById("ordersList");
  const clearOrdersBtn = document.getElementById("clearOrdersBtn");
  const unlockBtn = document.getElementById("unlockOrdersBtn");
  const lockBtn = document.getElementById("lockOrdersBtn");
  const exportBtn = document.getElementById("exportOrdersBtn");
  const ordersSearch = document.getElementById("ordersSearch");
  const ordersStatusFilter = document.getElementById("ordersStatusFilter");
  const ordersFeedback = document.getElementById("ordersFeedback");
  if (!ordersWrap) return;

  if (unlockBtn && !unlockBtn.dataset.bound) {
    unlockBtn.dataset.bound = "true";
    unlockBtn.addEventListener("click", async () => {
      const username = window.prompt("Enter admin username:", "admin");
      if (!username) {
        showOrdersFeedback(ordersFeedback, "Login cancelled.");
        return;
      }

      const password = window.prompt("Enter admin password:");
      if (!password) {
        showOrdersFeedback(ordersFeedback, "Login cancelled.");
        return;
      }

      try {
        await loginAdminViaApi(username, password);
        setOrdersAdminAccess(true);
        renderOrdersAccessState();
        await syncOrdersFromServer();
        await syncInventoryFromServer();
        renderOrdersAdmin();
        showOrdersFeedback(ordersFeedback, "Orders admin unlocked.");
      } catch {
        const serverVerified = await verifyAdminPinViaApi(password);
        if (serverVerified) {
          setOrdersAdminAccess(true);
          renderOrdersAccessState();
          await syncOrdersFromServer();
          await syncInventoryFromServer();
          renderOrdersAdmin();
          showOrdersFeedback(ordersFeedback, "Orders admin unlocked (legacy mode).");
        } else {
          showOrdersFeedback(ordersFeedback, "Invalid admin credentials.");
        }
      }
    });
  }

  if (lockBtn && !lockBtn.dataset.bound) {
    lockBtn.dataset.bound = "true";
    lockBtn.addEventListener("click", () => {
      setOrdersAdminAccess(false);
      renderOrdersAccessState();
      showOrdersFeedback(ordersFeedback, "Orders admin locked.");
    });
  }

  if (ordersSearch && !ordersSearch.dataset.bound) {
    ordersSearch.dataset.bound = "true";
    ordersSearch.addEventListener("input", () => {
      if (!hasOrdersAdminAccess()) return;
      renderOrdersAdmin();
    });
  }

  if (ordersStatusFilter && !ordersStatusFilter.dataset.bound) {
    ordersStatusFilter.dataset.bound = "true";
    ordersStatusFilter.addEventListener("change", () => {
      if (!hasOrdersAdminAccess()) return;
      renderOrdersAdmin();
    });
  }

  if (exportBtn && !exportBtn.dataset.bound) {
    exportBtn.dataset.bound = "true";
    exportBtn.addEventListener("click", async () => {
      if (!hasOrdersAdminAccess()) {
        showOrdersFeedback(ordersFeedback, "Unlock orders admin first.");
        return;
      }
      await syncOrdersFromServer();
      const exported = exportOrdersAsCsv();
      showOrdersFeedback(ordersFeedback, exported ? "Orders exported to CSV." : "No orders available to export.");
    });
  }

  const granted = renderOrdersAccessState();
  if (!granted) return;

  syncOrdersFromServer().then(() => {
    renderOrdersAdmin();
  });

  if (!ordersWrap.dataset.bound) {
    ordersWrap.dataset.bound = "true";
    ordersWrap.addEventListener("change", async (event) => {
      const statusInput = event.target.closest("select[data-order-status]");
      if (!statusInput) return;
      const orderId = statusInput.dataset.orderStatus;
      const nextStatus = statusInput.value;
      if (!orderId || !ORDER_STATUSES.includes(nextStatus)) return;

      const orders = getOrders();
      const target = orders.find((order) => order.orderId === orderId);
      if (!target) return;

      target.status = nextStatus;
      saveOrders(orders);
      try {
        await apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus })
        });
      } catch {
        showOrdersFeedback(ordersFeedback, "Status updated locally; server sync pending.");
      }
      renderOrdersAdmin();
      showOrdersFeedback(ordersFeedback, `Order status updated to ${formatStatusLabel(nextStatus)}.`);
    });

    ordersWrap.addEventListener("click", async (event) => {
      const markSoldButton = event.target.closest("button[data-mark-sold]");
      if (markSoldButton) {
        const orderId = markSoldButton.dataset.markSold;
        if (!orderId) return;

        const orders = getOrders();
        const order = orders.find((entry) => entry.orderId === orderId);
        if (!order) return;

        const items = Array.isArray(order.items) ? order.items : [];
        if (!items.length) {
          showOrdersFeedback(ordersFeedback, "No items found on this order.");
          return;
        }

        const statusMap = getInventoryStatusMap();
        items.forEach((item) => {
          if (item?.productId) {
            statusMap[item.productId] = "sold";
          }
        });
        saveInventoryStatusMap(statusMap);
        remoteInventoryMap = { ...remoteInventoryMap, ...statusMap };
        try {
          await apiRequest(`/orders/${encodeURIComponent(orderId)}/mark-sold`, {
            method: "POST"
          });
          await syncInventoryFromServer();
        } catch {
          showOrdersFeedback(ordersFeedback, "Items marked sold locally; server sync pending.");
        }
        renderShopGrid();
        renderCars();
        renderCartPanel();
        renderCheckoutSummary();
        renderOrdersAdmin();
        showOrdersFeedback(ordersFeedback, "Ordered items marked as sold.");
        return;
      }

      const deleteButton = event.target.closest("button[data-delete-order]");
      if (!deleteButton) return;

      const orderId = deleteButton.dataset.deleteOrder;
      if (!orderId) return;
      const shouldDelete = window.confirm("Are you sure you want to delete this order?");
      if (!shouldDelete) return;

      const orders = getOrders();
      const remainingOrders = orders.filter((order) => order.orderId !== orderId);
      saveOrders(remainingOrders);
      try {
        await apiRequest(`/orders/${encodeURIComponent(orderId)}`, {
          method: "DELETE"
        });
      } catch {
        showOrdersFeedback(ordersFeedback, "Order deleted locally; server sync pending.");
      }
      renderOrdersAdmin();
      showOrdersFeedback(ordersFeedback, "Order deleted successfully.");
    });
  }

  if (clearOrdersBtn && !clearOrdersBtn.dataset.bound) {
    clearOrdersBtn.dataset.bound = "true";
    clearOrdersBtn.addEventListener("click", async () => {
      const shouldClear = window.confirm("Are you sure you want to clear all orders?");
      if (!shouldClear) return;
      localStorage.removeItem(ORDER_KEY);
      try {
        await apiRequest("/orders", {
          method: "DELETE"
        });
      } catch {
        showOrdersFeedback(ordersFeedback, "Orders cleared locally; server sync pending.");
      }
      renderOrdersAdmin();
      showOrdersFeedback(ordersFeedback, "All orders cleared successfully.");
    });
  }

  renderOrdersAdmin();
}

function showContactAdminFeedback(node, message) {
  if (!node) return;
  node.textContent = message;

  if (contactFeedbackTimeoutId) {
    window.clearTimeout(contactFeedbackTimeoutId);
  }

  contactFeedbackTimeoutId = window.setTimeout(() => {
    node.textContent = "";
  }, 3500);
}

function renderContactAdminAccessState() {
  const gate = document.getElementById("contactAuthGate");
  const content = document.getElementById("contactAdminContent");
  const granted = hasOrdersAdminAccess();
  if (gate) {
    gate.style.display = granted ? "none" : "block";
  }
  if (content) {
    content.style.display = granted ? "block" : "none";
  }
  return granted;
}

function getLocalContactMessages() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONTACT_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveLocalContactMessages(messages) {
  localStorage.setItem(CONTACT_KEY, JSON.stringify(messages));
}

function exportContactMessagesAsCsv(messages) {
  if (!messages.length) return false;

  const rows = [["id", "createdAt", "name", "email", "message"]];
  messages.forEach((item) => {
    rows.push([
      String(item.id || ""),
      String(item.createdAt || ""),
      String(item.name || ""),
      String(item.email || ""),
      String(item.message || "")
    ]);
  });

  const csv = rows
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `velocity-contact-messages-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  return true;
}

function setupContactAdmin() {
  const listWrap = document.getElementById("contactAdminList");
  const countWrap = document.getElementById("contactAdminCount");
  const feedback = document.getElementById("contactAdminFeedback");
  const unlockBtn = document.getElementById("unlockContactAdminBtn");
  const lockBtn = document.getElementById("lockContactAdminBtn");
  const searchInput = document.getElementById("contactAdminSearch");
  const exportBtn = document.getElementById("exportContactBtn");
  const clearBtn = document.getElementById("clearContactBtn");
  if (!listWrap) return;

  let cachedMessages = [];

  const renderList = () => {
    const query = String(searchInput?.value || "").trim().toLowerCase();
    const sorted = [...cachedMessages].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });

    const filtered = query
      ? sorted.filter((entry) => {
          const id = String(entry.id || "").toLowerCase();
          const name = String(entry.name || "").toLowerCase();
          const email = String(entry.email || "").toLowerCase();
          const message = String(entry.message || "").toLowerCase();
          return id.includes(query) || name.includes(query) || email.includes(query) || message.includes(query);
        })
      : sorted;

    if (countWrap) {
      if (query) {
        countWrap.textContent = `Showing ${filtered.length} of ${sorted.length} messages`;
      } else {
        const label = sorted.length === 1 ? "message" : "messages";
        countWrap.textContent = `${sorted.length} ${label} found`;
      }
    }

    if (!filtered.length) {
      listWrap.innerHTML = `<p class="muted">No messages match your search.</p>`;
      return;
    }

    listWrap.innerHTML = filtered
      .map((entry, index) => {
        const submittedAt = entry.createdAt ? new Date(entry.createdAt).toLocaleString() : "Unknown time";
        return `
          <article class="card submitted-message-item">
            <p><strong>Message #${index + 1}</strong></p>
            <p><strong>ID:</strong> ${safeText(entry.id || "N/A")}</p>
            <p><strong>Name:</strong> ${safeText(entry.name || "N/A")}</p>
            <p><strong>Email:</strong> ${safeText(entry.email || "N/A")}</p>
            <p><strong>Message:</strong> ${safeText(entry.message || "")}</p>
            <p class="muted small"><strong>Submitted:</strong> ${safeText(submittedAt)}</p>
            <button class="btn btn-secondary btn-sm" type="button" data-delete-contact="${safeText(entry.id || "")}">Delete Message</button>
          </article>
        `;
      })
      .join("");
  };

  const refreshMessages = async () => {
    try {
      const result = await apiRequest("/contact", { method: "GET" });
      const messages = Array.isArray(result?.messages) ? result.messages : [];
      cachedMessages = messages;
      saveLocalContactMessages(messages);
    } catch {
      cachedMessages = getLocalContactMessages();
    }
    renderList();
  };

  if (unlockBtn && !unlockBtn.dataset.bound) {
    unlockBtn.dataset.bound = "true";
    unlockBtn.addEventListener("click", async () => {
      const username = window.prompt("Enter admin username:", "admin");
      if (!username) {
        showContactAdminFeedback(feedback, "Login cancelled.");
        return;
      }

      const password = window.prompt("Enter admin password:");
      if (!password) {
        showContactAdminFeedback(feedback, "Login cancelled.");
        return;
      }

      try {
        await loginAdminViaApi(username, password);
        setOrdersAdminAccess(true);
        renderContactAdminAccessState();
        await refreshMessages();
        showContactAdminFeedback(feedback, "Messages admin unlocked.");
      } catch {
        const serverVerified = await verifyAdminPinViaApi(password);
        if (serverVerified) {
          setOrdersAdminAccess(true);
          renderContactAdminAccessState();
          await refreshMessages();
          showContactAdminFeedback(feedback, "Messages admin unlocked (legacy mode).");
        } else {
          showContactAdminFeedback(feedback, "Invalid admin credentials.");
        }
      }
    });
  }

  if (lockBtn && !lockBtn.dataset.bound) {
    lockBtn.dataset.bound = "true";
    lockBtn.addEventListener("click", () => {
      setOrdersAdminAccess(false);
      renderContactAdminAccessState();
      showContactAdminFeedback(feedback, "Messages admin locked.");
    });
  }

  if (searchInput && !searchInput.dataset.bound) {
    searchInput.dataset.bound = "true";
    searchInput.addEventListener("input", () => {
      if (!hasOrdersAdminAccess()) return;
      renderList();
    });
  }

  if (exportBtn && !exportBtn.dataset.bound) {
    exportBtn.dataset.bound = "true";
    exportBtn.addEventListener("click", async () => {
      if (!hasOrdersAdminAccess()) {
        showContactAdminFeedback(feedback, "Unlock messages admin first.");
        return;
      }
      await refreshMessages();
      const exported = exportContactMessagesAsCsv(cachedMessages);
      showContactAdminFeedback(feedback, exported ? "Messages exported to CSV." : "No messages available to export.");
    });
  }

  if (clearBtn && !clearBtn.dataset.bound) {
    clearBtn.dataset.bound = "true";
    clearBtn.addEventListener("click", async () => {
      if (!hasOrdersAdminAccess()) {
        showContactAdminFeedback(feedback, "Unlock messages admin first.");
        return;
      }

      const shouldClear = window.confirm("Are you sure you want to clear all contact messages?");
      if (!shouldClear) return;

      cachedMessages = [];
      saveLocalContactMessages([]);
      try {
        await apiRequest("/contact", { method: "DELETE" });
      } catch {
        showContactAdminFeedback(feedback, "Messages cleared locally; server sync pending.");
      }
      renderList();
      showContactAdminFeedback(feedback, "All contact messages cleared successfully.");
    });
  }

  if (!listWrap.dataset.bound) {
    listWrap.dataset.bound = "true";
    listWrap.addEventListener("click", async (event) => {
      const deleteBtn = event.target.closest("button[data-delete-contact]");
      if (!deleteBtn) return;
      if (!hasOrdersAdminAccess()) {
        showContactAdminFeedback(feedback, "Unlock messages admin first.");
        return;
      }

      const messageId = deleteBtn.dataset.deleteContact;
      if (!messageId) return;

      const shouldDelete = window.confirm("Are you sure you want to delete this message?");
      if (!shouldDelete) return;

      cachedMessages = cachedMessages.filter((entry) => entry.id !== messageId);
      saveLocalContactMessages(cachedMessages);
      try {
        await apiRequest(`/contact/${encodeURIComponent(messageId)}`, { method: "DELETE" });
      } catch {
        showContactAdminFeedback(feedback, "Message deleted locally; server sync pending.");
      }
      renderList();
      showContactAdminFeedback(feedback, "Message deleted successfully.");
    });
  }

  const granted = renderContactAdminAccessState();
  if (!granted) return;

  refreshMessages();
}

function setupContactForm() {
  const form = document.getElementById("contactForm");
  const feedback = document.getElementById("formFeedback");
  if (!form || !feedback) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const cooldown = isOnCooldown(CONTACT_COOLDOWN_KEY, 15000);
    if (cooldown.blocked) {
      feedback.textContent = `Please wait ${cooldown.secondsLeft} seconds before sending another message.`;
      return;
    }

    const name = safeText(form.name.value.trim());
    const email = safeText(form.email.value.trim());
    const message = safeText(form.message.value.trim());

    if (!name || !email || !message) {
      feedback.textContent = "Please fill in all fields before submitting.";
      return;
    }

    if (name.length < 2) {
      feedback.textContent = "Please enter your full name.";
      return;
    }

    if (!isValidEmail(email)) {
      feedback.textContent = "Please enter a valid email address.";
      return;
    }

    if (message.length < 10) {
      feedback.textContent = "Please provide a bit more detail in your message.";
      return;
    }

    const contactMessage = {
      id: `MSG-${Date.now().toString().slice(-8)}`,
      createdAt: new Date().toISOString(),
      name,
      email,
      message
    };

    const existingMessages = JSON.parse(localStorage.getItem(CONTACT_KEY) || "[]");
    existingMessages.push(contactMessage);
    localStorage.setItem(CONTACT_KEY, JSON.stringify(existingMessages));
    let serverSaved = true;
    try {
      await apiRequest("/contact", {
        method: "POST",
        body: JSON.stringify(contactMessage)
      });
    } catch {
      serverSaved = false;
    }
    setCooldownNow(CONTACT_COOLDOWN_KEY);
    renderSubmittedMessages();

    feedback.textContent = serverSaved
      ? "Thank you! Your message has been submitted successfully."
      : "Thank you! Message saved locally; server sync will retry when backend is online.";
    form.reset();
  });
}

function renderSubmittedMessages() {
  const wrap = document.getElementById("submittedMessages");
  const clearButton = document.getElementById("clearSubmittedMessages");
  const searchInput = document.getElementById("messageSearch");
  const clearSearchButton = document.getElementById("clearMessageSearch");
  const messageCount = document.getElementById("messageCount");
  if (!wrap) return;

  let messages = [];
  try {
    const saved = JSON.parse(localStorage.getItem(CONTACT_KEY) || "[]");
    messages = Array.isArray(saved) ? saved : [];
  } catch {
    messages = [];
  }

  if (!messages.length) {
    if (messageCount) messageCount.textContent = "0 messages found";
    wrap.innerHTML = `<p class="muted">No submitted messages yet.</p>`;
  } else {
    const query = (searchInput?.value || "").trim().toLowerCase();
    const latest = [...messages].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });
    const filtered = query
      ? latest.filter((entry) => {
          const name = String(entry.name || "").toLowerCase();
          const email = String(entry.email || "").toLowerCase();
          const message = String(entry.message || "").toLowerCase();
          return name.includes(query) || email.includes(query) || message.includes(query);
        })
      : latest;

    if (!filtered.length) {
      if (messageCount) {
        if (query) {
          messageCount.textContent = `Showing 0 of ${latest.length} messages`;
        } else {
          messageCount.textContent = "0 messages found";
        }
      }
      wrap.innerHTML = `<p class="muted">No messages match your search.</p>`;
      return;
    }

    if (messageCount) {
      if (query) {
        messageCount.textContent = `Showing ${filtered.length} of ${latest.length} messages`;
      } else {
        const label = filtered.length === 1 ? "message" : "messages";
        messageCount.textContent = `${filtered.length} ${label} found`;
      }
    }

    wrap.innerHTML = filtered
      .map(
        (entry, index) => {
          const submittedAt = entry.createdAt
            ? new Date(entry.createdAt).toLocaleString()
            : "Unknown time";
          return `
          <div class="card submitted-message-item">
            <p><strong>Message #${index + 1}</strong></p>
            <p><strong>Name:</strong> ${safeText(entry.name || "")}</p>
            <p><strong>Email:</strong> ${safeText(entry.email || "")}</p>
            <p><strong>Message:</strong> ${safeText(entry.message || "")}</p>
            <p class="muted small"><strong>Submitted:</strong> ${safeText(submittedAt)}</p>
          </div>
        `;
        }
      )
      .join("");
  }

  if (searchInput && !searchInput.dataset.bound) {
    searchInput.dataset.bound = "true";
    searchInput.addEventListener("input", () => {
      renderSubmittedMessages();
    });
  }

  if (clearSearchButton && !clearSearchButton.dataset.bound) {
    clearSearchButton.dataset.bound = "true";
    clearSearchButton.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      renderSubmittedMessages();
    });
  }

  if (clearButton && !clearButton.dataset.bound) {
    clearButton.dataset.bound = "true";
    clearButton.addEventListener("click", () => {
      localStorage.removeItem(CONTACT_KEY);
      if (searchInput) searchInput.value = "";
      renderSubmittedMessages();
    });
  }
}

function setupVisualEffects() {
  const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealTargets = document.querySelectorAll(".section, .card, .hero-card, .grid-3 > article");
  if (revealTargets.length) {
    revealTargets.forEach((node) => node.classList.add("reveal"));

    if (prefersReducedMotion) {
      revealTargets.forEach((node) => node.classList.add("revealed"));
    } else {
      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("revealed");
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12 }
        );

        revealTargets.forEach((node) => observer.observe(node));
      } else {
        revealTargets.forEach((node) => node.classList.add("revealed"));
      }
    }
  }

  const hero = document.querySelector(".hero");
  if (hero && !hero.dataset.parallaxBound && !prefersReducedMotion) {
    hero.dataset.parallaxBound = "true";
    let rafId;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const offset = window.scrollY * 0.18;
        hero.style.backgroundPosition = `center ${offset}px`;
        rafId = null;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
  }
}

function setupMobileNavigation() {
  const navWraps = document.querySelectorAll(".nav-wrap");
  if (!navWraps.length) return;

  document.body.classList.add("has-mobile-nav");

  navWraps.forEach((wrap, index) => {
    const nav = wrap.querySelector("nav");
    const navLinks = wrap.querySelector(".nav-links");
    if (!nav || !navLinks) return;

    if (!navLinks.id) {
      navLinks.id = `primary-nav-${index + 1}`;
    }

    let toggle = wrap.querySelector(".nav-toggle");
    if (!toggle) {
      toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "nav-toggle";
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
      toggle.innerHTML = '<span class="nav-toggle-bar"></span><span class="nav-toggle-bar"></span><span class="nav-toggle-bar"></span>';
      wrap.insertBefore(toggle, nav);
    }

    toggle.setAttribute("aria-controls", navLinks.id);

    const closeMenu = () => {
      nav.classList.remove("mobile-open");
      toggle.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
    };

    const openMenu = () => {
      nav.classList.add("mobile-open");
      toggle.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close navigation menu");
    };

    if (!toggle.dataset.bound) {
      toggle.dataset.bound = "true";
      toggle.addEventListener("click", () => {
        const isOpen = nav.classList.contains("mobile-open");
        if (isOpen) {
          closeMenu();
        } else {
          openMenu();
        }
      });
    }

    if (!nav.dataset.mobileBound) {
      nav.dataset.mobileBound = "true";
      nav.addEventListener("click", (event) => {
        const target = event.target;
        if (target instanceof Element && target.closest("a")) {
          closeMenu();
        }
      });
    }

    if (!wrap.dataset.escapeBound) {
      wrap.dataset.escapeBound = "true";
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          closeMenu();
        }
      });
    }

    if (!wrap.dataset.resizeBound) {
      wrap.dataset.resizeBound = "true";
      window.addEventListener("resize", () => {
        if (window.innerWidth > 760) {
          closeMenu();
        }
      });
    }
  });
}

renderFilters();
renderCars();
renderShopGrid();
renderCartPanel();
renderCheckoutSummary();
setupAddToCartEvents();
setupCartPanelEvents();
setupCheckoutForm();
setupOrdersAdmin();
setupContactAdmin();
setupContactForm();
setupVisualEffects();
setupMobileNavigation();
renderSubmittedMessages();
updateCartCount();
syncInventoryFromServer();
