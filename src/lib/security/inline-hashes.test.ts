import { describe, expect, it } from "vitest";
import { inlineScriptHashes, sha256Csp } from "@/lib/security/inline-hashes";

describe("inline script hashes", () => {
  it("hashes executable inline scripts and skips JSON-LD and external files", () => {
    const theme = `(function(){try{if(localStorage.getItem("elf-theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}})()`;
    const html = `<!doctype html><script src="/theme.js"></script><script>${theme}</script><script type="application/ld+json">{"@type":"Store"}</script>`;
    expect(inlineScriptHashes(html)).toEqual([sha256Csp(theme)]);
  });
});
