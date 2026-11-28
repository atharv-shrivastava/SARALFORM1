import type { CandidateFact, StoredDocument } from "./types";

export const API_BASE = "http://127.0.0.1:8787";

async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json() as { error?: string };
    return body.error || "Local service request failed.";
  } catch {
    return "Local service request failed (" + response.status + ").";
  }
}

export async function extractDocument(document: StoredDocument): Promise<{
  text: string;
  facts: CandidateFact[];
}> {
  const form = new FormData();
  form.append("file", document.file, document.name);
  const response = await fetch(API_BASE + "/api/ocr", {
    method: "POST",
    body: form
  });
  if (!response.ok) throw new Error(await readError(response));
  const result = await response.json() as { text: string; facts: CandidateFact[] };
  return { text: result.text, facts: result.facts || [] };
}


export async function prepareImage(
  document: StoredDocument,
  maxKb: number,
  width: number,
  height: number
): Promise<{ blob: Blob; bytes: number; width: number; height: number }> {
  const form = new FormData();
  form.append("file", document.file, document.name);