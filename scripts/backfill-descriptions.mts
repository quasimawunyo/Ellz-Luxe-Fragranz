import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { descriptionShouldBeReplaced, generateProductDescription, type ProductAudience } from "../src/lib/catalog/describe.ts";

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
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("The shop database is not configured.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string | null;
  concentration: string | null;
  audience: string | null;
  top_notes: string[] | null;
  heart_notes: string[] | null;
  base_notes: string[] | null;
  scent_families: string[] | null;
  status: string;
};

function notes(value: string[] | null) {
  return Array.isArray(value) ? value.map((note) => String(note)) : [];
}

function audience(value: string | null): ProductAudience | null {
  if (value === "him" || value === "her" || value === "unisex") return value;
  return null;
}

const [{ data: products, error }, { data: variants, error: variantError }] = await Promise.all([
  supabase
    .from("products")
    .select("id, slug, name, brand, description, concentration, audience, top_notes, heart_notes, base_notes, scent_families, status")
    .order("slug"),
  supabase.from("product_variants").select("product_id, size_ml"),
]);

if (error || variantError) {
  console.error(`Could not read the bottles. ${error?.message ?? variantError?.message ?? ""}`);
  process.exit(1);
}

const sizes = new Map<string, number[]>();
for (const variant of variants ?? []) {
  const productId = String(variant.product_id ?? "");
  const size = Number(variant.size_ml);
  if (!productId || !Number.isFinite(size) || size <= 0) continue;
  const list = sizes.get(productId) ?? [];
  list.push(size);
  sizes.set(productId, list);
}

const rows = ((products ?? []) as ProductRow[]).flatMap((product) => {
  const current = String(product.description ?? "");
  if (!descriptionShouldBeReplaced(current)) return [];
  const proposed = generateProductDescription({
    brand: product.brand,
    name: product.name,
    slug: product.slug,
    concentration: product.concentration,
    audience: audience(product.audience),
    notes: {
      top: notes(product.top_notes),
      heart: notes(product.heart_notes),
      base: notes(product.base_notes),
    },
    scentFamilies: Array.isArray(product.scent_families) ? product.scent_families.map(String) : [],
    sizesMl: sizes.get(product.id) ?? [],
  });
  return [{ id: product.id, slug: product.slug, status: product.status, current, proposed }];
});

const kept = (products ?? []).length - rows.length;
const cell = (value: string) => value.replace(/\s+/g, " ").trim() || "(empty)";
const width = {
  slug: Math.max(4, ...rows.map((row) => row.slug.length), 4),
  current: Math.max(7, ...rows.map((row) => cell(row.current).length)),
  proposed: Math.max(8, ...rows.map((row) => cell(row.proposed).length)),
};
const line = (slug: string, current: string, proposed: string) =>
  [slug.padEnd(width.slug), current.padEnd(width.current), proposed.padEnd(width.proposed)].join("  ");

console.log(line("Slug", "Current", "Proposed"));
console.log(line("----", "-------", "--------"));
for (const row of rows) console.log(line(row.slug, cell(row.current), cell(row.proposed)));
console.log("");
const drafts = rows.filter((row) => row.status === "draft").length;
console.log(
  `${products?.length ?? 0} bottles, including drafts. ${rows.length} descriptions would change (${drafts} drafts). ${kept} already written descriptions were left alone.`,
);
console.log(apply ? "Applying description changes." : "Dry run only. Nothing was written. Run with --apply to update the descriptions.");

if (!apply) process.exit(0);

for (const row of rows) {
  const { error: updateError } = await supabase.from("products").update({ description: row.proposed }).eq("id", row.id);
  if (updateError) {
    console.error(`Could not update ${row.slug}.`);
    process.exit(1);
  }
}
console.log(`Updated ${rows.length} descriptions.`);

try {
  const { updateTag } = await import("next/cache");
  updateTag("storefront");
  console.log("Refreshed the storefront tag.");
} catch {
  console.error("The descriptions were saved. The storefront tag refreshes within a minute.");
}
