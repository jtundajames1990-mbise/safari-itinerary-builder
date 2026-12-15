/** Validation helpers for partner uploads (images and verification documents). */

export type UploadKind = "logo" | "cover" | "document";

export const UPLOAD_LIMITS: Record<UploadKind, { maxBytes: number; imagesOnly: boolean; label: string }> = {
  logo: { maxBytes: 2 * 1024 * 1024, imagesOnly: true, label: "Logo" },
  cover: { maxBytes: 3 * 1024 * 1024, imagesOnly: true, label: "Cover image" },
  document: { maxBytes: 5 * 1024 * 1024, imagesOnly: false, label: "Document" },
};

export function isUploadKind(value: unknown): value is UploadKind {
  return value === "logo" || value === "cover" || value === "document";
}

/** Sniff an image or PDF type from magic bytes. Returns null for anything else. */
export function detectMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return "application/pdf";
  }
  return null;
}

export const ALLOWED_MIME: Record<UploadKind, string[]> = {
  logo: ["image/jpeg", "image/png", "image/webp"],
  cover: ["image/jpeg", "image/png", "image/webp"],
  document: ["application/pdf", "image/jpeg", "image/png"],
};

export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.replace(/[^\w.\- ()]+/g, "_").trim().slice(0, 120);
  return cleaned || "file";
}

export interface UploadValidation {
  ok: boolean;
  error?: string;
  mime?: string;
}

export function validateUpload(kind: UploadKind, bytes: Uint8Array, originalName: string): UploadValidation {
  const limits = UPLOAD_LIMITS[kind];
  if (bytes.length === 0) return { ok: false, error: "The selected file is empty." };
  if (bytes.length > limits.maxBytes) {
    const mb = Math.round(limits.maxBytes / (1024 * 1024));
    return { ok: false, error: `${limits.label} files must be ${mb} MB or smaller.` };
  }
  const mime = detectMime(bytes);
  if (!mime) {
    return { ok: false, error: "Unsupported file type. Upload a JPG, PNG, WebP or PDF file." };
  }
  if (!ALLOWED_MIME[kind].includes(mime)) {
    const allowed = limits.imagesOnly ? "JPG, PNG or WebP image" : "PDF, JPG or PNG file";
    return { ok: false, error: `Unsupported file type for ${limits.label.toLowerCase()} "${originalName}". Please upload a ${allowed}.` };
  }
  return { ok: true, mime };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
