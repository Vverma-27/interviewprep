"use client";

import React, { useEffect, useRef, useState } from "react";
import { Handle, Position } from "reactflow";
import {
  Mic,
  MicOff,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Loader2,
  Info,
  Copy,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { toast } from "sonner";

export default function InterviewFlowNode({ data }: any) {
  const [answer, setAnswer] = useState(data.answer ?? "");
  const [listening, setListening] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showLongFeedback, setShowLongFeedback] = useState(false);
  const [partialText, setPartialText] = useState("");
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSoundTimeRef = useRef<number>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const bootTimeRef = useRef<number | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  useEffect(() => {
    if (!listening) return;

    const id = setInterval(() => {
      if (textAreaRef.current) {
        textAreaRef.current.scrollTop = textAreaRef.current.scrollHeight;
      }
    }, 1000);

    return () => clearInterval(id);
  }, [listening]);

  async function startMic() {
    try {
      console.log("🎙️ Starting microphone...");

      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
        },
      });
      streamRef.current = stream;

      // Create WebSocket connection
      const ws = new WebSocket(
        process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/stt-stream"
      );
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("✅ WebSocket connected");
        setListening(true);
        bootTimeRef.current = Date.now();

        // Create audio context for processing
        const audioContext = new AudioContext({ sampleRate: 16000 });
        audioContextRef.current = audioContext;

        const source = audioContext.createMediaStreamSource(stream);
        const processor = audioContext.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (!ws || ws.readyState !== WebSocket.OPEN) return;

          const inputData = e.inputBuffer.getChannelData(0);

          // --- First frame initialization ---
          if (lastSoundTimeRef.current === null) {
            lastSoundTimeRef.current = Date.now();
          }

          // --- RMS calculation ---
          let rms = 0;
          for (let i = 0; i < inputData.length; i++) {
            rms += inputData[i] * inputData[i];
          }
          rms = Math.sqrt(rms / inputData.length);

          // 🟡 --- Boot warm-up period (ignore silence logic, but still send audio) ---
          if (bootTimeRef.current && Date.now() - bootTimeRef.current < 500) {
            // do NOT return here — still send audio after this block
          } else {
            // 🟢 Normal silence detection after warm-up
            if (rms > 0.01) {
              lastSoundTimeRef.current = Date.now();
            } else {
              if (Date.now() - lastSoundTimeRef.current < 300) {
                // ignore early silence burst
              } else if (Date.now() - lastSoundTimeRef.current > 3000) {
                console.log("⏳ Auto-stopping mic due to 3s RMS silence");
                toast.info("Microphone stopped due to inactivity");
                stopMic();
                return;
              }
            }
          }

          // --- Always send PCM audio, even during boot warmup ---
          const pcmData = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            const s = Math.max(-1, Math.min(1, inputData[i]));
            pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          }
          ws.send(pcmData.buffer);
        };

        source.connect(processor);
        processor.connect(audioContext.destination);

        console.log("🎤 Audio processing started");
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          // Handle partial (interim) results
          if (msg.partial) {
            setPartialText(msg.partial);
          }

          // Handle final results
          if (msg.final) {
            setPartialText("");
            setAnswer((prev: string) => {
              const trimmed = prev.trim();
              return trimmed ? trimmed + " " + msg.final : msg.final;
            });
          }
        } catch (err) {
          console.error("Error parsing message:", err);
        }
      };

      ws.onerror = (error) => {
        console.error("❌ WebSocket error:", error);
        stopMic();
      };

      ws.onclose = () => {
        console.log("🔌 WebSocket closed");
        if (listening) stopMic();
      };
    } catch (err) {
      console.error("❌ Error starting mic:", err);
      alert(
        "Could not access microphone. Please check permissions and try again."
      );
      stopMic();
    }
  }

  function stopMic() {
    console.log("🛑 Stopping microphone...");
    setListening(false);
    setPartialText("");
    lastSoundTimeRef.current = null;
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }

    // Disconnect audio processor
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    // Close audio context
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    // Close WebSocket
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      wsRef.current.close();
      wsRef.current = null;
    }

    // Stop all media tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  function toggleMic() {
    listening ? stopMic() : startMic();
  }

  const disabled =
    data.answered || data.interview_ended || data.submitting || data.disabled;

  // Display answer + partial text
  const displayText = partialText
    ? `${answer}${answer ? " " : ""}${partialText}`
    : answer;

  return (
    <div className="relative bg-card border rounded-xl p-4 w-[360px] shadow-md">
      {/* Feedback bulb */}
      {data.answered && data.feedback && (
        <button
          onClick={() => setShowFeedback(!showFeedback)}
          className={`absolute top-3 right-3 transition ${
            showFeedback
              ? "text-neutral-600"
              : "text-yellow-400 drop-shadow-[0_0_6px_rgba(250,204,21,0.8)]"
          }`}
        >
          <Lightbulb size={18} />
        </button>
      )}

      {showFeedback && data.feedback && (
        <div className="absolute top-10 right-3 z-50 w-72 rounded-lg bg-neutral-900 text-white shadow-xl p-4 text-sm select-text cursor-text">
          <div className="font-medium mb-1">Feedback</div>
          <div className="text-neutral-300">{data.feedback.short}</div>

          <button
            className="flex items-center gap-1 text-xs text-yellow-400 mt-2"
            onClick={() => setShowLongFeedback(!showLongFeedback)}
          >
            {showLongFeedback
              ? "Hide panelist thinking"
              : "Show panelist thinking"}
            {showLongFeedback ? (
              <ChevronUp size={14} />
            ) : (
              <ChevronDown size={14} />
            )}
          </button>
          {showLongFeedback && (
            <div className="mt-2 text-neutral-400 relative">
              {data.feedback.long}

              <button
                onClick={() => {
                  navigator.clipboard.writeText(data.feedback.long);
                  toast.success("Detailed feedback copied");
                }}
                className="absolute top-0 right-0 p-1 rounded hover:bg-neutral-800/40 transition"
              >
                <Copy size={14} className="text-neutral-300" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-muted mb-1 dark:text-neutral-400">
        {data.panelist}
      </div>
      <div className="flex items-start gap-2 mb-1">
        <p className="font-medium flex-1 select-text">{data.question}</p>

        <button
          onClick={() => {
            navigator.clipboard.writeText(data.question);
            toast.success("Question copied");
          }}
          className="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700  transition"
        >
          <Copy size={16} className="text-neutral-500 hover:text-neutral-200" />
        </button>
      </div>

      {!data.interview_ended && (
        <div className="relative mt-2">
          <textarea
            className="input-base w-full h-28 resize-none dark:bg-neutral-800!"
            placeholder="Answer here…"
            value={displayText}
            ref={textAreaRef}
            disabled={disabled}
            onChange={(e) => setAnswer(e.target.value)}
          />
          {!data.answered && (
            <div className="mt-1 flex items-center gap-1 text-xs text-neutral-500 absolute bottom-0 right-1 -translate-x-1/2 -translate-y-full">
              <Tooltip>
                <TooltipTrigger>
                  <Info
                    size={15}
                    className="text-neutral-500 hover:text-neutral-700"
                  />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs text-[0.65rem] p-2">
                  <p>
                    Minor punctuation or spelling imperfections in the
                    transcription won’t affect your evaluation — only the
                    clarity and structure of your response matters.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>
      )}

      {!data.answered && !data.interview_ended && (
        <div className="flex items-center justify-between mt-2">
          <button
            onClick={toggleMic}
            disabled={disabled}
            className={`p-2 rounded-md border transition-colors ${
              listening
                ? "bg-red-500 text-white border-red-600 hover:bg-red-600"
                : "bg-muted hover:bg-muted/80"
            } ${disabled && "opacity-50 cursor-not-allowed"}`}
          >
            {listening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>

          <button
            className={`btn-cta flex items-center gap-2 ${
              disabled ? "opacity-60 cursor-not-allowed bg-neutral-400" : ""
            }`}
            disabled={!answer.trim() || disabled}
            onClick={() => data.onSubmit(answer)}
          >
            {data.submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Submitting…
              </>
            ) : (
              "Submit"
            )}
          </button>
        </div>
      )}

      <Handle type="target" position={Position.Top} />
      {!data.interview_ended && (
        <Handle type="source" position={Position.Bottom} />
      )}
    </div>
  );
}
