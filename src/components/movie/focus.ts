/**
 * Call before `from` may leave the page; run the result once it has. If focus was
 * lost with it, focus goes to the next film, or to the page's main heading.
 */
export function trackFocus(from: Element | null): () => void {
  const film = from?.closest("[data-film]");
  const neighbours = [film?.nextElementSibling, film?.previousElementSibling];

  return () => {
    if (from?.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    const near = neighbours.find(n => n?.isConnected)?.querySelector<HTMLElement>("button");
    if (near) return near.focus();
    const heading = document.querySelector<HTMLElement>("[data-focus-fallback]") ?? document.querySelector<HTMLElement>("h1");
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  };
}
