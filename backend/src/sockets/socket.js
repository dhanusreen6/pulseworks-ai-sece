import http from"http";
import{server}from"sockett.io";

const server=http.createServer();

const io = new Server(server);

io.on("connection",(socket)=> {
    console.log("A user connected");
})