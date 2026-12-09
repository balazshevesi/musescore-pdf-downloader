import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { collect } from "./collect";
import controlsCss from "./style.css?inline";
import "./print.css";

async function printScore(progress: (page: number, total: number) => void) {
  const pages = await collect(progress);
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

function DownloadButton() {
  const busy = useRef(false);
  const [label, setLabel] = useState("Download score as PDF");
  const [error, setError] = useState("");
  async function download() {
    if (busy.current) return;
    busy.current = true;
    setError("");
    try {
      await printScore((page, total) =>
        setLabel(`Loading page ${page} of ${total}…`),
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not prepare score.",
      );
    } finally {
      busy.current = false;
      setLabel("Download score as PDF");
    }
  }
  useEffect(() => {
    const listener = (message: unknown) => {
      if (message === "print-score") void download();
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, []);
  return (
    <aside className="fixed right-5 bottom-5 z-[2147483646] max-w-xs text-right font-sans">
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-white p-3 text-sm text-red-800 shadow"
        >
          {error}
        </p>
      )}
      <button
        className="cursor-pointer rounded-full border-0 bg-teal-800 px-5 py-3 font-semibold text-white shadow-lg hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-wait"
        type="button"
        disabled={busy.current}
        onClick={download}
      >
        {label}
      </button>
    </aside>
  );
}

export default defineContentScript({
  matches: ["https://musescore.com/*", "https://www.musescore.com/*"],
  main(ctx) {
    const host = document.createElement("div");
    host.id = "score-print-controls";
    const shadow = host.attachShadow({ mode: "open" });
    const stylesheet = new CSSStyleSheet();
    stylesheet.replaceSync(controlsCss);
    shadow.adoptedStyleSheets = [stylesheet];
    const root = createRoot(shadow);
    root.render(<DownloadButton />);
    function sync() {
      const viewer = document.querySelector("#jmuse-scroller-component");
      if (viewer) {
        if (!host.isConnected) document.body.append(host);
      } else host.remove();
    }
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
    });
    sync();
    ctx.onInvalidated(() => {
      observer.disconnect();
      root.unmount();
      host.remove();
    });
  },
});
