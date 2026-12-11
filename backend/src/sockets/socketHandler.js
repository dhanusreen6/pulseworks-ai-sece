import logger from "../config/logger.js";

const socketHandler = (io) => {
    io.on("connection", (socket) => {
        logger.debug("Socket connected", { socketId: socket.id });
        socket.on("send_message",(data)=>{
            logger.debug("Socket message received", { socketId: socket.id });
            socket.emit("receive_message",{
                response:"Message received successfully",data
            })
        })
        socket.on("disconnect", () => {
            logger.debug("Socket disconnected", { socketId: socket.id });
        });
    });
};

export default socketHandler;