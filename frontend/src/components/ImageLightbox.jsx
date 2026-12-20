import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { XIcon, DownloadIcon, ExternalLinkIcon, Loader2Icon } from "lucide-react";

// derive a sensible file name from the image URL (e.g. Cloudinary ".../abc123.jpg")
const getFileName = (url, fallbackId) => {
  const fallback = `chat-image-${fallbackId || Date.now()}.jpg`;
  try {
    const { pathname } = new URL(url, window.location.origin);
    const last = decodeURIComponent(pathname.split("/").filter(Boolean).pop() || "");
    if (!last) return fallback;
    return /\.[a-z0-9]{2,5}$/i.test(last) ? last : `${last}.jpg`;
  } catch {
    return fallback;
  }
};

function ImageLightbox({ src, alt = "Shared image", fileId, onClose }) {
  const [isDownloading, setIsDownloading] = useState(false);
  const closeBtnRef = useRef(null);
  const fileName = getFileName(src, fileId);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousActive = document.activeElement;

    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        // capture phase + stopImmediatePropagation so ChatHeader's Escape handler doesn't close the chat too
        event.stopImmediatePropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (previousActive instanceof HTMLElement) previousActive.focus?.();
    };
  }, [onClose]);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    try {
      const res = await fetch(src, { mode: "cors" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
      toast.success("Image downloaded");
    } catch {
      // some remote hosts block cross-origin fetch — open the image so it can be saved from the browser
      const win = window.open(src, "_blank", "noopener,noreferrer");
      if (win) {
        toast("Opened image in a new tab — right-click or long-press and choose “Save image as…”");
      } else {
        toast.error("Could not download the image. Allow pop-ups and try again.");
      }
    } finally {
      setIsDownloading(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      className="fixed inset-0 z-[100] flex flex-col bg-slate-950/90 backdrop-blur-md lightbox-fade-in"
    >
      {/* toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
        <p className="min-w-0 truncate text-sm font-medium text-slate-200" title={fileName}>
          {fileName}
        </p>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            aria-label="Download image"
            title="Download image"
            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDownloading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <DownloadIcon className="size-4" />
            )}
            <span className="hidden sm:inline">{isDownloading ? "Saving..." : "Download"}</span>
          </button>

          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open image in new tab"
            title="Open in new tab"
            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
          >
            <ExternalLinkIcon className="size-4" />
            <span className="hidden sm:inline">Open</span>
          </a>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            title="Close (Esc)"
            className="rounded-lg bg-white/10 p-2 text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      </div>

      {/* image area — click outside the image to close */}
      <div
        className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          onClick={(event) => event.stopPropagation()}
          className="max-h-full max-w-full rounded-xl object-contain shadow-2xl ring-1 ring-white/10"
        />
      </div>
    </div>,
    document.body
  );
}

export default ImageLightbox;
