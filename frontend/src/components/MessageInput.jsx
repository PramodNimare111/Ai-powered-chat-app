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
    <div className="p-4 border-t border-slate-700/50">
      {imagePreview && (
        <div className="max-w-3xl mx-auto mb-3 flex items-center">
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

      <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex space-x-4">
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => {
            onTextChange(e.target.value);
            isSoundEnabled && playRandomKeyStrokeSound();
          }}
          aria-label="Message text"
          className="flex-1 bg-slate-800/50 text-slate-100 caret-cyan-400 placeholder-slate-400 border border-slate-700/50 rounded-lg py-2 px-4 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent"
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
          className={`bg-slate-800/50 text-slate-400 hover:text-slate-200 rounded-lg px-4 transition-colors ${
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
          className="bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-lg px-4 py-2 font-medium hover:from-cyan-600 hover:to-cyan-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSending ? <Loader2Icon className="w-5 h-5 animate-spin" /> : <SendIcon className="w-5 h-5" />}
        </button>
      </form>
    </div>
  );
}

export default MessageInput;
