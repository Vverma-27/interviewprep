// components/SkillsInput.tsx
"use client";

import React, { useState } from "react";

export default function SkillsInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (skills: string[]) => void;
}) {
  const [text, setText] = useState("");

  const suggestions = [
    "Leadership",
    "Python",
    "SQL",
    "Excel",
    "Marketing",
    "Communication",
    "React",
  ];

  function addSkill(skill: string) {
    if (!skill.trim()) return;
    if (value.includes(skill)) return;
    onChange([...value, skill.trim()]);
    setText("");
  }

  function removeSkill(i: number) {
    const next = [...value];
    next.splice(i, 1);
    onChange(next);
  }

  return (
    <div className="w-full">
      <label className="text-sm font-medium text-neutral-700 dark:text-neutral-500">
        Skills
      </label>

      <div className="mt-2 flex flex-wrap gap-2">
        {value.map((skill, i) => (
          <span
            key={skill}
            className="px-3 py-1 rounded-full bg-white/10 backdrop-blur text-sm flex items-center gap-2"
          >
            {skill}
            <button onClick={() => removeSkill(i)} className="text-xs">
              ✕
            </button>
          </span>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          className="input-base flex-1 dark:bg-neutral-800!"
          placeholder="Add a skill"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkill(text);
            }
          }}
        />
        <button
          className="btn-outline dark:text-white!"
          onClick={() => addSkill(text)}
        >
          Add
        </button>
      </div>

      <div className="mt-3 flex gap-2 flex-wrap text-xs">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => addSkill(s)}
            className="px-2 py-1 rounded bg-white/5"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
