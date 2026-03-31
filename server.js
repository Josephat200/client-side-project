const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const sqlite3 = require("sqlite3").verbose();
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

try {
  require("dotenv").config();
} catch {
  // dotenv is optional; process.env may be provided by hosting environment
}

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || "2406";
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeMe123!";
const JWT_SECRET = process.env.JWT_SECRET || "change-this-secret";
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";

if (JWT_SECRET === "change-this-secret") {
  console.warn("[SECURITY] JWT_SECRET is using default value. Set a strong value in environment variables.");
}

if (ADMIN_PASSWORD === "ChangeMe123!") {
  console.warn("[SECURITY] ADMIN_PASSWORD is using default value. Set a strong value in environment variables.");
}

const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new sqlite3.Database(path.join(dataDir, "velocity.db"));

app.use(helmet());
app.use(
  cors({
    origin: ALLOWED_ORIGIN === "*" ? true : ALLOWED_ORIGIN.split(",").map((origin) => origin.trim()),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "x-admin-pin"]
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Try again later." }
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down." }
});

app.use("/api", apiLimiter);

function run(query, params = []) {
  return new Promise((resolve, reject) => {
    db.run(query, params, function onRun(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function all(query, params = []) {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function get(query, params = []) {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function isValidPhone(phone) {
  const normalized = String(phone || "").replace(/\s+/g, "");
  return /^(\+?254|0)\d{9}$/.test(normalized);
}

function sanitizeText(text, maxLength = 200) {
  return String(text || "").trim().slice(0, maxLength);
}

async function logAdminAction({ adminUser, action, target, ipAddress }) {
  try {
    await run(
      `INSERT INTO admin_audit_logs (id, createdAt, adminUser, action, target, ipAddress)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        new Date().toISOString(),
        sanitizeText(adminUser, 120),
        sanitizeText(action, 120),
        sanitizeText(target, 180),
        sanitizeText(ipAddress, 120)
      ]
    );
  } catch {
    // no-op: logging should never break business flow
  }
}

async function initDb() {
  await run(`
    CREATE TABLE IF NOT EXISTS orders (
      orderId TEXT PRIMARY KEY,
      createdAt TEXT NOT NULL,
      customerName TEXT NOT NULL,
      customerEmail TEXT NOT NULL,
      customerPhone TEXT NOT NULL,
      deliveryMode TEXT NOT NULL,
      paymentMode TEXT NOT NULL,
      total REAL NOT NULL,
      status TEXT NOT NULL,
      itemsJson TEXT NOT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      createdAt TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS inventory_status (
      productId TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS admin_users (
      username TEXT PRIMARY KEY,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL,
      isActive INTEGER NOT NULL,
      createdAt TEXT NOT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      createdAt TEXT NOT NULL,
      adminUser TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      ipAddress TEXT NOT NULL
    )
  `);

  const existingAdmin = await get("SELECT username FROM admin_users WHERE username = ?", [ADMIN_USER]);
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await run(
      `INSERT INTO admin_users (username, passwordHash, role, isActive, createdAt)
       VALUES (?, ?, 'admin', 1, ?)`,
      [ADMIN_USER, passwordHash, new Date().toISOString()]
    );
  }
}

function safeStatus(status) {
  const allowed = ["pending-verification", "confirmed", "paid", "shipped", "completed"];
  return allowed.includes(status) ? status : "pending-verification";
}

function normalizeOrder(input) {
  const orderId = sanitizeText(input.orderId, 60);
  const createdAt = sanitizeText(input.createdAt || new Date().toISOString(), 50);
  const customerName = sanitizeText(input.customerName, 120);
  const customerEmail = sanitizeText(input.customerEmail, 180);
  const customerPhone = sanitizeText(input.customerPhone, 30);
  const deliveryMode = sanitizeText(input.deliveryMode, 80);
  const paymentMode = sanitizeText(input.paymentMode, 80);
  const total = Number(input.total || 0);
  const status = safeStatus(sanitizeText(input.status || "pending-verification", 40));
  const items = Array.isArray(input.items) ? input.items : [];

  if (!orderId || !customerName || !customerEmail || !customerPhone || !deliveryMode || !paymentMode || !items.length) {
    return null;
  }

  if (!isValidEmail(customerEmail) || !isValidPhone(customerPhone)) {
    return null;
  }

  if (customerName.length < 2 || Number.isNaN(total) || total < 0) {
    return null;
  }

  return {
    orderId,
    createdAt,
    customerName,
    customerEmail,
    customerPhone,
    deliveryMode,
    paymentMode,
    total,
    status,
    itemsJson: JSON.stringify(items)
  };
}

function mapOrderRow(row) {
  return {
    orderId: row.orderId,
    createdAt: row.createdAt,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    deliveryMode: row.deliveryMode,
    paymentMode: row.paymentMode,
    total: Number(row.total || 0),
    status: row.status,
    items: JSON.parse(row.itemsJson || "[]")
  };
}

function createAdminToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "12h" });
}

function verifyAdminToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function readAdminPin(req) {
  const fromHeader = req.headers["x-admin-pin"];
  if (fromHeader) return String(fromHeader).trim();
  const fromBody = req.body && req.body.pin;
  if (fromBody) return String(fromBody).trim();
  return "";
}

function getBearerToken(req) {
  const auth = String(req.headers.authorization || "");
  if (!auth.startsWith("Bearer ")) return "";
  return auth.slice(7).trim();
}

async function requireAdmin(req, res, next) {
  try {
    const token = getBearerToken(req);
    if (token) {
      const decoded = verifyAdminToken(token);
      req.adminUser = decoded.username;
      return next();
    }

    const pin = readAdminPin(req);
    if (pin && pin === ADMIN_PIN) {
      req.adminUser = "legacy-pin-admin";
      return next();
    }

    return res.status(401).json({ error: "Unauthorized" });
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "velocity-api" });
});

app.post("/api/admin/login", authLimiter, async (req, res) => {
  try {
    const username = sanitizeText(req.body?.username, 120);
    const password = String(req.body?.password || "");
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }

    const admin = await get("SELECT username, passwordHash, role, isActive FROM admin_users WHERE username = ?", [username]);
    if (!admin || Number(admin.isActive) !== 1) {
      await logAdminAction({
        adminUser: username || "unknown",
        action: "LOGIN_FAILED",
        target: "admin/login",
        ipAddress: req.ip
      });
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, admin.passwordHash);
    if (!ok) {
      await logAdminAction({
        adminUser: username,
        action: "LOGIN_FAILED",
        target: "admin/login",
        ipAddress: req.ip
      });
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = createAdminToken({ username: admin.username, role: admin.role });
    await logAdminAction({
      adminUser: admin.username,
      action: "LOGIN_SUCCESS",
      target: "admin/login",
      ipAddress: req.ip
    });

    res.json({ ok: true, token, username: admin.username, role: admin.role });
  } catch (error) {
    res.status(500).json({ error: "Failed to login", detail: error.message });
  }
});

app.post("/api/admin/verify", async (req, res) => {
  const token = getBearerToken(req);
  if (token) {
    try {
      const decoded = verifyAdminToken(token);
      return res.json({ ok: true, username: decoded.username, role: decoded.role });
    } catch {
      return res.status(401).json({ ok: false, error: "Invalid token" });
    }
  }

  const pin = readAdminPin(req);
  if (pin === ADMIN_PIN) {
    return res.json({ ok: true, legacy: true });
  }
  return res.status(401).json({ ok: false, error: "Invalid credentials" });
});

app.get("/api/inventory", async (_req, res) => {
  try {
    const rows = await all("SELECT productId, status, updatedAt FROM inventory_status");
    const map = {};
    rows.forEach((row) => {
      map[row.productId] = row.status;
    });
    res.json({ map });
  } catch (error) {
    res.status(500).json({ error: "Failed to load inventory", detail: error.message });
  }
});

app.put("/api/inventory/:productId", requireAdmin, async (req, res) => {
  try {
    const productId = sanitizeText(req.params.productId, 80);
    const status = req.body && req.body.status === "sold" ? "sold" : "available";
    if (!productId) return res.status(400).json({ error: "Invalid productId" });

    await run(
      `INSERT INTO inventory_status (productId, status, updatedAt) VALUES (?, ?, ?)
       ON CONFLICT(productId) DO UPDATE SET status = excluded.status, updatedAt = excluded.updatedAt`,
      [productId, status, new Date().toISOString()]
    );

    await logAdminAction({
      adminUser: req.adminUser || "unknown",
      action: "UPDATE_INVENTORY",
      target: productId,
      ipAddress: req.ip
    });

    res.json({ ok: true, productId, status });
  } catch (error) {
    res.status(500).json({ error: "Failed to update inventory", detail: error.message });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const normalized = normalizeOrder(req.body || {});
    if (!normalized) {
      return res.status(400).json({ error: "Invalid order payload" });
    }

    await run(
      `INSERT INTO orders (orderId, createdAt, customerName, customerEmail, customerPhone, deliveryMode, paymentMode, total, status, itemsJson)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(orderId) DO UPDATE SET
         customerName = excluded.customerName,
         customerEmail = excluded.customerEmail,
         customerPhone = excluded.customerPhone,
         deliveryMode = excluded.deliveryMode,
         paymentMode = excluded.paymentMode,
         total = excluded.total,
         status = excluded.status,
         itemsJson = excluded.itemsJson`,
      [
        normalized.orderId,
        normalized.createdAt,
        normalized.customerName,
        normalized.customerEmail,
        normalized.customerPhone,
        normalized.deliveryMode,
        normalized.paymentMode,
        normalized.total,
        normalized.status,
        normalized.itemsJson
      ]
    );

    res.status(201).json({ ok: true, orderId: normalized.orderId });
  } catch (error) {
    res.status(500).json({ error: "Failed to save order", detail: error.message });
  }
});

app.get("/api/orders", requireAdmin, async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM orders ORDER BY createdAt DESC");
    res.json({ orders: rows.map(mapOrderRow) });
  } catch (error) {
    res.status(500).json({ error: "Failed to load orders", detail: error.message });
  }
});

app.patch("/api/orders/:orderId/status", requireAdmin, async (req, res) => {
  try {
    const orderId = sanitizeText(req.params.orderId, 80);
    const status = safeStatus(sanitizeText(req.body?.status, 60));
    if (!orderId) return res.status(400).json({ error: "Invalid orderId" });

    const result = await run("UPDATE orders SET status = ? WHERE orderId = ?", [status, orderId]);
    if (result.changes === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    await logAdminAction({
      adminUser: req.adminUser || "unknown",
      action: "UPDATE_ORDER_STATUS",
      target: `${orderId}:${status}`,
      ipAddress: req.ip
    });

    res.json({ ok: true, orderId, status });
  } catch (error) {
    res.status(500).json({ error: "Failed to update status", detail: error.message });
  }
});

app.post("/api/orders/:orderId/mark-sold", requireAdmin, async (req, res) => {
  try {
    const orderId = sanitizeText(req.params.orderId, 80);
    if (!orderId) return res.status(400).json({ error: "Invalid orderId" });

    const row = await get("SELECT itemsJson FROM orders WHERE orderId = ?", [orderId]);
    if (!row) return res.status(404).json({ error: "Order not found" });

    const items = JSON.parse(row.itemsJson || "[]");
    for (const item of items) {
      if (!item || !item.productId) continue;
      await run(
        `INSERT INTO inventory_status (productId, status, updatedAt) VALUES (?, 'sold', ?)
         ON CONFLICT(productId) DO UPDATE SET status = 'sold', updatedAt = excluded.updatedAt`,
        [sanitizeText(item.productId, 80), new Date().toISOString()]
      );
    }

    await logAdminAction({
      adminUser: req.adminUser || "unknown",
      action: "MARK_ORDER_ITEMS_SOLD",
      target: orderId,
      ipAddress: req.ip
    });

    res.json({ ok: true, orderId, markedItems: items.length });
  } catch (error) {
    res.status(500).json({ error: "Failed to mark items sold", detail: error.message });
  }
});

app.delete("/api/orders/:orderId", requireAdmin, async (req, res) => {
  try {
    const orderId = sanitizeText(req.params.orderId, 80);
    if (!orderId) return res.status(400).json({ error: "Invalid orderId" });

    const result = await run("DELETE FROM orders WHERE orderId = ?", [orderId]);
    if (result.changes === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    await logAdminAction({
      adminUser: req.adminUser || "unknown",
      action: "DELETE_ORDER",
      target: orderId,
      ipAddress: req.ip
    });

    res.json({ ok: true, orderId });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete order", detail: error.message });
  }
});

app.delete("/api/orders", requireAdmin, async (req, res) => {
  try {
    await run("DELETE FROM orders");

    await logAdminAction({
      adminUser: req.adminUser || "unknown",
      action: "CLEAR_ORDERS",
      target: "orders",
      ipAddress: req.ip
    });

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to clear orders", detail: error.message });
  }
});

app.post("/api/contact", async (req, res) => {
  try {
    const id = sanitizeText(req.body?.id || `MSG-${Date.now().toString().slice(-8)}`, 80);
    const createdAt = sanitizeText(req.body?.createdAt || new Date().toISOString(), 50);
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 180);
    const message = sanitizeText(req.body?.message, 5000);

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Invalid message payload" });
    }

    if (name.length < 2 || message.length < 10 || !isValidEmail(email)) {
      return res.status(400).json({ error: "Invalid message payload" });
    }

    await run(
      `INSERT INTO contact_messages (id, createdAt, name, email, message) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, email = excluded.email, message = excluded.message`,
      [id, createdAt, name, email, message]
    );

    res.status(201).json({ ok: true, id });
  } catch (error) {
    res.status(500).json({ error: "Failed to save contact message", detail: error.message });
  }
});

app.get("/api/contact", requireAdmin, async (_req, res) => {
  try {
    const rows = await all("SELECT * FROM contact_messages ORDER BY createdAt DESC");
    res.json({ messages: rows });
  } catch (error) {
    res.status(500).json({ error: "Failed to load contact messages", detail: error.message });
  }
});

app.delete("/api/contact/:id", requireAdmin, async (req, res) => {
  try {
    const id = sanitizeText(req.params.id, 80);
    if (!id) return res.status(400).json({ error: "Invalid message id" });

    const result = await run("DELETE FROM contact_messages WHERE id = ?", [id]);
    if (result.changes === 0) {
      return res.status(404).json({ error: "Message not found" });
    }

    await logAdminAction({
      adminUser: req.adminUser || "unknown",
      action: "DELETE_CONTACT_MESSAGE",
      target: id,
      ipAddress: req.ip
    });

    res.json({ ok: true, id });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete contact message", detail: error.message });
  }
});

app.delete("/api/contact", requireAdmin, async (req, res) => {
  try {
    await run("DELETE FROM contact_messages");

    await logAdminAction({
      adminUser: req.adminUser || "unknown",
      action: "CLEAR_CONTACT_MESSAGES",
      target: "contact_messages",
      ipAddress: req.ip
    });

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to clear contact messages", detail: error.message });
  }
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Velocity API running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
