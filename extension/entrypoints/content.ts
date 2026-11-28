import type { PortalField, ScanResult } from "../lib/types";

type Message =
  | { type: "FS_SCAN" }
  | { type: "FS_HIGHLIGHT"; fieldId: string; label: string }
  | { type: "FS_FILL"; fieldId: string; value: string }
  | { type: "FS_CLEAR_HIGHLIGHT" };

const KEY_ATTRIBUTE = "data-formsaathi-key";
let overlayHost: HTMLDivElement | null = null;
let highlightedElement: HTMLElement | null = null;
let repositionHandler: (() => void) | null = null;

function isVisible(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  return rect.width > 0 && rect.height > 0 &&
    style.display !== "none" && style.visibility !== "hidden";
}

function getLabel(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): string {
  const labelledBy = element.getAttribute("aria-labelledby");
  const ariaLabel = element.getAttribute("aria-label");
  const labelTexts = element.labels ? Array.from(element.labels).map((item) => item.innerText.trim()) : [];
  const label = labelTexts.find(Boolean);
  if (label) return label;
  if (ariaLabel) return ariaLabel.trim();
  if (labelledBy) {
    const text = labelledBy.split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent?.trim() || "")
      .filter(Boolean).join(" ");
    if (text) return text;
  }
  if (element.placeholder) return element.placeholder.trim();
  if (element.name) return element.name.replace(/[_-]/g, " ");
  if (element.id) return element.id.replace(/[_-]/g, " ");
  const parentText = element.parentElement?.innerText?.trim().replace(/\s+/g, " ") || "";
  return parentText.slice(0, 100) || "Unlabelled field";
}

function scanPage(): ScanResult {
  const selector = "input:not([type='hidden']):not([type='submit']):not([type='button']):not([type='reset']), textarea, select";
  const elements = Array.from(document.querySelectorAll<HTMLElement>(selector))
    .filter((element) => isVisible(element));

  const fields: PortalField[] = elements.map((element, index) => {
    const control = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    const existing = element.getAttribute(KEY_ATTRIBUTE);
    const id = existing || ("fs-" + index + "-" + Math.random().toString(36).slice(2, 8));
    element.setAttribute(KEY_ATTRIBUTE, id);
    const inputType = control instanceof HTMLInputElement ? control.type : element.tagName.toLowerCase();
    const options = control instanceof HTMLSelectElement