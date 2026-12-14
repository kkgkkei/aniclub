/** Client-side: login URL that returns the visitor to the page they are on. */
export function loginHref() {
  const here = window.location.pathname + window.location.search;
  return "/api/auth/signin/twitter?returnTo=" + encodeURIComponent(here);
}
