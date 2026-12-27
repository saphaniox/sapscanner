# Tool quality audit

No feature has been benchmarked against CamScanner or WPS. Automated input and routing checks do not establish output quality or feature parity.

| Tool | Current evidence / limitation |
|---|---|
| Scan to PDF | Implementation exists; end-to-end output and interactions unverified. |
| ID Cards | Implementation exists; end-to-end output and interactions unverified. |
| Extract Text | English OCR configured; accuracy and first-use downloads untested. |
| ID Photo Maker | Ratio crop only; no verified background removal or passport compliance. |
| Book | Uses standard scanner; no curved-page book dewarping. |
| Whiteboard | Brightness/contrast cleanup; cannot recover detail obscured by glare. |
| Timestamp | Implementation exists; end-to-end output and interactions unverified. |
| Scan Code | QR fallback available; barcode support depends on browser detector. |
| Image to PDF | Implementation exists; end-to-end output and interactions unverified. |
| PDF to image | Implementation exists; end-to-end output and interactions unverified. |
| PDF to long image | Implementation exists; end-to-end output and interactions unverified. |
| Text to PDF | Processing regression passed; visual/UI quality unverified. |
| PDF to text | Implementation exists; end-to-end output and interactions unverified. |
| PDF to Word | Text extraction only; does not preserve layout, tables or images. |
| Word to PDF | Needs configured Gotenberg service; live rendering untested. |
| Change image format | Implementation exists; end-to-end output and interactions unverified. |
| PDF to CSV | Produces CSV from text; no reliable table reconstruction. |
| Word to text | Implementation exists; end-to-end output and interactions unverified. |
| Files to ZIP | Processing regression passed; visual/UI quality unverified. |
| Compress a folder | Opens compression workflow; archive integrity/large-folder UI untested. |
| Document Assistant | Needs configured AI provider and deployed backend; accuracy unverified. |
| Step-by-step Solver | Needs configured AI provider and deployed backend; accuracy unverified. |
| Photo translation | Needs configured AI provider and deployed backend; accuracy unverified. |
| CountCam | Needs configured AI provider and deployed backend; accuracy unverified. |
| Summarise | Needs configured AI provider and deployed backend; accuracy unverified. |
| Compress files | Implementation exists; end-to-end output and interactions unverified. |
| Add text | Implementation exists; end-to-end output and interactions unverified. |
| Annotate | Implementation exists; end-to-end output and interactions unverified. |
| Sign | Implementation exists; end-to-end output and interactions unverified. |
| Add Watermark | Implementation exists; end-to-end output and interactions unverified. |
| Erase Marks | Brightness thresholding; may erase faint text. |
| Restore Photo | Contrast/sharpening enhancement; no missing-detail reconstruction. |
| Open / read file | Implementation exists; end-to-end output and interactions unverified. |
| Import files | Implementation exists; end-to-end output and interactions unverified. |
| Import images | Implementation exists; end-to-end output and interactions unverified. |
| Create folder | Implementation exists; end-to-end output and interactions unverified. |
| Recycle bin | Implementation exists; end-to-end output and interactions unverified. |
| Print | Implementation exists; end-to-end output and interactions unverified. |
| Merge PDF | Processing regression passed; visual/UI quality unverified. |
| Split PDF | Processing regression passed; visual/UI quality unverified. |
| Extract PDF pages | Processing regression passed; visual/UI quality unverified. |
| Reorder pages | Processing regression passed; visual/UI quality unverified. |
| Rotate pages | Processing regression passed; visual/UI quality unverified. |
| Compress | Rasterizes pages; may lose searchable text and may increase some file sizes. |
| Lock PDF | Rasterizes pages; text/searchability and vector quality are lost. |
| Unlock PDF | Requires password and rasterizes pages; original structure is lost. |
| Manage pages | Implementation exists; end-to-end output and interactions unverified. |
| Add page numbers | Processing regression passed; visual/UI quality unverified. |
| Greyscale PDF | Implementation exists; end-to-end output and interactions unverified. |
| Compress image | Implementation exists; end-to-end output and interactions unverified. |

Checkout and native ads remain unfinished. Browser/device interactive testing is blocked in this session. Server conversion tests mock the processor; they do not establish live LibreOffice rendering quality.
