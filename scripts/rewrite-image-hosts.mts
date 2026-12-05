import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { PRODUCT_IMAGE_HOST } from "../src/lib/storage/images.ts";

function loadEnv() {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
}

loadEnv();

const apply = process.argv.includes("--apply");
const oldHost = "pub-dd93ddd68bcb4bd799ec28fdf7a2f9ed.r2.dev";
const newBase = `https://${PRODUCT_IMAGE_HOST}`;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("The shop database is not configured.");
  process.exit(1);
}

function rewritten(value: string) {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  if (parsed.hostname !== oldHost) return null;
  return `${newBase}${parsed.pathname}${parsed.search}`;
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase.from("product_images").select("id, url").order("id");
if (error) {
  console.error(`Could not read the photos. ${error.message}`);
  process.exit(1);
}

const changes = (data ?? []).flatMap((row) => {
  const next = rewritten(String(row.url ?? ""));
  if (!next) return [];
  return [{ id: String(row.id), from: String(row.url), to: next }];
});

for (const row of changes) {
  console.log(`${row.from} -> ${row.to}`);
}
console.log("");
console.log(`${data?.length ?? 0} photos. ${changes.length} would move to ${newBase}.`);
console.log(apply ? "Applying photo address changes." : "Dry run only. Nothing was written. Run with --apply to update the photo addresses.");

if (!apply) process.exit(0);

for (const row of changes) {
  const { error: updateError } = await supabase.from("product_images").update({ url: row.to }).eq("id", row.id);
  if (updateError) {
    console.error(`Could not update ${row.id}.`);
    process.exit(1);
  }
}
