import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function loadEnv() {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
}

loadEnv();

const account = process.env.R2_ACCOUNT_ID;
const accessKey = process.env.R2_ACCESS_KEY_ID;
const secret = process.env.R2_SECRET_ACCESS_KEY;
const bucket = process.env.R2_BUCKET;
const base = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "");
if (!account || !accessKey || !secret || !bucket || !base) {
  console.error("Photo storage is not configured.");
  process.exit(1);
}

const types: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
};

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

const root = fileURLToPath(new URL("../public", import.meta.url));
const client = new S3Client({
  region: "auto",
  endpoint: `https://${account}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: accessKey, secretAccessKey: secret },
});

let count = 0;
for (const file of filesIn(join(root, "images"))) {
  const key = relative(root, file).split("\\").join("/");
  const extension = key.slice(key.lastIndexOf(".")).toLowerCase();
  const contentType = types[extension];
  if (!contentType) {
    console.error(`Skipped ${key}`);
    continue;
  }
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: readFileSync(file),
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  count += 1;
  console.log(key);
}

console.log(`${count} images uploaded to ${base}`);
