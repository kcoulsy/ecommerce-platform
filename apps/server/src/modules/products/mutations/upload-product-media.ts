import { prepareUploadFile } from "../../../lib/media-upload";
import { validationError } from "../../../lib/api-error";
import { createMediaStorage, publicMediaUrl } from "../../content/storage";

export async function uploadProductMedia(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    throw validationError("Image file is required");
  }

  const prepared = await prepareUploadFile(file, { imagesOnly: true });
  const storage = createMediaStorage();
  const upload = await storage.put({
    bytes: prepared.bytes,
    contentType: prepared.mimeType,
    fileName: prepared.fileName,
    prefix: "products/uploads",
  });

  return {
    url: publicMediaUrl(upload.url),
    storageKey: upload.key,
  };
}
