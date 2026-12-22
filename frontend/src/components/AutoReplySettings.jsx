import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { BotIcon, XIcon, SaveIcon } from "lucide-react";
import toast from "react-hot-toast";
import useAuthStore from "../store/useAuthStore";

const PANEL_WIDTH = 256; // w-64
const VIEWPORT_MARGIN = 12;

function AutoReplySettings() {
  const { authUser, updateAutoReply } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [draftMessage, setDraftMessage] = useState(
    authUser?.autoReply?.message || "Hey! I'm currently unavailable. I'll get back to you soon."
  );
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);

  const isEnabled = authUser?.autoReply?.isEnabled || false;

  // calculate panel position from button's position on screen
  // this way the panel renders at body level and is never clipped
  const openPanel = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      // clamp so the panel never overflows the right/left edges of the viewport
      const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - PANEL_WIDTH - VIEWPORT_MARGIN);
      // keep the panel inside the viewport vertically on short screens
      const estimatedHeight = 360;
      const top = Math.max(
        VIEWPORT_MARGIN,
        Math.min(rect.bottom + 8, window.innerHeight - estimatedHeight - VIEWPORT_MARGIN)
      );
      setPanelPos({
        top,
        left: Math.min(Math.max(rect.left, VIEWPORT_MARGIN), maxLeft),
      });
    }
    setIsOpen(true);
  };

  // close on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e) => {
      if (!e.target.closest("[data-autoreply-panel]") && !e.target.closest("[data-autoreply-btn]")) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const trimmed = draftMessage.trim();
    if (!trimmed) {
      toast.error("Enter an auto-reply message first");
      return;
    }
    updateAutoReply({ isEnabled: !isEnabled, message: trimmed });
  };

  const handleSaveMessage = () => {
    if (!draftMessage.trim()) return;
    updateAutoReply({ isEnabled, message: draftMessage.trim() });
    setIsOpen(false);
  };

  return (
    <div className="relative min-w-0 flex-1">
      {/* trigger button */}
      <button
        ref={btnRef}
        type="button"
        data-autoreply-btn
        aria-label="Auto-reply settings"
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-3 ${
          isEnabled
            ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
            : "border-slate-700/60 bg-slate-800/60 text-slate-400 hover:bg-slate-700/50 hover:text-slate-200"
        }`}
        onClick={() => (isOpen ? setIsOpen(false) : openPanel())}
        title="Auto-reply settings"
      >
        <BotIcon className="size-4" />
        <span>Auto-Reply</span>
        <span
          className={`size-1.5 rounded-full ${isEnabled ? "bg-emerald-400" : "bg-slate-500"}`}
        />
      </button>

      {/* panel rendered at body level via portal — escapes all overflow:hidden parents */}
      {isOpen &&
        createPortal(
          <div
            data-autoreply-panel
            style={{ top: panelPos.top, left: panelPos.left }}
            className="fixed z-[999] max-h-[calc(100dvh-1.5rem)] w-64 overflow-y-auto rounded-xl border border-slate-700/50 bg-slate-800 p-4 shadow-2xl"
          >
            {/* header row */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <BotIcon className="size-4 text-cyan-400" />
                <span className="text-slate-200 text-sm font-medium">Auto-Reply</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close auto-reply settings"
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <XIcon className="size-4" />
              </button>
            </div>

            {/* toggle row */}
            <div className="flex items-center justify-between mb-4 p-3 bg-slate-700/40 rounded-lg">
              <div>
                <p className="text-slate-200 text-sm">{isEnabled ? "Enabled" : "Disabled"}</p>
                <p className="text-slate-500 text-xs">
                  {isEnabled ? "Auto-replies when offline" : "Won't auto-reply"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isEnabled}
                aria-label="Toggle auto-reply"
                onClick={handleToggle}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  isEnabled ? "bg-cyan-500" : "bg-slate-600"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    isEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* message editor */}
            <label htmlFor="auto-reply-message" className="block text-slate-400 text-xs mb-2">
              Auto-reply message:
            </label>
            <textarea
              id="auto-reply-message"
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              maxLength={300}
              rows={3}
              className="w-full resize-none rounded-lg border border-slate-600/50 bg-slate-700/50 p-3 text-base text-slate-200 placeholder-slate-500 focus:border-cyan-500/50 focus:outline-none sm:text-sm"
              placeholder="Type your away message..."
            />
            <div className="flex items-center justify-between mt-1">
              <span className="text-slate-500 text-xs">{draftMessage.length}/300</span>
              <button
                type="button"
                onClick={handleSaveMessage}
                disabled={!draftMessage.trim()}
                className="flex items-center gap-1.5 bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-colors px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <SaveIcon className="size-3" />
                Save
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default AutoReplySettings;
