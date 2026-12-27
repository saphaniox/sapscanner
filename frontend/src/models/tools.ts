import { OCR_LANGUAGES } from "./ocr";
import {
  BookOpenText,
  Combine,
  Copy,
  Eraser,
  FileDown,
  FileImage,
  FileText,
  FileType,
  FolderPlus,
  IdCard,
  ImageDown,
  ImagePlus,
  Images,
  LayoutGrid,
  Lock,
  LockOpen,
  type LucideIcon,
  Minimize2,
  PenLine,
  Presentation,
  Printer,
  QrCode,
  RotateCw,
  ScanLine,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Stamp,
  TextCursorInput,
  Timer,
  Trash2,
  Type,
  Upload,
  UserSquare,
  Contrast,
  Hash,
  Gauge,
  Bot,
  Brain,
  Languages,
  Calculator,
  FileArchive,
  FileType2,
} from "lucide-react";

export type ToolGroup = "Scan" | "Convert" | "Edit" | "Manage" | "Assistant" | "Other";

/** What the tool needs before it can run. */
export type ToolInput =
  "pdf" | "pdfs" | "image" | "images" | "text" | "none" | "doc" | "docx" | "files";

export type ToolField = {
  key: string;
  label: string;
  type: "text" | "number" | "password" | "textarea" | "select";
  placeholder?: string;
  defaultValue?: string;
  options?: Array<{ value: string; label: string }>;
};

export type Tool = {
  id: string;
  label: string;
  group: ToolGroup;
  description: string;
  icon: LucideIcon;
  /** Semantic colour token suffix used for the icon tile. */
  tone: "blue" | "green" | "orange" | "purple" | "red" | "amber" | "teal";
  input: ToolInput;
  fields?: ToolField[];
  /** Tools that simply open another screen. */
  to?: "/scan" | "/files" | "/trash" | "/open" | "/compress" | "/ai";
  /** Search params passed along when the tool opens a screen. */
  search?: Record<string, string>;
  badge?: "NEW";
};

