import { env } from "@ecommerce-platform/env/server";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { extname, normalize, resolve, sep } from "node:path";

export type StoragePutInput = {
  bytes: Uint8Array;
  contentType: string;
  fileName: string;
  prefix?: string;
};

export type StoragePutResult = {
  key: string;
  url: string;
};

export type MediaStorage = {
  put(input: StoragePutInput): Promise<StoragePutResult>;
};

const defaultLocalStorageDir = resolve(import.meta.dir, "../../../storage");

export function getMediaLocalDirectory() {
  return resolve(env.MEDIA_LOCAL_DIR ?? defaultLocalStorageDir);
}

export function createMediaStorage(): MediaStorage {
  if (env.MEDIA_STORAGE_DRIVER === "s3") {
    return createS3MediaStorage();
  }

  if (env.NODE_ENV === "production") {
    throw new Error("MEDIA_STORAGE_DRIVER=local is only supported outside production");
  }

  return createLocalMediaStorage();
}

export function createLocalMediaStorage(root = getMediaLocalDirectory()): MediaStorage {
  const rootDirectory = resolve(root);

  return {
    async put(input) {
      const key = objectKey(input);
      const destination = resolve(rootDirectory, key);

      if (!isPathInside(rootDirectory, destination)) {
        throw new Error("Invalid storage key");
      }

      await mkdir(resolve(destination, ".."), { recursive: true });
      await Bun.write(destination, input.bytes);

      return {
        key,
        url: `/storage/${key}`,
      };
    },
  };
}

export function publicMediaUrl(url: string) {
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(url)) return url;
  if (!url.startsWith("/storage/")) return url;

  return new URL(url, env.MEDIA_PUBLIC_URL ?? env.BETTER_AUTH_URL).toString();
}

export function createS3MediaStorage(): MediaStorage {
  const bucket = requiredEnv(env.S3_BUCKET, "S3_BUCKET");
  const endpoint = requiredEnv(env.S3_ENDPOINT, "S3_ENDPOINT");
  const accessKeyId = requiredEnv(env.S3_ACCESS_KEY_ID, "S3_ACCESS_KEY_ID");
  const secretAccessKey = requiredEnv(env.S3_SECRET_ACCESS_KEY, "S3_SECRET_ACCESS_KEY");
  const publicUrl = requiredEnv(env.MEDIA_PUBLIC_URL, "MEDIA_PUBLIC_URL");
  let clientPromise: Promise<S3ClientLike> | null = null;

  return {
    async put(input) {
      const key = objectKey(input);
      const client = await (clientPromise ??= createS3Client({
        endpoint,
        region: env.S3_REGION,
        accessKeyId,
        secretAccessKey,
      }));

      await client.putObject({
        bucket,
        key,
        body: input.bytes,
        contentType: input.contentType,
      });

      return {
        key,
        url: joinPublicUrl(publicUrl, key),
      };
    },
  };
}

type S3ClientLike = {
  putObject(input: { bucket: string; key: string; body: Uint8Array; contentType: string }): Promise<void>;
};

async function createS3Client(input: {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}): Promise<S3ClientLike> {
  const importPackage = (specifier: string) =>
    import(specifier) as Promise<{
    S3Client: new (options: unknown) => { send(command: unknown): Promise<unknown> };
    PutObjectCommand: new (input: unknown) => unknown;
  }>;
  const { S3Client, PutObjectCommand } = await importPackage("@aws-sdk/client-s3");
  const client = new S3Client({
    endpoint: input.endpoint,
    forcePathStyle: true,
    region: input.region,
    credentials: {
      accessKeyId: input.accessKeyId,
      secretAccessKey: input.secretAccessKey,
    },
  });

  return {
    async putObject(object) {
      await client.send(
        new PutObjectCommand({
          Bucket: object.bucket,
          Key: object.key,
          Body: object.body,
          ContentType: object.contentType,
        }),
      );
    },
  };
}

export async function localStorageResponse(pathname: string) {
  const key = decodeURIComponent(pathname.replace(/^\/storage\/?/, ""));
  if (!key) return null;

  const root = getMediaLocalDirectory();
  const filePath = resolve(root, normalize(key));
  if (!isPathInside(root, filePath) || !existsSync(filePath)) return null;

  return Bun.file(filePath);
}

function objectKey(input: StoragePutInput) {
  const extension = extname(input.fileName).toLowerCase();
  const prefix = normalizeKeyPart(input.prefix ?? "media");
  const id = crypto.randomUUID().replaceAll("-", "");

  return `${prefix}/${id}${extension}`;
}

function normalizeKeyPart(value: string) {
  return value
    .split(/[\\/]/)
    .map((part) => part.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-"))
    .filter(Boolean)
    .join("/");
}

function joinPublicUrl(baseUrl: string, key: string) {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(key.split("/").map(encodeURIComponent).join("/"), base).toString();
}

function isPathInside(root: string, target: string) {
  const normalizedRoot = resolve(root);
  const normalizedTarget = resolve(target);
  return normalizedTarget === normalizedRoot || normalizedTarget.startsWith(`${normalizedRoot}${sep}`);
}

function requiredEnv(value: string | undefined, name: string) {
  if (!value) {
    throw new Error(`${name} is required when MEDIA_STORAGE_DRIVER=s3`);
  }

  return value;
}
