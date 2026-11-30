"use client";

import { useState } from "react";
import { requestReviewLinks } from "@/app/actions/reviews";
import { Button } from "@/components/ui/button";

export function AskForReview({ orderId }: { orderId: string }) {
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [working, setWorking] = useState(false);

  async function send(again: boolean) {
    setWorking(true);
    const result = await requestReviewLinks(orderId, again);
    setWorking(false);
    if ("already" in result && result.already) {
      const when = new Intl.DateTimeFormat("en-GH", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" }).format(new Date(result.askedAt));
      setConfirm(true);
      setNote(`A review request was sent on ${when}.`);
      return;
    }
    if ("error" in result && result.error) {
      setNote(result.error);
      return;
    }
    if ("href" in result && result.href) {
      window.open(result.href, "_blank", "noopener,noreferrer");
      setConfirm(false);
      setNote("WhatsApp should open with the review link.");
    }
  }

  return (
    <section className="mt-4 rounded-[1.25rem] border border-espresso/10 bg-white p-5">
      <h2 className="font-serif text-2xl">Ask for a review on WhatsApp</h2>
      <p className="mt-2 text-sm text-taupe">One link for each bottle, usable once, for 60 days.</p>
      <Button type="button" className="mt-4" disabled={working} onClick={() => send(false)}>
        Ask for a review on WhatsApp
      </Button>
      {confirm ? (
        <Button type="button" variant="outline" className="mt-3 ml-3" disabled={working} onClick={() => send(true)}>
          Ask again
        </Button>
      ) : null}
      {note ? <p className="mt-3 text-sm">{note}</p> : null}
    </section>
  );
}
