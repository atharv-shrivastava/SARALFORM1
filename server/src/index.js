import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { processDocument } from "./ocr.js";
import { prepareImage } from "./prepare.js";

const app = express();
const port = Number(process.env.PORT || 8787);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 }
});

function isAllowedOrigin(origin) {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "chrome-extension:" ||
      (parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname));
  } catch {
    return false;
  }
}

// Reject foreign browser origins as well as omitting CORS headers. CORS alone does
// not stop a hostile page from sending every kind of simple cross-origin request.
app.use((request, response, next) => {
  const origin = request.headers.origin;
  if (!isAllowedOrigin(origin)) {
    return response.status(403).json({ error: "Origin is not allowed by the local FormSaathi service." });
  }
  next();
});

app.use(cors({
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  }
}));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_request, response) => {
  response.json({ ok: true, service: "formsaathi-local-ocr", mode: "local-development" });
});

app.post("/api/ocr", upload.single("file"), async (request, response) => {
  try {
    if (!request.file) return response.status(400).json({ error: "Choose a PDF or image document." });
    const result = await processDocument(request.file);