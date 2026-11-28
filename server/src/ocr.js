import sharp from "sharp";
import { createWorker } from "tesseract.js";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { extractCandidateFacts } from "./facts.js";

let workerPromise;

async function getOcrWorker() {
  if (!workerPromise) workerPromise = createWorker("eng");
  return workerPromise;
}

async function recognizeImage(buffer) {
  const prepared = await sharp(buffer)
    .rotate()
    .resize({ width: 2400, withoutEnlargement: true })
    .grayscale()
    .normalize()
    .png()
    .toBuffer();
  const worker = await getOcrWorker();
  const result = await worker.recognize(prepared);
  return result.data.text || "";
}

function getPdfTextLines(items) {
  const lines = [];
  let currentLine = "";
  let previousY = null;

  for (const item of items) {
    if (!("str" in item) || !item.str.trim()) continue;
    const text = item.str.trim();
    const y = Array.isArray(item.transform) ? item.transform[5] : null;
    if (currentLine && y !== null && previousY !== null && Math.abs(y - previousY) > 3) {
      lines.push(currentLine.trim());
      currentLine = text;
    } else {
      currentLine += (currentLine ? " " : "") + text;
    }
    if (y !== null) previousY = y;
  }

  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines.join("\n");
}

async function recognizePdf(buffer) {