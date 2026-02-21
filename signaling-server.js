// ---------------------------------------------
// 100% WORKING SIGNALING SERVER FOR RAILWAY
// ---------------------------------------------

const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 8080;

// Create a basic HTTP server (Railway REQUIRES this)
const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end("PTT Signaling Server Running");
});

// Attach WebSocket server to the HTTP server
const wss = new WebSocket.Server({ server });

console.log("🚀 Signaling Server starting...");

let rooms = {};

wss.on("connection", (ws) => {
  console.log("Client connected");

  ws.on("message", (message) => {
    console.log("MSG:", message.toString());

    try {
      const data = JSON.parse(message);

      // JOIN room
      if (data.type === "join") {
        const room = data.room;
        const deviceId = data.from;

        if (!rooms[room]) rooms[room] = {};
        rooms[room][deviceId] = ws;

        ws.room = room;
        ws.deviceId = deviceId;

        ws.send(JSON.stringify({
          type: "joined",
          room,
          from: "server"
        }));

        return;
      }

      // Relay messages (offer, answer, ice)
      const room = data.room;
      const from = data.from;
      const to = data.to;

      if (!rooms[room]) return;

      if (to && rooms[room][to]) {
        rooms[room][to].send(message.toString());
        return;
      }

      Object.keys(rooms[room]).forEach((deviceId) => {
        if (deviceId !== from) {
          rooms[room][deviceId].send(message.toString());
        }
      });

    } catch (err) {
      console.log("JSON ERROR:", err);
      ws.send(JSON.stringify({
        type: "error",
        message: "Invalid JSON"
      }));
    }
  });

  ws.on("close", () => {
    if (ws.room && rooms[ws.room]) {
      delete rooms[ws.room][ws.deviceId];
    }
    console.log("Client disconnected");
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
