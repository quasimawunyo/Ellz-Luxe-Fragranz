import { getAuthContext } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthContext().catch(() => null);
  return Response.json(
    {
      signedIn: Boolean(auth?.user),
      isAdmin: auth?.role === "admin" || auth?.role === "super_admin",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
