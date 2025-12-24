// components/Extracurriculars.tsx
"use client";

import React from "react";

export default function Extracurriculars({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <>
      <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300!">
        Extracurriculars
      </label>

      <div className="mt-2 dark:bg-transparent!">
        <textarea
          className="input-base w-full h-28 resize-none dark:bg-neutral-800!"
          placeholder="Clubs, sports, volunteer work, internships treated as extracurriculars, leadership positions..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </>
  );
}
