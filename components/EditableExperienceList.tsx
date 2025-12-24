// components/EditableExperienceList.tsx
"use client";

import React from "react";

type Experience = {
  id: string;
  title: string;
  company?: string;
  years?: string;
  description?: string; // ← updated from bullets[]
};

export default function EditableExperienceList({
  value,
  onChange,
}: {
  value: Experience[];
  onChange: (rows: Experience[]) => void;
}) {
  function addRow() {
    onChange([
      ...value,
      {
        id: Date.now().toString(),
        title: "",
        company: "",
        years: "",
        description: "",
      },
    ]);
  }

  function update(i: number, patch: Partial<Experience>) {
    const arr = [...value];
    arr[i] = { ...arr[i], ...patch };
    onChange(arr);
  }

  function remove(i: number) {
    const arr = [...value];
    arr.splice(i, 1);
    onChange(arr);
  }

  return (
    <div>
      <div className="flex justify-between items-center">
        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-500!">
          Work Experience
        </label>
        <button
          className="btn-outline text-sm dark:text-white!"
          onClick={addRow}
          type="button"
        >
          Add
        </button>
      </div>

      <div className="mt-3 space-y-4">
        {value.map((ex, i) => (
          <div
            key={ex.id}
            className="p-4 border rounded-xl bg-card dark:bg-transparent!"
          >
            {/* Job title */}
            <input
              className="input-base mb-2 dark:bg-neutral-800!"
              placeholder="Job Title"
              value={ex.title}
              onChange={(e) => update(i, { title: e.target.value })}
            />

            {/* Company + Duration */}
            <div className="flex gap-2 mb-2">
              <input
                className="input-base flex-1 dark:bg-neutral-800!"
                placeholder="Company"
                value={ex.company || ""}
                onChange={(e) => update(i, { company: e.target.value })}
              />
              <input
                className="input-base flex-1 dark:bg-neutral-800!"
                placeholder="Duration (e.g. 2 years 3 months)"
                value={ex.years || ""}
                onChange={(e) => update(i, { years: e.target.value })}
              />
            </div>

            {/* Description as paragraph */}
            <textarea
              className="input-base h-24 resize-none dark:bg-neutral-800!"
              placeholder="Description"
              value={ex.description || ""}
              onChange={(e) => update(i, { description: e.target.value })}
            />

            <div className="flex justify-end mt-2">
              <button
                className="btn-outline dark:text-white!"
                onClick={() => remove(i)}
                type="button"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
