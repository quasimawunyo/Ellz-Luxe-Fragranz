"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Message = { role: "user" | "assistant"; content: string };

const greeting: Message = {
  role: "assistant",
  content:
    "Hello! I'm the Ellz Luxe AI assistant. Ask me about our perfumes, prices, payment or delivery.",
};

const suggestions = ["What do you recommend?", "How do I pay?", "How does delivery work?"];

const SITE_HOST = "ellzluxefragranz.com";

function Linkified({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s)]+[^\s).,]|wa\.me\/\d+)/g).map((part, i) => {
    const wa = part.startsWith("wa.me/");
    if (!wa && !/^https?:\/\//.test(part)) return <span key={i}>{part}</span>;
    const href = wa ? `https://${part}` : part;
    const label = wa ? part : part.replace(/^https:\/\/(www\.)?(ellzluxefragranz\.com)?/, "") || SITE_HOST;
    return (
      <a key={i} href={href} className="font-medium underline underline-offset-2" target={href.includes(SITE_HOST) ? undefined : "_blank"} rel="noreferrer">
        {label}
      </a>
    );
  });
}

export function ChatAssistant() {
  const [ticket, setTicket] = useState("");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([greeting]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, busy]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat-ticket", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { ticket?: string } | null) => {
        if (!cancelled && data?.ticket) setTicket(data.ticket);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const opener = openerRef.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  if (pathname.startsWith("/admin")) return null;

  async function send(text: string) {
    const content = text.trim().slice(0, 1000);
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      let pass = ticket;
      if (!pass) {
        const issued = await fetch("/api/chat-ticket", { cache: "no-store" }).then((response) => (response.ok ? response.json() : null));
        pass = issued?.ticket ?? "";
        if (pass) setTicket(pass);
      }
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-chat-ticket": pass },
        body: JSON.stringify({ messages: next.slice(1).slice(-12) }),
      });
      const data = await response.json();
      setMessages([...next, { role: "assistant", content: data.reply ?? "Sorry, something went wrong. Please message us on WhatsApp." }]);
    } catch {
      setMessages([...next, { role: "assistant", content: "Sorry, I couldn't connect. Please message us on WhatsApp." }]);
    } finally {
      setBusy(false);
    }
  }

  const onProduct = pathname.startsWith("/product/");
  const onCheckout = pathname.startsWith("/checkout");
  const buttonPlace = onProduct
    ? "bottom-[calc(16.5rem+env(safe-area-inset-bottom))] lg:bottom-[5.5rem]"
    : "bottom-[calc(8.75rem+env(safe-area-inset-bottom))] lg:bottom-[5.5rem]";
  if (onCheckout) return null;

  return (
    <>
      {open ? (
        <div
          role="dialog"
          aria-label="Chat with the Ellz Luxe AI assistant"
          className="fixed inset-x-3 bottom-3 z-[60] flex max-h-[min(640px,calc(100dvh-24px))] flex-col overflow-hidden rounded-2xl border border-ground/15 bg-snow shadow-[0_12px_40px_rgba(0,0,0,0.25)] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px]"
        >
          <div className="flex items-center gap-3 bg-ground px-4 py-3 text-on-dark">
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">Ellz Luxe Fragranz</p>
              <p className="text-xs text-muted-dark">AI assistant</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="flex size-10 items-center justify-center rounded-full hover:bg-snow/10"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div ref={listRef} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-snow px-4 py-4 text-[15px] leading-relaxed text-ground">
            {messages.map((m, i) => (
              <p
                key={i}
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 ${m.role === "user" ? "ml-auto bg-ground text-on-dark" : "border border-ground/15 bg-snow text-ground"}`}
              >
                {m.role === "assistant" ? <Linkified text={m.content} /> : m.content}
              </p>
            ))}
            {busy ? <p className="w-fit rounded-2xl border border-ground/15 bg-snow px-3.5 py-2.5 text-taupe">Typing…</p> : null}
            {messages.length === 1 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestions.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="min-h-10 rounded-full border border-ground/20 bg-snow px-3.5 py-2 text-sm font-medium text-ground hover:border-ground">
                    {s}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
            className="border-t border-ground/15 p-3"
          >
            <div className="flex items-end gap-2">
              <label htmlFor="chat-input" className="sr-only">Your question</label>
              <textarea
                id="chat-input"
                ref={inputRef}
                rows={1}
                maxLength={1000}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send(input);
                  }
                }}
                placeholder="Ask a question"
                className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-ground/15 bg-snow px-3 py-2.5 text-base text-ground outline-none focus:border-ground"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ground text-on-dark disabled:opacity-40"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-xs text-taupe">
              AI answers can be wrong. Check the product page before you order.
            </p>
          </form>
        </div>
      ) : null}

      <button
        ref={openerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ask our AI assistant"
        aria-expanded={open}
        className={`fixed right-3 z-50 inline-flex size-11 items-center justify-center rounded-full border border-on-dark/30 bg-ground text-on-dark shadow-[0_6px_20px_rgba(0,0,0,0.28)] sm:right-4 sm:size-[52px] lg:right-6 lg:size-auto lg:min-h-12 lg:gap-2 lg:px-4 lg:py-3 lg:text-sm lg:font-semibold ${buttonPlace} ${open ? "hidden" : ""}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 lg:size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
        </svg>
        <span className="sr-only lg:not-sr-only">Ask us</span>
      </button>
    </>
  );
}
