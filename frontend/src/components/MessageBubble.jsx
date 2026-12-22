import { useState, useRef, useEffect, useCallback } from "react";
import { Languages, Loader2Icon, XIcon, ChevronDownIcon, Maximize2Icon } from "lucide-react";
import ImageLightbox from "./ImageLightbox";

// free translation api — no key needed, no backend needed
const LANGUAGES = [
  { code: "hi", label: "Hindi" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "ja", label: "Japanese" },
  { code: "zh", label: "Chinese" },
  { code: "ar", label: "Arabic" },
  { code: "pt", label: "Portuguese" },
  { code: "ru", label: "Russian" },
  { code: "ko", label: "Korean" },
  { code: "en", label: "English" },
];

const labelFor = (code) => LANGUAGES.find((l) => l.code === code)?.label || code;

function MessageBubble({ msg, isMine }) {
  const [translated, setTranslated] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("hi"); // default: Hindi
  const [openPicker, setOpenPicker] = useState(null); // null | "source" | "target"
  const [isImageOpen, setIsImageOpen] = useState(false);
  const controlsRef = useRef(null);

  const closeImage = useCallback(() => setIsImageOpen(false), []);

  // close language dropdown on outside click / Escape
  useEffect(() => {
    if (!openPicker) return;
    const handleClick = (e) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target)) {
        setOpenPicker(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        // stop the chat header's Escape-to-close handler from firing too
        e.stopPropagation();
        setOpenPicker(null);
      }
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [openPicker]);

  const handleTranslate = async () => {
    // if already showing translation, toggle it off
    if (translated) {
      setTranslated(null);
      return;
    }

    if (!msg.text) return;

    setIsTranslating(true);
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(msg.text)}&langpair=${sourceLang}|${targetLang}`
      );
      const data = await res.json();
      const result = data?.responseData?.translatedText;

      if (result && Number(data.responseStatus) === 200) {
        setTranslated(result);
      } else {
        setTranslated("Translation failed. Try again.");
      }
    } catch {
      setTranslated("Could not connect to translation service.");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleLangChange = (type, code) => {
    if (type === "source") setSourceLang(code);
    else setTargetLang(code);
    setOpenPicker(null);
    // clear existing translation so it can be re-run in the new language pair
    if (translated) setTranslated(null);
  };

  const sourceLabel = labelFor(sourceLang);
  const targetLabel = labelFor(targetLang);

  // only show translate button for text messages
  const canTranslate = !!msg.text;

  return (
    <>
      <div className={`chat-bubble group relative break-words ${isMine ? "bg-cyan-600 text-white" : "bg-slate-800 text-slate-200"}`}>
      {/* image — click to open the full-screen viewer */}
      {msg.image && (
        <button
          type="button"
          onClick={() => setIsImageOpen(true)}
          aria-label="Open shared image in full-screen viewer"
          aria-haspopup="dialog"
          title="Click to view full size"
          className="group/img relative block max-w-full cursor-zoom-in overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
        >
          <img
            src={msg.image}
            alt="Shared image"
            className="h-40 max-w-full rounded-lg object-cover transition-transform duration-200 group-hover/img:scale-[1.03] sm:h-48"
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover/img:bg-black/30 group-hover/img:opacity-100">
            <span className="flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
              <Maximize2Icon className="size-3.5" />
              View
            </span>
          </span>
        </button>
      )}

      {/* original text */}
      {msg.text && <p className={msg.image ? "mt-2" : ""}>{msg.text}</p>}

      {/* translated text — shown below original */}
      {translated && (
        <div className={`mt-2 pt-2 border-t ${isMine ? "border-white/20" : "border-slate-600"}`}>
          <p className={`text-xs mb-1 flex items-center gap-1 ${isMine ? "text-white/60" : "text-slate-400"}`}>
            <Languages className="size-3" />
            Translated from {sourceLabel} to {targetLabel}
          </p>
          <p className="text-sm">{translated}</p>
        </div>
      )}

      {/* timestamp */}
      <p className={`text-xs mt-1 opacity-75 ${canTranslate ? "pr-36" : ""}`}>
        {new Date(msg.createdAt).toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </p>

      {/* translate controls — always visible on touch screens, hover/focus on desktop */}
      {canTranslate && (
        <div
          ref={controlsRef}
          className="absolute bottom-1 right-1 flex items-center gap-0.5 opacity-100 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100"
        >
          {/* source language picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenPicker(openPicker === "source" ? null : "source")}
              aria-label={`Source language: ${sourceLabel}`}
              aria-expanded={openPicker === "source"}
              className={`flex items-center gap-0.5 text-xs px-1 py-0.5 rounded transition-colors
                ${isMine
                  ? "text-white/60 hover:text-white hover:bg-white/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-700"
                }`}
              title="Select source language"
            >
              {sourceLabel}
              <ChevronDownIcon className="size-3" />
            </button>

            {openPicker === "source" && (
              <div className={`absolute bottom-7 left-0 z-50 w-36 max-h-48 overflow-y-auto rounded-xl shadow-xl border
                ${isMine ? "bg-slate-800 border-slate-600" : "bg-slate-700 border-slate-600"}`}>
                {LANGUAGES.map((lang) => (
                  <button
                    type="button"
                    key={lang.code}
                    onClick={() => handleLangChange("source", lang.code)}
                    className={`w-full text-left text-xs px-3 py-2 transition-colors
                      ${lang.code === sourceLang
                        ? "bg-cyan-500/20 text-cyan-400"
                        : "text-slate-200 hover:bg-slate-600"
                      }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className={`text-xs ${isMine ? "text-white/40" : "text-slate-500"}`}>→</span>

          {/* target language picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenPicker(openPicker === "target" ? null : "target")}
              aria-label={`Target language: ${targetLabel}`}
              aria-expanded={openPicker === "target"}
              className={`flex items-center gap-0.5 text-xs px-1 py-0.5 rounded transition-colors
                ${isMine
                  ? "text-white/60 hover:text-white hover:bg-white/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-700"
                }`}
              title="Select target language"
            >
              {targetLabel}
              <ChevronDownIcon className="size-3" />
            </button>

            {openPicker === "target" && (
              <div className={`absolute bottom-7 right-0 z-50 w-36 max-h-48 overflow-y-auto rounded-xl shadow-xl border
                ${isMine ? "bg-slate-800 border-slate-600" : "bg-slate-700 border-slate-600"}`}>
                {LANGUAGES.map((lang) => (
                  <button
                    type="button"
                    key={lang.code}
                    onClick={() => handleLangChange("target", lang.code)}
                    className={`w-full text-left text-xs px-3 py-2 transition-colors
                      ${lang.code === targetLang
                        ? "bg-cyan-500/20 text-cyan-400"
                        : "text-slate-200 hover:bg-slate-600"
                      }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* translate / untranslate button */}
          <button
            type="button"
            onClick={handleTranslate}
            disabled={isTranslating}
            aria-label={translated ? "Hide translation" : `Translate to ${targetLabel}`}
            title={translated ? "Hide translation" : `Translate to ${targetLabel}`}
            className={`p-1 rounded transition-colors disabled:opacity-50
              ${translated
                ? isMine
                  ? "text-white/80 hover:bg-white/10"
                  : "text-cyan-400 hover:bg-slate-700"
                : isMine
                  ? "text-white/60 hover:text-white hover:bg-white/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-700"
              }`}
          >
            {isTranslating ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : translated ? (
              <XIcon className="size-3.5" />
            ) : (
              <Languages className="size-3.5" />
            )}
          </button>
        </div>
      )}
      </div>

      {isImageOpen && msg.image && (
        <ImageLightbox
          src={msg.image}
          alt="Shared image"
          fileId={msg._id}
          onClose={closeImage}
        />
      )}
    </>
  );
}

export default MessageBubble;
