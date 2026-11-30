"use client";

import { useActionState } from "react";
import { submitReviewAction } from "@/app/actions/reviews";
import { FormGuard } from "@/components/forms/form-guard";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export function ReviewForm({ token, defaultName }: { token: string; defaultName: string }) {
  const [state, action] = useActionState(submitReviewAction, null);
  if (state?.ok) return <p className="mt-8 text-lg">Thank you. We will show your review once we have read it.</p>;

  return (
    <form action={action} className="mt-8 space-y-4">
      <FormGuard />
      <input type="hidden" name="token" value={token} />
      <fieldset>
        <legend className="text-sm">Star rating</legend>
        <div className="mt-2 flex gap-3">
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="flex min-h-11 items-center gap-2 text-sm">
              <input type="radio" name="rating" value={star} required />
              {star}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" maxLength={80} />
      </div>
      <div>
        <Label htmlFor="body">Review</Label>
        <Textarea id="body" name="body" required minLength={10} maxLength={1000} />
      </div>
      <div>
        <Label htmlFor="displayName">Name</Label>
        <Input id="displayName" name="displayName" required maxLength={80} defaultValue={defaultName} />
      </div>
      {state?.error ? <p role="alert" className="text-sm text-red-800">{state.error}</p> : null}
      <Button type="submit">Send review</Button>
    </form>
  );
}
