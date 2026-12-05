import { sizeListLabel } from "@/lib/catalog/helpers";

export type ProductAudience = "him" | "her" | "unisex";

export type ProductDescriptionInput = {
  brand: string;
  name: string;
  slug: string;
  concentration?: string | null;
  audience?: ProductAudience | null;
  notes?: {
    top?: string[] | null;
    heart?: string[] | null;
    base?: string[] | null;
  } | null;
  scentFamilies?: string[] | null;
  sizesMl?: number[] | null;
};

const PLACEHOLDER_DESCRIPTION = /^.+\s+eau de parfum,\s+\d+\s*ml(?:\s+and\s+\d+\s*ml)*\.?$/i;

export function descriptionPatternIndex(slug: string) {
  let hash = 5381;
  const key = slug.trim().toLowerCase() || "bottle";
  for (let index = 0; index < key.length; index += 1) {
    hash = ((hash * 33) ^ key.charCodeAt(index)) >>> 0;
  }
  return hash % 4;
}

export function isPlaceholderDescription(description: string) {
  const text = description.replace(/\s+/g, " ").trim();
  if (!text || text.includes(". ")) return false;
  return PLACEHOLDER_DESCRIPTION.test(text);
}

export function descriptionShouldBeReplaced(description: string) {
  const text = description.replace(/\s+/g, " ").trim();
  if (!text) return true;
  if (text.length >= 60 && !isPlaceholderDescription(text)) return false;
  return text.length < 60 || isPlaceholderDescription(text);
}

export function resolveProductDescription(current: string, input: ProductDescriptionInput) {
  if (!descriptionShouldBeReplaced(current)) return current;
  return generateProductDescription(input);
}

export function publishingNeedsDescription(previousStatus: string | null, nextStatus: string, description: string) {
  if (nextStatus !== "published" || previousStatus !== "draft") return false;
  return description.replace(/\s+/g, " ").trim().length < 60;
}

function cleanList(values: string[] | null | undefined) {
  return (values ?? []).map((value) => value.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function joinList(values: string[]) {
  if (values.length === 0) return "";
  if (values.length === 1) return values[0];
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}

function bottleTitle(brand: string, name: string) {
  const house = brand.trim();
  const bottle = name.trim();
  if (!house) return bottle;
  if (!bottle) return house;
  if (bottle.toLowerCase().includes(house.toLowerCase())) return bottle;
  return `${house} ${bottle}`;
}

function audienceWord(audience: ProductAudience | null | undefined) {
  if (audience === "him" || audience === "her") return audience;
  return "everyone";
}

function suitsPerson(audience: ProductAudience | null | undefined) {
  if (audience === "him") return "a man";
  if (audience === "her") return "a woman";
  return "anyone";
}

function familyLabel(value: string) {
  return value.replace(/-/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

function sentence(value: string) {
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.endsWith(".") ? text : `${text}.`;
}

function capitalize(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function openingSentence(pattern: number, title: string, kind: string, who: string, sizes: string) {
  const sized = sizes ? `, in ${sizes}` : "";
  if (pattern === 1) return sentence(`For ${who}, ${title} is ${kind}${sized}`);
  if (pattern === 2) return sentence(`${title}, ${kind} for ${who}${sized}`);
  if (pattern === 3) return sentence(`${title} is for ${who}, and it is ${kind}${sized}`);
  return sentence(`${title} is ${kind} for ${who}${sized}`);
}

function notesSentence(top: string[], heart: string[], base: string[]) {
  const topList = joinList(top);
  const heartList = joinList(heart);
  const baseList = joinList(base);
  if (!topList && !heartList && !baseList) return "";
  const baseVerb = base.length === 1 ? "sits" : "sit";
  const clauses: string[] = [];
  if (topList) clauses.push(`opens with ${topList}`);
  if (heartList) clauses.push(`then ${heartList}`);
  if (baseList) clauses.push(`${clauses.length ? "and " : ""}${baseList} ${baseVerb} underneath`);
  if (clauses[0].startsWith("opens with")) clauses[0] = `It ${clauses[0]}`;
  else if (clauses[0].startsWith("then ")) clauses[0] = capitalize(clauses[0]);
  else clauses[0] = capitalize(clauses[0]);
  return sentence(clauses.join(", "));
}

function suitsSentence(audience: ProductAudience | null | undefined, families: string[]) {
  const labels = families.map(familyLabel).filter(Boolean);
  if (!labels.length) return "";
  return sentence(`It suits ${suitsPerson(audience)} who likes ${joinList(labels)} fragrances`);
}

function withMinimumLength(text: string, title: string, brand: string, name: string) {
  if (!brand.trim() || !name.trim() || text.length >= 60) return text;
  const named = `${text} The bottle is ${title}.`;
  if (named.length >= 60) return named;
  return `${named} ${title} is the name on the bottle.`;
}

export function generateProductDescription(input: ProductDescriptionInput) {
  const brand = input.brand ?? "";
  const name = input.name ?? "";
  const title = bottleTitle(brand, name);
  const kind = input.concentration?.trim() || "a fragrance";
  const who = audienceWord(input.audience);
  const sizes = sizeListLabel((input.sizesMl ?? []).filter((size) => size > 0));
  const pattern = descriptionPatternIndex(input.slug ?? "");
  const top = cleanList(input.notes?.top);
  const heart = cleanList(input.notes?.heart);
  const base = cleanList(input.notes?.base);
  const parts = [
    openingSentence(pattern, title, kind, who, sizes),
    notesSentence(top, heart, base),
    suitsSentence(input.audience, input.scentFamilies ?? []),
  ].filter(Boolean);
  return withMinimumLength(parts.join(" "), title, brand, name);
}
