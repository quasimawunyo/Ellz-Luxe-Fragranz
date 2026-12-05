"use client";

import Link from "next/link";
import { HOUSE_BRANDS } from "@/lib/catalog/brands";
import type { CatalogCategory, CatalogCollection } from "@/lib/catalog/types";
import type { ShopFacet } from "@/lib/catalog/helpers";
import type { ShopFilters } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function ShopFilters({
  filters,
  collections,
  categories,
  facets,
  idPrefix,
  query,
  onQueryChange,
}: {
  filters: ShopFilters;
  collections: CatalogCollection[];
  categories: CatalogCategory[];
  facets: { for: ShopFacet[]; scent: ShopFacet[]; size: ShopFacet[] };
  idPrefix: string;
  query: string;
  onQueryChange: (value: string) => void;
}) {
  const fieldId = (name: string) => `${idPrefix}-${name}`;

  return (
    <form className="space-y-6" method="get">
      <div>
        <Label htmlFor={fieldId("q")}>Search</Label>
        <Input
          id={fieldId("q")}
          name="q"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Name, notes, brand"
          autoComplete="off"
        />
      </div>
      <div>
        <Label htmlFor={fieldId("collection")}>Collection</Label>
        <select
          id={fieldId("collection")}
          name="collection"
          defaultValue={filters.collection ?? ""}
          className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base md:text-sm"
        >
          <option value="">All collections</option>
          {collections.map((collection) => (
            <option key={collection.id} value={collection.slug}>
              {collection.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor={fieldId("brand")}>Brand</Label>
        <select
          id={fieldId("brand")}
          name="brand"
          defaultValue={filters.brand ?? ""}
          className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base md:text-sm"
        >
          <option value="">All brands</option>
          {HOUSE_BRANDS.map((brand) => (
            <option key={brand.slug} value={brand.slug}>
              {brand.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor={fieldId("category")}>Category</Label>
        <select
          id={fieldId("category")}
          name="category"
          defaultValue={filters.category ?? ""}
          className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base md:text-sm"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      <FacetSelect id={fieldId("for")} name="for" label="For" value={filters.for ?? ""} options={facets.for} />
      <FacetSelect id={fieldId("scent")} name="scent" label="Scent family" value={filters.scent ?? ""} options={facets.scent} />
      <FacetSelect id={fieldId("size")} name="size" label="Size" value={filters.size ? String(filters.size) : ""} options={facets.size} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={fieldId("min")}>Price from</Label>
          <Input id={fieldId("min")} name="min" inputMode="numeric" defaultValue={filters.min ?? ""} placeholder="GH₵" />
        </div>
        <div>
          <Label htmlFor={fieldId("max")}>Price to</Label>
          <Input id={fieldId("max")} name="max" inputMode="numeric" defaultValue={filters.max ?? ""} placeholder="GH₵" />
        </div>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" name="arrival" value="1" defaultChecked={filters.arrival === "1"} className="size-5" />
        New arrivals
      </label>
      <div>
        <Label htmlFor={fieldId("sort")}>Sort</Label>
        <select
          id={fieldId("sort")}
          name="sort"
          defaultValue={filters.sort}
          className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base md:text-sm"
        >
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </div>
      <Button type="submit" className="w-full">
        Apply
      </Button>
      <Link href="/shop" className="flex min-h-11 items-center justify-center text-sm text-taupe">
        Clear filters
      </Link>
    </form>
  );
}

function FacetSelect({
  id,
  name,
  label,
  value,
  options,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  options: ShopFacet[];
}) {
  if (!options.length && !value) return null;
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select id={id} name={name} defaultValue={value} className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base md:text-sm">
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label} ({option.count})
          </option>
        ))}
      </select>
    </div>
  );
}
