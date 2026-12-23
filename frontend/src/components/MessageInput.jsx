import { useRef, useState } from "react";
import useKeyboardSound from "../hooks/useKeyboardSound";
import useChatStore from "../store/useChatStore";
import toast from "react-hot-toast";
import { ImageIcon, SendIcon, XIcon, Loader2Icon } from "lucide-react";

function MessageInput({ text, onTextChange, inputRef }) {
  const { playRandomKeyStrokeSound } = useKeyboardSound();
  const [imagePreview, setImagePreview] = useState(null);
  const [isSending, setIsSending] = useState(false);

  const fileInputRef = useRef(null);

  const { sendMessage, isSoundEnabled } = useChatStore();

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (isSending) return;
    if (!text.trim() && !imagePreview) return;
    if (isSoundEnabled) playRandomKeyStrokeSound();

    setIsSending(true);
    const ok = await sendMessage({
      text: text.trim(),
      image: imagePreview || undefined,
    });
    setIsSending(false);

    // only clear the composer if the message actually sent
    if (!ok) return;
    onTextChange("");
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const canSend = (!!text.trim() || !!imagePreview) && !isSending;

  return (
    <div className="border-t border-slate-700/50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:p-4">
      {imagePreview && (
        <div className="mx-auto mb-3 flex max-w-3xl items-center">
          <div className="relative">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-20 h-20 object-cover rounded-lg border border-slate-700"
            />
            <button
              onClick={removeImage}
              aria-label="Remove selected image"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-slate-200 hover:bg-slate-700"
              type="button"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSendMessage} className="mx-auto flex max-w-3xl items-center gap-2 sm:gap-4">
        <input
          ref={inputRef}
          type="text"
          value={text}
          enterKeyHint="send"
          onChange={(e) => {
            onTextChange(e.target.value);
            isSoundEnabled && playRandomKeyStrokeSound();
          }}
          aria-label="Message text"
          className="chat-input min-w-0 flex-1 rounded-lg border border-slate-700/50 bg-slate-800/50 px-3 py-2 text-base text-slate-100 caret-cyan-400 placeholder-slate-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-cyan-500/50 sm:px-4"
          placeholder="Type your message..."
        />

        <input
          type="file"
          accept="image/*"
          aria-label="Choose an image to attach"
          ref={fileInputRef}
          onChange={handleImageChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach image"
          title="Attach image"
          className={`shrink-0 rounded-lg bg-slate-800/50 px-3 text-slate-400 transition-colors hover:text-slate-200 sm:px-4 ${
            imagePreview ? "text-cyan-500" : ""
          }`}
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          title="Send message"
          className="shrink-0 rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 px-3.5 py-2 font-medium text-white transition-all hover:from-cyan-600 hover:to-cyan-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
        >
          {isSending ? <Loader2Icon className="w-5 h-5 animate-spin" /> : <SendIcon className="w-5 h-5" />}
        </button>
      </form>
    </div>
  );
}

export default MessageInput;
