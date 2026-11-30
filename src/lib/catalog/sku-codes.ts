const STOP = new Set(["a", "an", "and", "the", "of", "for", "on", "de", "du", "al", "el", "la", "le"]);

export type SkuRow = {
  id: string;
  product: string;
  sizeMl: number | null;
  oldSku: string;
};

export type SkuPlan = {
  id: string;
  product: string;
  sizeMl: number | null;
  oldSku: string;
  newSku: string;
};

function words(name: string) {
  return (name.match(/[A-Za-z]+(?:'[A-Za-z]+)*/g) ?? []).filter((word) => !STOP.has(word.toLowerCase()));
}

export function letterOptions(name: string) {
  const parts = words(name);
  const options: string[] = [];
  const push = (value: string) => {
    const code = value.toUpperCase().replace(/[^A-Z]/g, "");
    if (code.length < 2 || code.length > 4 || options.includes(code)) return;
    options.push(code);
  };
  if (!parts.length) return ["BTL"];
  if (parts.length === 1) {
    const word = parts[0].toUpperCase().replace(/[^A-Z]/g, "");
    for (let length = 2; length <= Math.min(4, word.length); length += 1) push(word.slice(0, length));
    return options.length ? options : ["BTL"];
  }
  const initials = parts.map((part) => part[0] ?? "").join("");
  for (let length = 2; length <= Math.min(4, initials.length); length += 1) push(initials.slice(0, length));
  const first = parts[0].toUpperCase().replace(/[^A-Z]/g, "");
  const second = (parts[1][0] ?? "").toUpperCase();
  for (let length = 2; length <= Math.min(3, first.length); length += 1) push(`${first.slice(0, length)}${second}`);
  if (parts[2]) push(`${first.slice(0, 2)}${second}${parts[2][0] ?? ""}`);
  return options.length ? options : ["BTL"];
}

export function planSkus(rows: SkuRow[]): { rows: SkuPlan[] } | { error: string } {
  const products = [...new Set(rows.map((row) => row.product))].sort((a, b) => a.localeCompare(b));
  const taken = new Set<string>();
  const codeByProduct = new Map<string, string>();
  for (const product of products) {
    const code = letterOptions(product).find((option) => !taken.has(option));
    if (!code) return { error: `No unique letters left for ${product}.` };
    taken.add(code);
    codeByProduct.set(product, code);
  }
  const planned: SkuPlan[] = [];
  const seen = new Set<string>();
  for (const row of [...rows].sort((a, b) => a.product.localeCompare(b.product) || (a.sizeMl ?? 0) - (b.sizeMl ?? 0) || a.id.localeCompare(b.id))) {
    if (row.sizeMl == null) return { error: `${row.product} has no size in ml, so its SKU was left alone.` };
    const code = codeByProduct.get(row.product);
    const newSku = `ELF-${code}-${row.sizeMl}`;
    if (seen.has(newSku)) return { error: `${newSku} would be used twice.` };
    seen.add(newSku);
    planned.push({ ...row, newSku });
  }
  return { rows: planned };
}
