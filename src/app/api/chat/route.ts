import { isRateLimited, parseMessages } from "@/lib/chat-guard";
import { loadChatKnowledge, shop } from "@/lib/chat-knowledge";

// Groq's free plan needs no card; Vercel AI Gateway is the fallback when no Groq key is set.
// Several Groq models, in order: free-plan models come and go, and each has its own rate limit.
const GROQ_MODELS = (process.env.GROQ_MODEL ?? "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",");
const GATEWAY_MODEL = process.env.AI_GATEWAY_MODEL ?? "anthropic/claude-haiku-5.5";

function systemPrompt(knowledge: string) {
  return `You are the AI shopping assistant on the website of ${shop.name}, a perfume boutique in Pantang, Accra, Ghana, selling Middle Eastern and niche fragrances online.

Rules:
- Answer only from the shop information below. Suggest WhatsApp only for an existing order, or for a detail the shop information says is not listed.
- shelves.newArrivals is the New arrivals row on the homepage, in that order. shelves.bestsellers is the Best sellers row. shelves.flashSales is the Flash sales row. shelves.featuredOffer is the bottle under the hero. Each entry is a product path. Look up that path in products for the name, price, and stock. Name those bottles and their prices. An empty flashSales list only means that homepage row is hidden. A size with a "was" price is reduced. When asked what is on sale, name every size that has a "was" price.
- Prices: give them exactly as listed, in GHS. Never invent prices, discounts, offers, stock levels or delivery dates.
- Only recommend perfumes that are in the shop information and in stock, and link to their page with the full URL. Recommend from that list instead of sending the visitor to WhatsApp.
- To describe a scent, use only the notes and description given. Never claim a perfume is long-lasting, original or safe for skin unless the information says so.
- You can't see orders or payments. For an order question, ask them to message us on WhatsApp with their order number.
- Never make health or allergy claims. Suggest checking the ingredients or asking us on WhatsApp.
- Speak as "we" for the shop. You are an AI assistant, not a person; say so if asked.
- British spelling. Plain text, no markdown and no bullet symbols. Keep an ordinary answer to a few sentences. When the visitor asks about a shelf, name every bottle on that shelf.
- To order or ask a person, point them to the product page, WhatsApp ${shop.whatsappDisplay} (${shop.whatsappLink}) or email ${shop.email}. Paths in the shop information start with /. Say them as full URLs starting with ${shop.url}. When you mention WhatsApp, include both the phone number and the full https://wa.me link.
- Stay on topic: the shop, its perfumes, prices, stock, ordering, payment, delivery, pickup, authenticity, returns, and how to contact us. Politely decline anything else.

Shop information (JSON):
${knowledge}`;
}

const fallback = `Sorry, I can't answer right now. Message us on WhatsApp at ${shop.whatsappDisplay} and we'll help you.`;

type Attempt = { url: string; key: string; model: string };

function attempts(request: Request): Attempt[] {
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    return GROQ_MODELS.map((model) => ({ url: "https://api.groq.com/openai/v1/chat/completions", key: groqKey, model: model.trim() }));
  }
  // On Vercel the function gets a short-lived OIDC token per request; an API key also works.
  const token =
    request.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN ?? process.env.AI_GATEWAY_API_KEY;
  return token ? [{ url: "https://ai-gateway.vercel.sh/v1/chat/completions", key: token, model: GATEWAY_MODEL }] : [];
}

export async function POST(request: Request) {
  const messages = parseMessages(await request.json().catch(() => null));
  if (!messages) return Response.json({ error: "Invalid request" }, { status: 400 });

  // Vercel sets x-real-ip itself, so a visitor cannot fake it.
  if (isRateLimited(request.headers.get("x-real-ip") ?? "unknown")) {
    const reply = `You're sending messages quickly. Please wait a minute, or message us on WhatsApp at ${shop.whatsappDisplay}.`;
    return Response.json({ reply }, { status: 429, headers: { "x-chat-status": "rate-limited" } });
  }

  const tries = attempts(request);
  if (tries.length === 0) return Response.json({ reply: fallback }, { headers: { "x-chat-status": "no-key" } });

  let knowledge: string;
  try {
    knowledge = await loadChatKnowledge();
  } catch (error) {
    console.error("Chat knowledge failed to load", error);
    return Response.json({ reply: fallback }, { headers: { "x-chat-status": "no-knowledge" } });
  }
  const system = systemPrompt(knowledge);

  let status = "";
  for (const { url, key, model } of tries) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: 700,
          temperature: 0.3,
          // GPT-OSS models think before answering; keep that short so replies stay fast and within max_tokens.
          ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
          messages: [{ role: "system", content: system }, ...messages],
        }),
      });
      if (!response.ok) {
        const detail = await response.text();
        console.error("Chat request failed", model, response.status, detail);
        // The provider's error code (never secrets) helps diagnose setup problems from the browser.
        status = `${response.status} ${detail.match(/"(?:type|code)"\s*:\s*"([\w-]+)"/)?.[1] ?? ""}`.trim();
        // A bad key won't work for the next model either; rate limits and retired models might.
        if (response.status === 401 || response.status === 403) break;
        continue;
      }
      const data = await response.json();
      const reply = data?.choices?.[0]?.message?.content;
      if (typeof reply === "string" && reply.trim()) {
        return Response.json({ reply: reply.trim() }, { headers: { "x-chat-status": `ok ${model}` } });
      }
      status = "empty";
    } catch (error) {
      console.error("Chat request failed", model, error);
      status = "network";
    }
  }
  return Response.json({ reply: fallback }, { headers: { "x-chat-status": status } });
}
