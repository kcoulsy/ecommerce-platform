import { prepareDigitalUploadFile } from "../../../lib/media-upload";
import { validationError } from "../../../lib/api-error";
import { createMediaStorage, publicMediaUrl } from "../../content/storage";

export async function uploadDigitalAsset(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    throw validationError("File is required");
  }

  const prepared = await prepareDigitalUploadFile(file);
  const storage = createMediaStorage();
  const upload = await storage.put({
    bytes: prepared.bytes,
    contentType: prepared.mimeType,
    fileName: prepared.fileName,
    prefix: "products/digital",
  });

  return {
    url: publicMediaUrl(upload.url),
    storageKey: upload.key,
    fileName: prepared.fileName,
  };
}
