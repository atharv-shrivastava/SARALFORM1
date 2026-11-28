# FormSaathi

AI-assisted, privacy-first government form guidance and autofill prototype.

FormSaathi helps a citizen organize documents, inspect a web form, retrieve only document categories relevant to that form, extract evidence-backed facts locally, review proposed mappings, and fill fields only after explicit approval. It never automatically submits a government application.

## What is implemented

- Chrome Manifest V3 extension built with WXT and React.
- Local document vault in browser IndexedDB; adding a file does not trigger OCR or upload.
- Filename-based category suggestions with user-editable categories.
- On-demand inspection of visible inputs, textareas and select elements.
- Category-driven retrieval: only relevant document categories are sent to the local OCR service after the user scans a form.
- Local OCR API using Tesseract.js, PDF.js and Sharp, bound to 127.0.0.1.
- Conservative, evidence-linked extraction for a small set of labelled fields.
- Semantic field aliases and optional, consent-gated Gemini mapping.
- Shadow-DOM overlay with a field outline, tooltip and pointer line.
- Cross-document conflicts are surfaced for human resolution instead of silently selecting one value.
- Per-field review and approval before autofill.
- Image preparation: resize and compress a JPEG copy to portal-specified maximum dimensions and size.
- Synthetic scholarship form and a small extraction test.
- GitHub Actions workflow for server syntax checks, extraction tests and extension build.

## Repository layout

- extension/: Chrome extension and UI.
- server/: local OCR, optional AI mapping and image preparation API.
- demo/: synthetic scholarship form for testing.
- docs/: architecture, privacy and development notes.

## Prerequisites

- Node.js 22.12+ or a current 24.x LTS release.
- pnpm 12.22.0 (pinned in package.json).
- Google Chrome or Chromium.
- Optional: Gemini API key for the opt-in mapping experiment.

## Install pnpm

On Windows, install the pinned version with npm:

    npm install --global pnpm@12.22.0

Alternatively, use the official pnpm installer. The project pins its expected version in package.json.

## Run locally

From the repository root:

1. Install workspace dependencies and generate pnpm-lock.yaml:

       pnpm install

2. Create the local API environment file:
   - Windows PowerShell: Copy-Item server/.env.example server/.env
   - macOS/Linux: cp server/.env.example server/.env

3. Start the local OCR service in one terminal:

       pnpm dev:server

4. Start the extension dev build in another terminal:

       pnpm dev:extension

5. Open chrome://extensions, enable Developer mode, and load extension/.output/chrome-mv3-dev.

6. Start the mock form from the repository root:

       py -m http.server 4173 --directory demo

7. Open http://127.0.0.1:4173/scholarship-form.html. Add synthetic documents to the extension, then scan the mock form.

The first OCR run may download Tesseract language data. Keep the local service running while testing the extension.

## Current workflow

1. Add a PDF/image and choose or confirm its document category. Category can be suggested from the filename.
2. Open the mock form and click Scan current page.
3. FormSaathi inspects visible DOM controls, maps recognised field labels to information keys and selects documents in the corresponding categories.
4. Only those selected documents are sent to local OCR. Unrelated categories are left untouched.
5. Review each extracted value and its source evidence. Use Highlight on page to show its target.
6. Edit the value if needed and click Approve & fill this field. Each field requires its own approval.
7. For image uploads, set the maximum KB and dimensions, choose Prepare JPEG copy, and manually attach the downloaded copy on the portal.
8. Review the portal yourself and submit it yourself.

## Important prototype safety note