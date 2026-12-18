import { chatTicketSecret, signChatTicket } from "@/lib/chat-ticket";
import { visitorIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ticket = signChatTicket(chatTicketSecret(), visitorIp(request.headers));
  return Response.json(
    { ticket },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
