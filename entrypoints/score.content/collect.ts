export async function collect(
  onProgress: (page: number, total: number) => void,
) {
  const viewer = document.querySelector("#jmuse-scroller-component");
  const first = viewer?.querySelector<HTMLImageElement>('img[src*=".svg"]');
  const label = first?.alt.match(/(\d+)\s+(?:of|\/)\s*(\d+)/i);
  const pageClass = first?.parentElement?.classList[0];
  if (!viewer || !label || !pageClass)
    throw new Error(
      "Open the score viewer and wait for a sheet to appear, then try again.",
    );
  const slots = [...viewer.children].filter((node) =>
    node.classList.contains(pageClass),
  );
  const total = Number(label[2]);
  if (slots.length !== total)
    throw new Error("The viewer page count could not be verified.");
  const positions: [Element, number, number][] = [];
  for (let node: Element | null = viewer; node; node = node.parentElement) {
    positions.push([node, node.scrollLeft, node.scrollTop]);
  }
  const pages = [];
  try {
    for (const [index, slot] of slots.entries()) {
      if (!slot.isConnected)
        throw new Error("The score changed during export.");
      onProgress(index + 1, total);
      slot.scrollIntoView({ behavior: "instant", block: "center" });
      const deadline = Date.now() + 15000;
      let image: HTMLImageElement | null;
      do {
        image = slot.querySelector<HTMLImageElement>('img[src*=".svg"]');
        if (image?.complete && image.naturalWidth) break;
        await new Promise((resolve) => setTimeout(resolve, 150));
      } while (Date.now() < deadline);
      const number = image?.alt.match(/(\d+)\s+(?:of|\/)\s*(\d+)/i);
      if (
        !image?.naturalWidth ||
        Number(number?.[1]) !== index + 1 ||
        Number(number?.[2]) !== total
      ) {
        throw new Error(
          "Could not verify page " +
            (index + 1) +
            " of " +
            total +
            ". Try opening that page in the viewer.",
        );
      }
      pages.push(image.currentSrc || image.src);
    }
    return pages;
  } finally {
    for (const [node, left, top] of positions)
      node.scrollTo({ left, top, behavior: "instant" });
  }
}
