// Compare ids as strings so socket payloads and Mongo-backed objects always match.
export const isUserOnline = (onlineUsers, userId) => {
  if (!userId || !Array.isArray(onlineUsers)) return false;
  return onlineUsers.some((id) => String(id) === String(userId));
};
