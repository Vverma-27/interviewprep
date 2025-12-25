"use client";

import React from "react";

export default function ResumeParsingOverlay({
  fileName,
}: {
  fileName?: string;
}) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/70 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4 p-6 rounded-xl bg-card shadow-lg border">
        {/* animated dots */}
        <div className="flex gap-2">
          <span className="w-2 h-2 rounded-full bg-primary-500 animate-bounce [animation-delay:-0.3s]" />
          <span className="w-2 h-2 rounded-full bg-primary-500 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-2 h-2 rounded-full bg-primary-500 animate-bounce" />
        </div>

        <div className="text-sm font-medium dark:text-neutral-300!">
          Parsing your resume
        </div>

        {fileName && (
          <div className="text-xs text-muted dark:text-neutral-500! max-w-[220px] truncate">
            {fileName}
          </div>
        )}

        <div className="text-xs text-muted dark:text-neutral-500! text-center max-w-xs">
          Extracting education, work experience, skills and achievements…
        </div>
      </div>
    </div>
  );
}
