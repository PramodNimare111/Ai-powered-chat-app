import { useState, useRef } from "react";
import { LogOutIcon, VolumeOffIcon, Volume2Icon } from "lucide-react";
import useAuthStore from "../store/useAuthStore";
import useChatStore from "../store/useChatStore";
import AutoReplySettings from "./AutoReplySettings";

const mouseClickSound = new Audio("/sounds/mouse-click.mp3");

function ProfileHeader() {
  const { logout, authUser, updateProfile } = useAuthStore();
  const { isSoundEnabled, toggleSound, reset: resetChat } = useChatStore();
  const [selectedImg, setSelectedImg] = useState(null);

  const fileInputRef = useRef(null);

  const handleLogout = async () => {
    const ok = await logout();
    if (ok) resetChat();
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onloadend = async () => {
      const base64Image = reader.result;
      setSelectedImg(base64Image);
      await updateProfile({ profilePic: base64Image });
    };
  };

  return (
    <div className="space-y-3 border-b border-slate-700/50 p-3 sm:p-4">
      {/* TOP ROW: avatar + name/status + logout */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          {/* AVATAR */}
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="Change profile picture"
              className="size-12 rounded-full overflow-hidden relative group ring-2 ring-cyan-500/20"
              onClick={() => fileInputRef.current.click()}
            >
              <img
                src={selectedImg || authUser.profilePic || "/avatar.png"}
                alt="User image"
                className="size-full object-cover"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <span className="text-white text-[10px] font-medium">Change</span>
              </div>
            </button>
            <span
              aria-label="Online"
              title="Online"
              className="pointer-events-none absolute bottom-0 right-0 size-3 rounded-full border-2 border-slate-800 bg-emerald-400"
            />

            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>

          {/* USERNAME & ONLINE TEXT */}
          <div className="min-w-0">
            <h3 className="text-slate-100 font-semibold text-sm truncate" title={authUser.fullName}>
              {authUser.fullName}
            </h3>
            <p className="flex items-center gap-1.5 text-slate-400 text-xs mt-0.5">
              <span className="inline-block size-1.5 rounded-full bg-emerald-400" />
              Online
            </p>
          </div>
        </div>

        {/* LOGOUT BTN */}
        <button
          type="button"
          aria-label="Logout"
          title="Logout"
          className="shrink-0 rounded-lg p-2 text-slate-400 hover:text-rose-300 hover:bg-slate-700/50 transition-colors"
          onClick={handleLogout}
        >
          <LogOutIcon className="size-4" />
        </button>
      </div>

      {/* BOTTOM ROW: auto-reply + sound settings */}
      <div className="flex items-center gap-2">
        <AutoReplySettings />

        <button
          type="button"
          aria-label={isSoundEnabled ? "Disable sound effects" : "Enable sound effects"}
          title={isSoundEnabled ? "Disable sound effects" : "Enable sound effects"}
          className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-3 ${
            isSoundEnabled
              ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
              : "border-slate-700/60 bg-slate-800/60 text-slate-400 hover:bg-slate-700/50 hover:text-slate-200"
          }`}
          onClick={() => {
            mouseClickSound.currentTime = 0;
            mouseClickSound.play().catch((error) => console.log("Audio play failed:", error));
            toggleSound();
          }}
        >
          {isSoundEnabled ? (
            <Volume2Icon className="size-4" />
          ) : (
            <VolumeOffIcon className="size-4" />
          )}
          <span>{isSoundEnabled ? "Sound On" : "Sound Off"}</span>
        </button>
      </div>
    </div>
  );
}

export default ProfileHeader;
