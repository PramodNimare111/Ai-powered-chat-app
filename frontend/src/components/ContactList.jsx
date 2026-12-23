import React, { useEffect } from "react";
import useChatStore from "../store/useChatStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import useAuthStore from "../store/useAuthStore";
import { isUserOnline } from "../lib/presence";

function ContactList() {
  const { getAllContacts, allContacts, setSelectedUser, isUsersLoading } = useChatStore();
  const { onlineUsers } = useAuthStore();

  useEffect(() => {
    getAllContacts();
  }, [getAllContacts]);

  if (isUsersLoading) return <UsersLoadingSkeleton />;

  return (
    <>
      {allContacts.map((contact) => {
        const isOnline = isUserOnline(onlineUsers, contact._id);

        return (
          <div
            key={contact._id}
            className="flex items-center gap-3 rounded-lg bg-cyan-500/10 p-3 cursor-pointer transition-colors hover:bg-cyan-500/20 sm:p-4"
            onClick={() => setSelectedUser(contact)}
          >
            <div className="relative shrink-0">
              <div className="size-11 overflow-hidden rounded-full ring-2 ring-cyan-500/20 sm:size-12">
                <img
                  src={contact.profilePic || "/avatar.png"}
                  alt={contact.fullName}
                  className="size-full object-cover"
                />
              </div>
              {isOnline && (
                <span
                  aria-label="Online"
                  title="Online"
                  className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-slate-800 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="truncate font-medium text-slate-200">{contact.fullName}</h4>
              {isOnline && (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-400">
                  <span className="inline-block size-1.5 rounded-full bg-emerald-400" />
                  Online
                </p>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
export default ContactList;
