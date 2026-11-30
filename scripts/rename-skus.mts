import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { planSkus, type SkuRow } from "../src/lib/catalog/sku-codes.ts";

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
const { data, error } = await supabase
  .from("product_variants")
  .select("id, sku, size_ml, label, products(name)")
  .order("id");

if (error) {
  console.error(`Could not read the sizes. ${error.message}`);
  process.exit(1);
}

const rows: SkuRow[] = (data ?? []).map((row) => {
  const product = Array.isArray(row.products) ? row.products[0] : row.products;
  return {
    id: String(row.id),
    product: String(product?.name ?? ""),
    sizeMl: row.size_ml == null ? null : Number(row.size_ml),
    oldSku: String(row.sku ?? ""),
  };
});

const plan = planSkus(rows);
if ("error" in plan) {
  console.error(plan.error);
  process.exit(1);
}

const width = {
  product: Math.max(7, ...plan.rows.map((row) => row.product.length)),
  size: 6,
  oldSku: Math.max(7, ...plan.rows.map((row) => row.oldSku.length)),
  newSku: Math.max(7, ...plan.rows.map((row) => row.newSku.length)),
};
const cell = (value: string, size: number) => value.padEnd(size);
console.log(
  [cell("Product", width.product), cell("Size", width.size), cell("Old SKU", width.oldSku), cell("New SKU", width.newSku)].join("  "),
);
console.log(
  [cell("-------", width.product), cell("------", width.size), cell("-------", width.oldSku), cell("-------", width.newSku)].join("  "),
);
for (const row of plan.rows) {
  const size = row.sizeMl == null ? "" : `${row.sizeMl} ml`;
  console.log(
    [cell(row.product, width.product), cell(size, width.size), cell(row.oldSku, width.oldSku), cell(row.newSku, width.newSku)].join("  "),
  );
}
const changes = plan.rows.filter((row) => row.oldSku !== row.newSku);
console.log("");
console.log(`${plan.rows.length} sizes. ${changes.length} SKUs would change. ${plan.rows.length - changes.length} already match.`);
console.log(apply ? "Applying SKU changes." : "Dry run only. Nothing was written. Run with --apply to update the SKU field.");

if (!apply) process.exit(0);

for (const row of changes) {
  const { error: updateError } = await supabase.from("product_variants").update({ sku: row.newSku }).eq("id", row.id);
  if (updateError) {
    console.error(`Could not update ${row.oldSku}.`);
    process.exit(1);
  }
}
console.log(`Updated ${changes.length} SKUs.`);
