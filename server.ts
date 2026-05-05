import { createServer } from "http";
import { WebSocketServer } from "ws";
import { createClient, LiveTranscriptionEvents } from "@deepgram/sdk";
import { config } from "dotenv";

config({ path: "./.env.local" });

const deepgram = createClient(process.env.DEEPGRAM_API_KEY!);

/* CREATE HTTP SERVER FIRST */
const server = createServer((req, res) => {
  res.writeHead(200);
  res.end("STT server running");
});

/* ATTACH WS — no port here */
const wss = new WebSocketServer({ noServer: true, path: "/stt-stream" });

/* HANDLE UPGRADE MANUALLY */
server.on("upgrade", (req, socket, head) => {
  if (req.url === "/stt-stream") {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  } else {
    socket.destroy();
  }
});

server.listen(8080, () => {
  console.log("🎧 Deepgram proxy running on :8080");
});

wss.on("connection", (client) => {
  console.log("🎤 Client connected");

  // Create Deepgram live connection
  const dgConnection = deepgram.listen.live({
    model: "nova-2",
    language: "en-US",
    interim_results: true,
    smart_format: true,
    punctuate: true,
    // CRITICAL: These must match the browser audio format
    encoding: "linear16", // WebM/Opus gets decoded to PCM on the server
    sample_rate: 16000,
    channels: 1,
  });

  // Connection opened
  dgConnection.on(LiveTranscriptionEvents.Open, () => {
    console.log("🧠 Deepgram connection opened");

    // Listen for transcripts
    dgConnection.on(LiveTranscriptionEvents.Transcript, (data) => {
      const transcript = data.channel?.alternatives?.[0]?.transcript;

      if (transcript && transcript.trim().length > 0) {
        console.log(`📝 Transcript (final=${data.is_final}):`, transcript);

        const msg = {
          partial: data.is_final ? null : transcript,
          final: data.is_final ? transcript : null,
        };

        if (client.readyState === 1) {
          client.send(JSON.stringify(msg));
        }
      }
    });

    dgConnection.on(LiveTranscriptionEvents.Error, (err) => {
      console.error("❌ Deepgram error:", err);
    });

    dgConnection.on(LiveTranscriptionEvents.Metadata, (metadata) => {
      console.log("📊 Deepgram metadata:", metadata);
    });

    dgConnection.on(LiveTranscriptionEvents.Close, () => {
      console.log("🛑 Deepgram connection closed");
    });
  });

  // Forward audio from browser to Deepgram
  client.on("message", (data) => {
    if (dgConnection.getReadyState() === 1) {
      // Convert Buffer to ArrayBuffer for Deepgram
      if (Buffer.isBuffer(data)) {
        // Extract the underlying ArrayBuffer from the Buffer
        const arrayBuffer = data.buffer.slice(
          data.byteOffset,
          data.byteOffset + data.byteLength,
        );
        dgConnection.send(arrayBuffer);
      } else if (data instanceof ArrayBuffer) {
        dgConnection.send(data);
      } else if (Array.isArray(data)) {
        // Handle array of buffers
        data.forEach((chunk) => {
          if (Buffer.isBuffer(chunk)) {
            const arrayBuffer = chunk.buffer.slice(
              chunk.byteOffset,
              chunk.byteOffset + chunk.byteLength,
            );
            dgConnection.send(arrayBuffer);
          }
        });
      }
    }
  });

  // Handle client disconnect
  client.on("close", () => {
    console.log("❌ Browser client disconnected");
    dgConnection.requestClose();
  });

  client.on("error", (err) => {
    console.error("❌ Browser client error:", err);
    dgConnection.requestClose();
  });
});
