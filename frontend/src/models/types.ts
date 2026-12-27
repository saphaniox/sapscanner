export type FilterId = "original" | "enhance" | "grayscale" | "bw" | "ink";

export type Annotation =
  | {
      id: string;
      type: "text";
      /** Normalised 0..1 position of the top-left corner. */
      x: number;
      y: number;
      value: string;
      color: string;
      /** Font size as a fraction of image height. */
      size: number;
    }
  | {
      id: string;
      type: "image";
      x: number;
      y: number;
      w: number;
      h: number;
      /** Data URL — used for signatures and stamps. */
      value: string;
    };

export type Adjustments = {
  brightness: number;
  contrast: number;
  sharpen: number;
};

export const DEFAULT_ADJUSTMENTS: Adjustments = { brightness: 0, contrast: 0, sharpen: 0 };

export type ScanPage = {
  id: string;
  /** Full-resolution processed image as a data URL (JPEG/PNG). */
  image: string;
  /** Original untouched capture, so filters/crop stay non-destructive. */
  original: string;
  width: number;
  height: number;
  filter: FilterId;
  rotation: number;
  /** Normalised (0..1) crop corners: tl, tr, br, bl. */
  corners: Array<{ x: number; y: number }> | null;
  ocrText?: string;
  adjust?: Adjustments;
  annotations?: Annotation[];
};

export type ScanDoc = {
  id: string;
  title: string;
  folder: string;
  createdAt: number;
  updatedAt: number;
  pages: ScanPage[];
  tags?: string[];
  /** Starred by the user — surfaced in the Favourites tab. */
  favorite?: boolean;
  /** Set when the document is moved to the recycle bin. */
  deletedAt?: number | null;
  /** Last time the document was opened, used by the Recent tab. */
  openedAt?: number;
  /** How the document entered the library. */
  source?: "scan" | "import" | "convert" | "text";
};

export type PdfPageSize = "fit" | "a4" | "letter" | "legal" | "a5";

export type ExportOptions = {
  size: PdfPageSize;
  orientation: "auto" | "portrait" | "landscape";
  margin: number;
  quality: number;
  pageNumbers: boolean;
  watermark: string;
  password: string;
  searchableText: boolean;
};

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  size: "a4",
  orientation: "auto",
  margin: 24,
  quality: 0.9,
  pageNumbers: false,
  watermark: "",
  password: "",
  searchableText: true,
};

export const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "original", label: "Original" },
  { id: "enhance", label: "Enhance" },
  { id: "grayscale", label: "Gray" },
  { id: "bw", label: "B&W" },
  { id: "ink", label: "Ink" },
];

export const DEFAULT_FOLDER = "All scans";

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
