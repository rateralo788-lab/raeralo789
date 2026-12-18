import express from "express";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const JWT_SECRET = process.env.JWT_SECRET || "";
const MAX_UPLOAD_MB = Math.max(1, Number(process.env.MAX_UPLOAD_MB || 100));
const DATA_FILE = path.join(here, "data", "videos.json");
const UPLOAD_DIR = path.join(here, "uploads");

if (ADMIN_PASSWORD.length < 12 || JWT_SECRET.length < 32) {
  console.error("Set ADMIN_PASSWORD (12+ characters) and JWT_SECRET (32+ characters).");
  process.exit(1);
}

await fs.mkdir(UPLOAD_DIR, { recursive: true });
await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
try { await fs.access(DATA_FILE); } catch { await fs.writeFile(DATA_FILE, "[]"); }

app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(here, "public")));
app.use("/uploads", express.static(UPLOAD_DIR, {
  setHeaders(res) { res.setHeader("X-Content-Type-Options", "nosniff"); }
}));

const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 8,
  standardHeaders: "draft-7", legacyHeaders: false
});

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!["video/mp4", "video/webm", "video/ogg"].includes(file.mimetype)) {
      return cb(new Error("শুধু MP4, WebM বা OGG ভিডিও আপলোড করুন।"));
    }
    cb(null, true);
  }
});

async function getVideos() {
  try { return JSON.parse(await fs.readFile(DATA_FILE, "utf8")); }
  catch { return []; }
}
async function saveVideos(items) {
  await fs.writeFile(DATA_FILE, JSON.stringify(items, null, 2));
}
function adminOnly(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  try {
    const data = jwt.verify(token, JWT_SECRET);
    if (data.role !== "admin") throw new Error("Invalid role");
    next();
  } catch {
    res.status(401).json({ error: "সেশন শেষ হয়েছে। আবার অ্যাডমিন লগইন করুন।" });
  }
}

app.post("/api/admin/login", loginLimit, async (req, res) => {
  const password = String(req.body?.password || "");
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  if (!(await bcrypt.compare(password, hash))) {
    return res.status(401).json({ error: "পাসওয়ার্ড সঠিক নয়।" });
  }
  const token = jwt.sign({ role: "admin" }, JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, expiresIn: "8h" });
});

app.get("/api/videos", async (_req, res) => {
  const items = await getVideos();
  res.json(items.filter(v => v.status === "published").map(v => ({
    id: v.id, title: v.title, description: v.description,
    category: v.category, url: v.url, createdAt: v.createdAt
  })));
});

app.get("/api/admin/videos", adminOnly, async (_req, res) => {
  res.json(await getVideos());
});

app.post("/api/admin/videos", adminOnly, upload.single("video"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "ভিডিও ফাইল নির্বাচন করুন।" });
  const title = String(req.body.title || "").trim().slice(0, 120);
  if (!title) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ error: "ভিডিওর নাম লিখুন।" });
  }
  const items = await getVideos();
  const item = {
    id: crypto.randomUUID(),
    title,
    description: String(req.body.description || "").trim().slice(0, 500),
    category: String(req.body.category || "নাটক").slice(0, 40),
    url: `/uploads/${req.file.filename}`,
    status: "published",
    createdAt: new Date().toISOString()
  };
  items.unshift(item);
  await saveVideos(items);
  res.status(201).json(item);
});

app.delete("/api/admin/videos/:id", adminOnly, async (req, res) => {
  const items = await getVideos();
  const item = items.find(v => v.id === req.params.id);
  if (!item) return res.status(404).json({ error: "ভিডিও পাওয়া যায়নি।" });
  if (item.url?.startsWith("/uploads/")) {
    await fs.unlink(path.join(UPLOAD_DIR, path.basename(item.url))).catch(() => {});
  }
  await saveVideos(items.filter(v => v.id !== req.params.id));
  res.json({ success: true });
});

app.get("/health", (_req, res) => res.json({ ok: true, name: "রাতের আলো" }));
app.use((err, _req, res, _next) => {
  const msg = err.code === "LIMIT_FILE_SIZE"
    ? `ভিডিওর সাইজ ${MAX_UPLOAD_MB} MB-এর বেশি।`
    : (err.message || "সার্ভারে সমস্যা হয়েছে।");
  res.status(400).json({ error: msg });
});
app.listen(PORT, () => console.log(`রাতের আলো চলছে, port ${PORT}`));
