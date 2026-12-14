import { sessionUser, xLoginEnabled } from "@/lib/xauth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = xLoginEnabled() ? sessionUser(request) : null;
  return Response.json(
    {
      enabled: xLoginEnabled(),
      user: user ? { name: user.name, username: user.username, image: user.image } : null,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
