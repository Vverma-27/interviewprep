"use client";

import React, { useState } from "react";
import ResumeParsingOverlay from "./ResumeParsingOverlay";
import { toast } from "sonner";

export default function UploadResume({
  onParsed,
  beforeUpload,
}: {
  onParsed?: (parsed: any) => void;
  beforeUpload: () => void;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setFileName(file.name);
    setLoading(true);
    beforeUpload();
    setError(null);
    toast("Hang tight! We're parsing your resume…");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/resume/parse", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Failed to parse resume");
      }

      const parsed = await res.json();
      onParsed?.(parsed);
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? "Unexpected error");
    } finally {
      setLoading(false);
    }
  }

  function onDrop(ev: React.DragEvent<HTMLDivElement>) {
    ev.preventDefault();
    const file = ev.dataTransfer.files?.[0];
    if (!file) return;

    if (
      !file.name.toLowerCase().endsWith(".pdf") &&
      !file.name.toLowerCase().endsWith(".docx")
    ) {
      setError("Only PDF or DOCX files are supported.");
      return;
    }

    handleFile(file);
  }

  function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className="relative border-2 border-dashed border-neutral-300 rounded-xl bg-card overflow-hidden">
      {loading && <ResumeParsingOverlay fileName={fileName ?? undefined} />}

      <div
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
        className="flex flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <div className="text-sm font-medium">Upload Resume</div>
        <div className="text-xs text-muted dark:text-neutral-400!">
          PDF or DOCX — drag & drop or choose file
        </div>

        <label className="btn-outline mt-2 cursor-pointer dark:text-neutral-300!">
          Choose file
          <input
            type="file"
            accept=".pdf,.docx"
            hidden
            onChange={onFileSelect}
          />
        </label>

        {fileName && (
          <div className="mt-2 text-xs text-muted dark:text-neutral-500!">
            Selected: {fileName}
          </div>
        )}

        {error && <div className="text-xs text-danger-500">{error}</div>}
      </div>
    </div>
  );
}
