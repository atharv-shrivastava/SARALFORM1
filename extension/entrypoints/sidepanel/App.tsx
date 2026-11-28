import { useEffect, useMemo, useState } from "react";
import { checkApi, extractDocument, prepareImage as requestImagePreparation, requestAiMappings } from "../../lib/api";
import { deleteDocument, listDocuments, saveDocument } from "../../lib/db";
import { canonicalFieldKey, categoryForKey, createReviewRows, inferDocumentCategory, retrieveRelevantDocuments } from "../../lib/mapping";
import type { CandidateFact, DocumentCategory, ReviewRow, ScanResult, StoredDocument } from "../../lib/types";
import "./styles.css";

const categories: Array<{ value: DocumentCategory; label: string }> = [
  { value: "identity", label: "Identity" },
  { value: "address", label: "Address" },
  { value: "income", label: "Income" },
  { value: "education", label: "Education" },
  { value: "bank", label: "Bank" },
  { value: "photo", label: "Photograph" },
  { value: "signature", label: "Signature" },
  { value: "other", label: "Other" }
];

const emptyScan: ScanResult = { title: "", url: "", fields: [] };

export default function App() {
  const [documents, setDocuments] = useState<StoredDocument[]>([]);
  const [category, setCategory] = useState<DocumentCategory>("identity");
  const [scan, setScan] = useState<ScanResult>(emptyScan);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [apiReady, setApiReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Add documents, then scan the form you are working on.");
  const [tab, setTab] = useState<"documents" | "form">("documents");
  const [maxKb, setMaxKb] = useState(50);
  const [maxWidth, setMaxWidth] = useState(300);
  const [maxHeight, setMaxHeight] = useState(300);
  const [preparingId, setPreparingId] = useState<string | null>(null);

  const reloadDocuments = async () => setDocuments(await listDocuments());

  useEffect(() => {
    void reloadDocuments();
    void checkApi().then(setApiReady);
    const timer = window.setInterval(() => void checkApi().then(setApiReady), 8000);
    return () => window.clearInterval(timer);
  }, []);

  const groupedCount = useMemo(() => categories.map((item) => ({
    ...item,
    count: documents.filter((document) => document.category === item.value).length
  })), [documents]);

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      setStatus("Use a PDF or image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatus("This prototype accepts files up to 10 MB.");
      return;
    }
    const suggestedCategory = inferDocumentCategory(file.name, category);
    const record: StoredDocument = {
      id: crypto.randomUUID(),
      name: file.name,
      category: suggestedCategory,
      mimeType: file.type,
      size: file.size,
      addedAt: Date.now(),
      file
    };
    await saveDocument(record);
    await reloadDocuments();
    setStatus(file.name + " was added as " + suggestedCategory + ". Check or change its category if the filename was unclear. OCR has not run yet.");
  }

  async function handleDelete(id: string) {
    await deleteDocument(id);
    await reloadDocuments();
    setStatus("Document removed from this browser's local vault.");
  }

  async function changeDocumentCategory(document: StoredDocument, nextCategory: DocumentCategory) {
    await saveDocument({ ...document, category: nextCategory });
    await reloadDocuments();
    setStatus("Document category updated. Future form scans will use the new category.");
  }

  async function prepareDocumentImage(document: StoredDocument) {
    if (!document.mimeType.startsWith("image/")) {
      setStatus("Image preparation currently supports image files only. PDF conversion is not included yet.");
      return;
    }
    if (!apiReady) {
      setStatus("Start the local service before preparing images: npm run dev:server.");
      return;
    }
    setPreparingId(document.id);
    setStatus("Preparing a JPEG copy. Your original vault document will remain unchanged.");
    try {
      const result = await requestImagePreparation(document, maxKb, maxWidth, maxHeight);
      const url = URL.createObjectURL(result.blob);
      const anchor = window.document.createElement("a");
      anchor.href = url;
      anchor.download = document.name.replace(/\.[^.]+$/, "") + "-prepared.jpg";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setStatus("Prepared JPEG: " + result.width + " × " + result.height + ", " + (result.bytes / 1024).toFixed(1) + " KB. Attach the downloaded copy manually on the portal.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not prepare this image.");
    } finally {
      setPreparingId(null);
    }
  }

  async function getActiveTabId(): Promise<number> {
    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!activeTab?.id) throw new Error("Could not identify the active browser tab.");
    return activeTab.id;
  }

  async function scanCurrentPage() {
    setBusy(true);
    setTab("form");
    setStatus("Inspecting visible form controls…");
    try {
      const tabId = await getActiveTabId();
      const response = await chrome.tabs.sendMessage(tabId, { type: "FS_SCAN" }) as {