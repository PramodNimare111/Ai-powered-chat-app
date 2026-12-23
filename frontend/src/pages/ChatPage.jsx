import { useEffect } from "react";
import useChatStore from "../store/useChatStore";

import BorderAnimatedContainer from "../components/BorderAnimatedContainer";
import ProfileHeader from "../components/ProfileHeader";
import ActiveTabSwitch from "../components/ActiveTabSwitch";
import ChatsList from "../components/ChatsList";
import ContactList from "../components/ContactList";
import ChatContainer from "../components/ChatContainer";
import NoConversationPlaceholder from "../components/NoConversationPlaceholder";

function ChatPage() {
  const { activeTab, selectedUser } = useChatStore();

  // Keep the page itself locked; only the message list and sidebar scroll.
  useEffect(() => {
    document.body.classList.add("chat-locked");
    window.scrollTo(0, 0);
    return () => document.body.classList.remove("chat-locked");
  }, []);

  return (
    <div className="relative h-full w-full max-w-6xl">
      <BorderAnimatedContainer>
        {/* LEFT SIDE — full-width on phones, fixed sidebar on md+ */}
        <div
          className={`${
            selectedUser ? "hidden md:flex" : "flex"
          } w-full min-h-0 shrink-0 flex-col bg-slate-800/50 backdrop-blur-sm md:w-80`}
        >
          <ProfileHeader />
          <ActiveTabSwitch />

          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2 min-h-0 sm:p-4">
            {activeTab === "chats" ? <ChatsList /> : <ContactList />}
          </div>
        </div>

        {/* RIGHT SIDE — hidden on phones until a conversation is opened */}
        <div
          className={`${
            selectedUser ? "flex" : "hidden md:flex"
          } flex-1 flex-col bg-slate-900/50 backdrop-blur-sm min-h-0 min-w-0`}
        >
          {selectedUser ? <ChatContainer key={selectedUser._id} /> : <NoConversationPlaceholder />}
        </div>
      </BorderAnimatedContainer>
    </div>
  );
}
export default ChatPage;