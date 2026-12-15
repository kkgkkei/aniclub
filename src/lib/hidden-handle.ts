// 運営者の X ハンドルはサイト上に表示しない（リンク先はそのまま）。
const HIDDEN_HANDLE = "shgnzr";

export function isHiddenHandle(handle: string) {
  return handle.replace(/^@/, "").toLowerCase() === HIDDEN_HANDLE;
}

/** 表示用: x.com/shgnzr/status/123 → x.com/i/status/123（X 上で同じポストに飛べる形式） */
export function hideOperatorInUrl(url: string) {
  return url.replace(/((?:twitter|x)\.com)\/shgnzr(?=\/|$)/gi, "$1/i");
}
