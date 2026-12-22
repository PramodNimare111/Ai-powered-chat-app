import { ArrowLeftIcon, XIcon } from "lucide-react";
import useChatStore from "../store/useChatStore";
import { useEffect } from "react";
import useAuthStore from "../store/useAuthStore";

function ChatHeader() {
  const { selectedUser, setSelectedUser } = useChatStore();
  const { onlineUsers } = useAuthStore();
  const isOnline = onlineUsers.includes(selectedUser._id);

  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === "Escape") setSelectedUser(null);
    };

    window.addEventListener("keydown", handleEscKey);

    // cleanup function
    return () => window.removeEventListener("keydown", handleEscKey);
  }, [setSelectedUser]);

  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-700/50 bg-slate-800/50 px-3 py-3 sm:px-6">
      <div className="flex min-w-0 items-center space-x-3">
        <div className={`avatar shrink-0 ${isOnline ? "online" : "offline"}`}>
          <div className="w-10 rounded-full sm:w-12">
            <img src={selectedUser.profilePic || "/avatar.png"} alt={selectedUser.fullName} />
          </div>
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium text-slate-200 sm:text-base">
            {selectedUser.fullName}
          </h3>
          <p className="text-xs text-slate-400 sm:text-sm">{isOnline ? "Online" : "Offline"}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSelectedUser(null)}
        aria-label="Close conversation"
        title="Close conversation"
        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-700/50 hover:text-slate-200"
      >
        <ArrowLeftIcon className="size-5 md:hidden" />
        <XIcon className="hidden size-5 md:block" />
      </button>
    </div>
  );
}
export default ChatHeader;