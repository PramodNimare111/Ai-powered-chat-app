import React, { useEffect } from "react";
import useChatStore from "../store/useChatStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import useAuthStore from "../store/useAuthStore";

function ContactList() {
  const { getAllContacts, allContacts, setSelectedUser, isUsersLoading } = useChatStore();
  const { onlineUsers } = useAuthStore();

  useEffect(() => {
    getAllContacts();
  }, [getAllContacts]);

  if (isUsersLoading) return <UsersLoadingSkeleton />;

  return (
    <>
      {allContacts.map((contact) => (
        <div
          key={contact._id}
          className="flex items-center gap-3 rounded-lg bg-cyan-500/10 p-3 cursor-pointer transition-colors hover:bg-cyan-500/20 sm:p-4"
          onClick={() => setSelectedUser(contact)}
        >
          <div className={`avatar shrink-0 ${onlineUsers.includes(contact._id) ? "online" : "offline"}`}>
            <div className="size-11 rounded-full sm:size-12">
              <img src={contact.profilePic || "/avatar.png"} alt={contact.fullName} />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="truncate font-medium text-slate-200">{contact.fullName}</h4>
          </div>
        </div>
      ))}
    </>
  );
}
export default ContactList;