export const TOOLS: Tool[] = [
  // ---------- Scan ----------
  {
    id: "scan-to-pdf",
    label: "Scan to PDF",
    group: "Scan",
    description: "Capture pages with automatic edge detection and save a multi-page PDF.",
    icon: ScanLine,
    tone: "green",
    input: "none",
    to: "/scan",
  },
  {
    id: "id-cards",
    label: "ID Cards",
    group: "Scan",
    description: "Place the front and back of a card on one clean page.",
    icon: IdCard,
    tone: "teal",
    input: "images",
  },
  {
    id: "extract-text",
    label: "Extract Text",
    group: "Scan",
    description:
      "Read text from a photo in your selected language. Each language needs an initial download.",
    icon: Type,
    tone: "blue",
    input: "image",
    fields: [
      {
        key: "language",
        label: "Text language",
        type: "select",
        defaultValue: "eng",
        options: OCR_LANGUAGES,
      },
    ],
  },
  {
    id: "id-photo",
    label: "ID Photo Maker",
    group: "Scan",
    description: "Crop a portrait to a passport ratio on a white background.",
    icon: UserSquare,
    tone: "purple",
    input: "image",
    fields: [
      {
        key: "ratio",
        label: "Photo size",
        type: "select",
        defaultValue: "35x45",
        options: [
          { value: "35x45", label: "35 x 45 mm (passport)" },
          { value: "50x50", label: "50 x 50 mm (square)" },
          { value: "51x51", label: "2 x 2 in (US visa)" },
        ],
      },
    ],
  },
  {
    id: "book-scan",
    label: "Book",
    group: "Scan",
    description: "Scan book pages one after another into a single document.",
    icon: BookOpenText,
    tone: "orange",
    input: "none",
    to: "/scan",
  },
  {
    id: "whiteboard",
    label: "Whiteboard",
    group: "Scan",
    description: "Flatten glare and whiten the background of a whiteboard photo.",
    icon: Presentation,
    tone: "teal",
    input: "image",
    fields: [
      {
        key: "strength",
        label: "Clean-up strength",
        type: "select",
        defaultValue: "1",
        options: [
          { value: "0", label: "Light" },
          { value: "1", label: "Balanced" },
          { value: "2", label: "Strong" },
        ],
      },
    ],
  },
  {
    id: "timestamp",
    label: "Timestamp",
    group: "Scan",
    description: "Burn the date and time (or any label) into a photo.",
    icon: Timer,
    tone: "blue",
    input: "image",
    fields: [
      { key: "label", label: "Stamp text", type: "text", placeholder: "Leave empty for now" },
    ],
  },
  {
    id: "scan-code",
    label: "Scan Code",
    group: "Scan",
    description: "Decode a QR code or barcode from an image.",
    icon: QrCode,
    tone: "green",
    input: "image",
  },

  // ---------- Convert ----------
  {
    id: "image-to-pdf",
    label: "Image to PDF",
    group: "Convert",
    description: "Turn any number of photos into one tidy PDF.",
    icon: ImagePlus,
    tone: "red",
    input: "images",
    fields: [
      {
        key: "size",
        label: "Page size",
        type: "select",
        defaultValue: "a4",
        options: [
          { value: "a4", label: "A4" },
          { value: "letter", label: "Letter" },
          { value: "legal", label: "Legal" },
          { value: "fit", label: "Fit to image" },
        ],
      },
    ],
  },
  {
    id: "pdf-to-image",
    label: "PDF to image",
    group: "Convert",
    description: "Render each PDF page as a high-resolution JPEG.",
    icon: FileImage,
    tone: "orange",
    input: "pdf",
  },
  {
    id: "pdf-to-long-image",
    label: "PDF to long image",
    group: "Convert",
    description: "Stitch every page into one tall, shareable image.",
    icon: ImageDown,
    tone: "blue",
    input: "pdf",
  },
  {
    id: "text-to-pdf",
    label: "Text to PDF",
    group: "Convert",
    description: "Typeset pasted text into a selectable PDF.",
    icon: FileType,
    tone: "amber",
    input: "text",
    badge: "NEW",
    fields: [
      { key: "title", label: "Document title", type: "text", placeholder: "Untitled note" },
      { key: "body", label: "Text", type: "textarea", placeholder: "Paste or type your text…" },
    ],
  },
  {
    id: "pdf-to-text",
    label: "PDF to text",
    group: "Convert",
    description: "Pull the text layer out of a PDF as a .txt file.",
    icon: FileText,
    tone: "teal",
    input: "pdf",
  },
  {
    id: "pdf-to-word",
    label: "PDF to Word",
    group: "Convert",
    description:
      "Extract PDF text into an editable Word document. Original layout, tables and images are not preserved.",
    icon: FileType2,
    tone: "blue",
    input: "pdf",
    badge: "NEW",
  },
  {
    id: "word-to-pdf",
    label: "Word to PDF",
    group: "Convert",
    description:
      "Upload your DOCX to the server for PDF conversion. Preserves layout where supported; requires sign-in and internet.",
    icon: FileType,
    tone: "red",
    input: "docx",
    badge: "NEW",
  },
  {
    id: "image-convert",
    label: "Change image format",
    group: "Convert",
    description: "Convert photos between JPG, PNG and WebP at any quality.",
    icon: FileImage,
    tone: "purple",
    input: "images",
    badge: "NEW",
    fields: [
      {
        key: "format",
        label: "Convert to",
        type: "select",
        defaultValue: "image/jpeg",
        options: [
          { value: "image/jpeg", label: "JPG — smallest" },
          { value: "image/png", label: "PNG — lossless" },
          { value: "image/webp", label: "WebP — modern" },
        ],
      },
      {
        key: "quality",
        label: "Quality",
        type: "select",
        defaultValue: "0.85",
        options: [
          { value: "0.95", label: "Best" },
          { value: "0.85", label: "High" },
          { value: "0.7", label: "Web friendly" },
        ],
      },
    ],
  },
  {
    id: "pdf-to-excel",
    label: "PDF to CSV",
    group: "Convert",
    description: "Pull table rows out of a PDF into a spreadsheet (.csv) file.",
    icon: LayoutGrid,
    tone: "green",
    input: "pdf",
    badge: "NEW",
  },
  {
    id: "docx-to-text",
    label: "Word to text",
    group: "Convert",
    description: "Read a .docx and save its plain text.",
    icon: FileText,
    tone: "amber",
    input: "docx",
    badge: "NEW",
  },
  {
    id: "files-to-zip",
    label: "Files to ZIP",
    group: "Convert",
    description: "Bundle any files into one compressed .zip to share or email.",
    icon: FileArchive,
    tone: "blue",
    input: "files",
    badge: "NEW",
  },
  {
    id: "compress-folder",
    label: "Compress a folder",
    group: "Convert",
    description: "Shrink an entire folder — or a whole drive — on this device.",
    icon: FileArchive,
    tone: "orange",
    input: "none",
    to: "/compress",
    badge: "NEW",
  },

  // ---------- Assistant ----------
  {
    id: "ai-chat",
    label: "Document Assistant",
    group: "Assistant",
    description: "Ask questions about your documents and get plain-language answers.",
    icon: Bot,
    tone: "purple",
    input: "none",
    to: "/ai",
    search: { task: "chat" },
    badge: "NEW",
  },
  {
    id: "solver-ai",
    label: "Step-by-step Solver",
    group: "Assistant",
    description: "Photograph a maths or science question and see the working.",
    icon: Calculator,
    tone: "amber",
    input: "none",
    to: "/ai",
    search: { task: "solver" },
    badge: "NEW",
  },
  {
    id: "photo-translate",
    label: "Photo translation",
    group: "Assistant",
    description: "Read the text in a photo and translate it into any language.",
    icon: Languages,
    tone: "teal",
    input: "none",
    to: "/ai",
    search: { task: "translate" },
    badge: "NEW",
  },
  {
    id: "countcam",
    label: "CountCam",
    group: "Assistant",
    description: "Count objects in a photo, such as stock, bricks, bottles or people.",
    icon: Brain,
    tone: "green",
    input: "none",
    to: "/ai",
    search: { task: "count" },
    badge: "NEW",
  },
  {
    id: "ai-summarise",
    label: "Summarise",
    group: "Assistant",
    description: "Get the key points, dates and amounts from a long document.",
    icon: Sparkles,
    tone: "blue",
    input: "none",
    to: "/ai",
    search: { task: "summarise" },
    badge: "NEW",
  },

  {
    id: "compress-files",
    label: "Compress files",
    group: "Manage",
    description: "Shrink photos, videos and PDFs by up to 90% on this device.",
    icon: FileArchive,
    tone: "amber",
    input: "none",
    to: "/compress",
    badge: "NEW",
  },

  // ---------- Edit ----------
  {
    id: "add-text",
    label: "Add text",
    group: "Edit",
    description: "Place editable text boxes anywhere on a scanned page.",
    icon: TextCursorInput,
    tone: "blue",
    input: "doc",
  },
  {
    id: "annotate",
    label: "Annotate",
    group: "Edit",
    description: "Mark up a page with notes and highlights.",
    icon: PenLine,
    tone: "orange",
    input: "doc",
  },
  {
    id: "sign",
    label: "Sign",
    group: "Edit",
    description: "Draw a signature and stamp it onto a document.",
    icon: Stamp,
    tone: "purple",
    input: "doc",
  },
  {
    id: "watermark",
    label: "Add Watermark",
    group: "Edit",
    description: "Overlay a diagonal watermark on an image.",
    icon: Copy,
    tone: "teal",
    input: "image",
    fields: [{ key: "label", label: "Watermark text", type: "text", defaultValue: "CONFIDENTIAL" }],
  },
  {
    id: "erase-marks",
    label: "Erase Marks",
    group: "Edit",
    description: "Wipe stains and light pencil marks from a scan.",
    icon: Eraser,
    tone: "green",
    input: "image",
    fields: [
      {
        key: "threshold",
        label: "Sensitivity",
        type: "select",
        defaultValue: "190",
        options: [
          { value: "215", label: "Gentle" },
          { value: "190", label: "Balanced" },
          { value: "160", label: "Aggressive" },
        ],
      },
    ],
  },
  {
    id: "restore-photo",
    label: "Restore Photo",
    group: "Edit",
    description: "Auto-level a faded or washed-out photo.",
    icon: Sparkles,
    tone: "red",
    input: "image",
  },

  // ---------- Manage ----------
  {
    id: "open-document",
    label: "Open / read file",
    group: "Manage",
    description: "Read a PDF, image or text file shared from WhatsApp, email or your files.",
    icon: BookOpenText,
    tone: "purple",
    input: "none",
    to: "/open",
    badge: "NEW",
  },
  {
    id: "import-files",
    label: "Import files",
    group: "Manage",
    description: "Bring PDFs into your library as editable scans.",
    icon: Upload,
    tone: "blue",
    input: "pdf",
  },
  {
    id: "import-images",
    label: "Import images",
    group: "Manage",
    description: "Add photos from your device as a new document.",
    icon: Images,
    tone: "teal",
    input: "images",
  },
  {
    id: "create-folder",
    label: "Create folder",
    group: "Manage",
    description: "Group documents into your own folders.",
    icon: FolderPlus,
    tone: "purple",
    input: "none",
    badge: "NEW",
    fields: [{ key: "name", label: "Folder name", type: "text", placeholder: "Invoices" }],
  },
  {
    id: "recycle-bin",
    label: "Recycle bin",
    group: "Manage",
    description: "Restore or permanently remove deleted documents.",
    icon: Trash2,
    tone: "green",
    input: "none",
    to: "/trash",
  },
  {
    id: "print",
    label: "Print",
    group: "Manage",
    description: "Send a PDF straight to your printer.",
    icon: Printer,
    tone: "orange",
    input: "pdf",
  },

  // ---------- Other ----------
  {
    id: "merge-pdf",
    label: "Merge PDF",
    group: "Other",
    description: "Combine several PDFs into one file, in order.",
    icon: Combine,
    tone: "amber",
    input: "pdfs",
  },
  {
    id: "split-pdf",
    label: "Split PDF",
    group: "Other",
    description: "Cut a PDF into two files at any page.",
    icon: Scissors,
    tone: "green",
    input: "pdf",
    fields: [{ key: "at", label: "Split after page", type: "number", defaultValue: "1" }],
  },
  {
    id: "extract-pages",
    label: "Extract PDF pages",
    group: "Other",
    description: "Keep only the pages you list, e.g. 1-3, 7.",
    icon: FileDown,
    tone: "purple",
    input: "pdf",
    fields: [{ key: "pages", label: "Pages", type: "text", placeholder: "1-3, 7" }],
  },
  {
    id: "reorder-pages",
    label: "Reorder pages",
    group: "Other",
    description: "Rebuild a PDF in a new page order.",
    icon: LayoutGrid,
    tone: "blue",
    input: "pdf",
    fields: [{ key: "order", label: "New order", type: "text", placeholder: "3, 1, 2" }],
  },
  {
    id: "rotate-pdf",
    label: "Rotate pages",
    group: "Other",
    description: "Turn every page of a PDF.",
    icon: RotateCw,
    tone: "teal",
    input: "pdf",
    fields: [
      {
        key: "degrees",
        label: "Rotation",
        type: "select",
        defaultValue: "90",
        options: [
          { value: "90", label: "90° right" },
          { value: "180", label: "180°" },
          { value: "270", label: "90° left" },
        ],
      },
    ],
  },
  {
    id: "compress-pdf",
    label: "Compress",
    group: "Other",
    description:
      "Optimize PDF structure without rasterizing text or graphics. Already compact files may not shrink.",
    icon: Minimize2,
    tone: "amber",
    input: "pdf",
    fields: [],
  },
  {
    id: "lock-pdf",
    label: "Lock PDF",
    group: "Other",
    description: "Add a password that is needed to open the file.",
    icon: Lock,
    tone: "red",
    input: "pdf",
    fields: [{ key: "password", label: "Password", type: "password" }],
  },
  {
    id: "unlock-pdf",
    label: "Unlock PDF",
    group: "Other",
    description: "Remove a known password from a PDF.",
    icon: LockOpen,
    tone: "purple",
    input: "pdf",
    fields: [{ key: "password", label: "Current password", type: "password" }],
  },
  {
    id: "manage-pages",
    label: "Manage pages",
    group: "Other",
    description: "Reorder, rotate, duplicate or delete pages of a scan.",
    icon: SlidersHorizontal,
    tone: "blue",
    input: "doc",
  },
  {
    id: "page-numbers",
    label: "Add page numbers",
    group: "Other",
    description: "Stamp neat page numbers onto every page of a PDF.",
    icon: Hash,
    tone: "amber",
    input: "pdf",
    badge: "NEW",
    fields: [
      {
        key: "position",
        label: "Position",
        type: "select",
        defaultValue: "bottom-center",
        options: [
          { value: "bottom-center", label: "Bottom centre" },
          { value: "bottom-right", label: "Bottom right" },
        ],
      },
    ],
  },
  {
    id: "grayscale-pdf",
    label: "Greyscale PDF",
    group: "Other",
    description: "Turn a colour PDF into a clean black-and-white copy.",
    icon: Contrast,
    tone: "teal",
    input: "pdf",
    badge: "NEW",
  },
  {
    id: "compress-image",
    label: "Compress image",
    group: "Edit",
    description: "Shrink a photo so it fits email or upload limits.",
    icon: Gauge,
    tone: "orange",
    input: "image",
    badge: "NEW",
    fields: [
      {
        key: "level",
        label: "Target size",
        type: "select",
        defaultValue: "1600",
        options: [
          { value: "2200", label: "Large — best quality" },
          { value: "1600", label: "Balanced" },
          { value: "1000", label: "Small — email friendly" },
        ],
      },
    ],
  },
];

export const TOOL_GROUPS: ToolGroup[] = ["Assistant", "Scan", "Convert", "Edit", "Manage", "Other"];

export function findTool(id: string) {
  return TOOLS.find((t) => t.id === id) ?? null;
}

export function searchTools(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return TOOLS;
  return TOOLS.filter(
    (t) => t.label.toLowerCase().includes(q) || t.description.toLowerCase().includes(q),
  );
}
