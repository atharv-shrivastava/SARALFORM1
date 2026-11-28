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