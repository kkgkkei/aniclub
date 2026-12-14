export async function readJson(request: Request, max = 100_000) {
  const text = await request.text();
  if (text.length > max) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export function jsonError(error: string, status: number) {
  return Response.json({ error }, { status });
}
