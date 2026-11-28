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
    response.json({
      text: result.text,
      facts: result.facts,
      note: "OCR output is unverified. Check every value against the original document."
    });
  } catch (error) {
    response.status(422).json({ error: error instanceof Error ? error.message : "OCR processing failed." });
  }
});

app.post("/api/prepare-image", upload.single("file"), async (request, response) => {
  try {
    if (!request.file) return response.status(400).json({ error: "Choose an image file." });
    const result = await prepareImage(request.file, {
      maxKb: request.body?.maxKb,
      width: request.body?.width,
      height: request.body?.height
    });
    const baseName = String(request.file.originalname || "document").replace(/[^a-zA-Z0-9._-]/g, "_");
    response.setHeader("Content-Type", "image/jpeg");
    response.setHeader("Content-Disposition", 'attachment; filename="' + baseName.replace(/\.[^.]+$/, "") + '-prepared.jpg"');
    response.setHeader("X-Output-Width", String(result.width));
    response.setHeader("X-Output-Height", String(result.height));
    response.setHeader("X-Output-Bytes", String(result.bytes));
    response.send(result.buffer);
  } catch (error) {
    response.status(422).json({ error: error instanceof Error ? error.message : "Image preparation failed." });
  }
});

app.post("/api/ai/map", async (request, response) => {
  if (request.body?.consent !== true) {
    return response.status(400).json({ error: "Explicit consent is required before using external AI." });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return response.status(503).json({ error: "Gemini is not configured. Add GEMINI_API_KEY to server/.env, then restart the local service." });
  }

  const fields = Array.isArray(request.body.fields) ? request.body.fields.slice(0, 80) : [];
  const facts = Array.isArray(request.body.facts) ? request.body.facts.slice(0, 120) : [];
  if (!fields.length || !facts.length) {
    return response.status(400).json({ error: "There are no fields or extracted facts to map." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = [
    "You are a cautious form-field mapping assistant.",
    "Map detected web form fields to supplied extracted facts only.",