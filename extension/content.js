installControls();

function installControls() {
  const host = document.createElement("aside");
  host.id = "score-print-controls";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { position: fixed; right: 20px; bottom: 20px; z-index: 2147483646; max-width: 20rem; text-align: right; font: 16px system-ui; }
      button { border: 0; border-radius: 2rem; background: #115e59; color: white; padding: 12px 20px; font: inherit; font-weight: 600; cursor: pointer; }
      button:disabled { cursor: wait; }
      p { background: white; color: #991b1b; padding: 12px; }
      p:empty { display: none; }
    </style>
    <p role="alert"></p>
    <button type="button">Download score as PDF</button>
  `;
  const button = shadow.querySelector("button");
  const error = shadow.querySelector("p");
  const label = button.textContent;

  button.addEventListener("click", download);
  chrome.runtime.onMessage.addListener((message) => {
    if (message === "print-score") void download();
  });

  function updateButtonVisibility() {
    if (document.querySelector("#jmuse-scroller-component")) {
      if (!host.isConnected) document.body.append(host);
    } else host.remove();
  }
  new MutationObserver(updateButtonVisibility).observe(document.documentElement, {
    subtree: true,
    childList: true,
  });
  updateButtonVisibility();

  async function download() {
    if (button.disabled) return;
    button.disabled = true;
    error.textContent = "";
    try {
      await printScore((page, total) => {
        button.textContent = `Loading page ${page} of ${total}…`;
      });
    } catch (reason) {
      error.textContent =
        reason instanceof Error ? reason.message : "Could not prepare score.";
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }
}

async function printScore(progress) {
  const pages = await collectPageUrls(progress);
  const sheets = document.createElement("div");
  sheets.id = "score-print-sheets";
  document.body.append(sheets);
  try {
    await Promise.all(
      pages.map(async (url, index) => {
        const image = new Image();
        image.alt = `Sheet ${index + 1}`;
        image.src = url;
        sheets.append(image);
        await image.decode();
      }),
    );
    window.print();
  } finally {
    sheets.remove();
  }
}

async function collectPageUrls(onProgress) {
  const viewer = document.querySelector("#jmuse-scroller-component");
  const firstImage = viewer?.querySelector('img[src*=".svg"]');
  const label = parsePageLabel(firstImage);
  const pageClass = firstImage?.parentElement?.classList[0];
  if (!viewer || !label || !pageClass)
    throw new Error(
      "Open the score viewer and wait for a sheet to appear, then try again.",
    );
  const slots = [...viewer.children].filter((node) =>
    node.classList.contains(pageClass),
  );
  const total = label.total;
  if (slots.length !== total)
    throw new Error("The viewer page count could not be verified.");
  const positions = [];
  for (let node = viewer; node; node = node.parentElement) {
    positions.push([node, node.scrollLeft, node.scrollTop]);
  }
  const pages = [];
  try {
    // MuseScore loads sheet images as they scroll into view.
    for (const [index, slot] of slots.entries()) {
      if (!slot.isConnected)
        throw new Error("The score changed during export.");
      const pageNumber = index + 1;
      onProgress(pageNumber, total);
      slot.scrollIntoView({ behavior: "instant", block: "center" });
      const image = await waitForPageImage(slot, pageNumber, total);
      pages.push(image.currentSrc || image.src);
    }
    return pages;
  } finally {
    for (const [node, left, top] of positions)
      node.scrollTo({ left, top, behavior: "instant" });
  }
}

async function waitForPageImage(slot, pageNumber, total) {
  const deadline = Date.now() + 15000;
  let image;
  do {
    image = slot.querySelector('img[src*=".svg"]');
    if (image?.complete && image.naturalWidth) break;
    await new Promise((resolve) => setTimeout(resolve, 150));
  } while (Date.now() < deadline);

  const label = parsePageLabel(image);
  if (!image?.naturalWidth || label?.page !== pageNumber || label.total !== total) {
    throw new Error(
      `Could not verify page ${pageNumber} of ${total}. Try opening that page in the viewer.`,
    );
  }
  return image;
}

function parsePageLabel(image) {
  const match = image?.alt.match(/(\d+)\s+(?:of|\/)\s*(\d+)/i);
  if (match) return { page: Number(match[1]), total: Number(match[2]) };
}
