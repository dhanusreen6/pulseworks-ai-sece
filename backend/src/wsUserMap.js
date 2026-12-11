// Stores each user's active Socket.IO connection IDs.
const wsUserMap = new Map();

export function addUserSocket(userId, socketId) {
  const socketIds = wsUserMap.get(userId) ?? new Set();
  socketIds.add(socketId);
  wsUserMap.set(userId, socketIds);
}

export function removeUserSocket(userId, socketId) {
  const socketIds = wsUserMap.get(userId);

  if (!socketIds) {
    return;
  }

  socketIds.delete(socketId);

  if (socketIds.size === 0) {
    wsUserMap.delete(userId);
  }
}

export function getUserSockets(userId) {
  return wsUserMap.get(userId) ?? new Set();
}

export default wsUserMap;
