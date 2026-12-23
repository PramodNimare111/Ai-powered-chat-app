import { useEffect, useRef, useState, useCallback } from "react";
import useAuthStore from "../store/useAuthStore";
import useChatStore from "../store/useChatStore";
import ChatHeader from "./ChatHeader";
import NoChatHistoryPlaceholder from "./NoChatHistoryPlaceholder";
import MessageInput from "./MessageInput";
import MessagesLoadingSkeleton from "./MessagesLoadingSkeleton";
import ReplySuggestions from "./ReplySuggestions";
import MessageBubble from "./MessageBubble";

function ChatContainer() {
  const {
    selectedUser,
    getMessagesByUserId,
    messages,
    isMessagesLoading,
    hasMoreMessages,
    isLoadingOlder,
    loadOlderMessages,
    subscribeToMessages,
    unsubscribeFromMessages,
  } = useChatStore();
  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);
  const prevLastMessageIdRef = useRef(null);
  const inputRef = useRef(null);
  const [draftText, setDraftText] = useState("");

  useEffect(() => {
    getMessagesByUserId(selectedUser._id);
    subscribeToMessages();

    return () => unsubscribeFromMessages();
  }, [selectedUser, getMessagesByUserId, subscribeToMessages, unsubscribeFromMessages]);

  useEffect(() => {
    const lastMessageId = messages[messages.length - 1]?._id;
    if (!lastMessageId || lastMessageId === prevLastMessageIdRef.current) return;

    const isFirstLoad = !prevLastMessageIdRef.current;
    prevLastMessageIdRef.current = lastMessageId;
    // prepending older history keeps the same last id, so it won't force a scroll
    messageEndRef.current?.scrollIntoView({ behavior: isFirstLoad ? "auto" : "smooth" });
  }, [messages]);

  // prefill the composer from AI suggestions / quick replies and focus it
  const handlePrefill = useCallback((text) => {
    setDraftText(text);
    // focus after React flushes the new value
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  return (
    <div className="flex flex-col flex-1 min-h-0 relative">
      <ChatHeader />

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-4 sm:px-6 sm:py-8">
        {messages.length > 0 && !isMessagesLoading ? (
          <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
            {hasMoreMessages && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={loadOlderMessages}
                  disabled={isLoadingOlder}
                  className="px-4 py-1.5 text-xs font-medium text-cyan-400 bg-cyan-500/10 rounded-full hover:bg-cyan-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoadingOlder ? "Loading older messages..." : "Load older messages"}
                </button>
              </div>
            )}
            {messages.map((msg) => {
              const isMine = msg.senderId?.toString() === authUser._id?.toString();
              return (
                <div key={msg._id} className={`chat ${isMine ? "chat-end" : "chat-start"}`}>
                  <MessageBubble msg={msg} isMine={isMine} />
                </div>
              );
            })}
            <div ref={messageEndRef} />
          </div>
        ) : isMessagesLoading ? (
          <MessagesLoadingSkeleton />
        ) : (
          <NoChatHistoryPlaceholder name={selectedUser.fullName} onQuickReply={handlePrefill} />
        )}
      </div>

      <ReplySuggestions onSelectSuggestion={handlePrefill} />
      <MessageInput
        text={draftText}
        onTextChange={setDraftText}
        inputRef={inputRef}
      />
    </div>
  );
}

export default ChatContainer;
