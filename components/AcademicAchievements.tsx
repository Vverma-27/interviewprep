// components/AcademicAchievements.tsx
"use client";

import React from "react";

export default function AcademicAchievements({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <>
      <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300!">
        Academic achievements
      </label>

      <div className="mt-2 dark:bg-transparent!">
        <textarea
          className="input-base w-full h-28 resize-none dark:bg-neutral-800!"
          placeholder="Olympiads, top ranks, papers, scholarships, notable academic awards..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </>
  );
}
