import { io } from "socket.io-client";

const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:3001";
const socket = io(socketUrl, {
  autoConnect: false,
  withCredentials: true,
});

export function connectSocket() {
  const token = localStorage.getItem("token");

  if (!token) {
    disconnectSocket();
    return;
  }

  socket.auth = (callback) => {
    const latestToken = localStorage.getItem("token");
    callback(latestToken ? { token: latestToken } : {});
  };
  if (!socket.connected) {
    socket.connect();
  }
}

export function disconnectSocket() {
  socket.disconnect();
  socket.auth = {};
}

export default socket;
