import { validationError } from "./api-error";

const DIGITAL_MIME_TYPES = new Set([
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/epub+zip",
  "application/vnd.epub+zip",
  "audio/mpeg",
  "audio/wav",
  "video/mp4",
  "text/plain",
]);

export type PreparedUploadFile = {
  bytes: Uint8Array;
  byteSize: number;
  fileName: string;
  kind: "image" | "video" | "digital";
  mimeType: string;
};

export function kindFromMimeType(mimeType: string) {
  if (mimeType.startsWith("image/")) return "image" as const;
  if (mimeType.startsWith("video/")) return "video" as const;
  throw validationError("Only image and video uploads are supported");
}

export async function prepareUploadFile(file: File, options?: { imagesOnly?: boolean }) {
  const kind = kindFromMimeType(file.type);

  if (options?.imagesOnly && kind !== "image") {
    throw validationError("Only image uploads are supported");
  }

  const maxBytes = kind === "image" ? 10 * 1024 * 1024 : 100 * 1024 * 1024;

  if (file.size > maxBytes) {
    throw validationError(`${kind === "image" ? "Image" : "Video"} files must be ${maxBytes / 1024 / 1024}MB or smaller`);
  }

  return {
    bytes: new Uint8Array(await file.arrayBuffer()),
    byteSize: file.size,
    fileName: file.name,
    kind,
    mimeType: file.type,
  } satisfies PreparedUploadFile;
}

export async function prepareDigitalUploadFile(file: File) {
  if (!DIGITAL_MIME_TYPES.has(file.type)) {
    throw validationError(
      "Unsupported file type. Allowed: PDF, ZIP, EPUB, MP3, WAV, MP4, or plain text",
    );
  }

  const maxBytes = 50 * 1024 * 1024;

  if (file.size > maxBytes) {
    throw validationError("Digital files must be 50MB or smaller");
  }

  return {
    bytes: new Uint8Array(await file.arrayBuffer()),
    byteSize: file.size,
    fileName: file.name,
    kind: "digital" as const,
    mimeType: file.type,
  } satisfies PreparedUploadFile;
}
