export function withBase(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${base}${path}`;
}

export function isPreviewBuild() {
  return process.env.STATIC_PREVIEW === "1" || process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";
}
