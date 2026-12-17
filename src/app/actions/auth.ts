"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createUserSupabase } from "@/lib/supabase/server";
import { env, isSupabaseConfigured } from "@/lib/env";
import { validationState } from "@/lib/forms/errors";
import { profileSchema, signInSchema, signUpSchema } from "@/lib/validations";
import { publicAuthError } from "@/lib/auth/errors";
import { rateLimit, visitorIp } from "@/lib/rate-limit";
import { safeInternalPath } from "@/lib/security/paths";

const AUTH_WAIT = "Please wait a few minutes, then try again.";

async function authLimited(email?: string) {
  const ip = visitorIp(await headers());
  if (!(await rateLimit(`auth:ip:${ip}`, 8, 15 * 60_000)).ok) return true;
  if (email && !(await rateLimit(`auth:email:${email.trim().toLowerCase()}`, 8, 15 * 60_000)).ok) return true;
  return false;
}

export async function signInAction(_prev: { error?: string } | null, formData: FormData) {
  if (!isSupabaseConfigured()) {
    return { error: "Sign-in is not set up yet. Ask the person who built the shop." };
  }
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return validationState(parsed.error);
  if (await authLimited(parsed.data.email)) return { error: AUTH_WAIT };
  const supabase = await createUserSupabase();
  const { error } = await supabase!.auth.signInWithPassword(parsed.data);
  if (error) return { error: publicAuthError(error.message) };
  redirect(safeInternalPath(formData.get("next")));
}

export async function signUpAction(_prev: { error?: string; ok?: boolean; message?: string } | null, formData: FormData) {
  if (!isSupabaseConfigured()) {
    return { error: "Sign-in is not set up yet. Ask the person who built the shop." };
  }
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    fullName: formData.get("fullName"),
  });
  if (!parsed.success) return validationState(parsed.error);
  if (await authLimited(parsed.data.email)) return { error: AUTH_WAIT };
  const supabase = await createUserSupabase();
  const { error } = await supabase!.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${env.siteUrl}/auth/callback`,
    },
  });
  if (error) return { error: publicAuthError(error.message) };
  return { ok: true as const, message: "Check your email to confirm your account." };
}

export async function signOutAction() {
  const supabase = await createUserSupabase();
  await supabase?.auth.signOut();
  redirect("/");
}

export async function recoverPasswordAction(_prev: { error?: string; ok?: boolean; message?: string } | null, formData: FormData) {
  if (!isSupabaseConfigured()) {
    return { error: "Sign-in is not set up yet. Ask the person who built the shop." };
  }
  const parsed = signInSchema.pick({ email: true }).safeParse({ email: formData.get("email") });
  if (!parsed.success) return validationState(parsed.error);
  if (await authLimited(parsed.data.email)) return { error: AUTH_WAIT };
  const supabase = await createUserSupabase();
  const { error } = await supabase!.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${env.siteUrl}/auth/callback?next=/account`,
  });
  if (error) return { error: publicAuthError(error.message) };
  return { ok: true as const, message: "If that account exists, a reset email is on its way." };
}

export async function updateProfileAction(_prev: { error?: string; ok?: boolean; message?: string } | null, formData: FormData) {
  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone") || undefined,
  });
  if (!parsed.success) return validationState(parsed.error);
  const supabase = await createUserSupabase();
  if (!supabase) return { error: "Sign-in is not set up yet. Ask the person who built the shop." };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in required." };
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone ?? null })
    .eq("id", user.id);
  if (error) return { error: "Could not save your profile." };
  return { ok: true as const, message: "Profile updated." };
}
