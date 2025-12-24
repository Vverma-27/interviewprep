// components/EditableEducationList.tsx
"use client";

import React from "react";

type Education = {
  id: string;
  degree: string;
  institution: string;
  percentage?: string;
  year?: number;
  notes?: string;
};

export default function EditableEducationList({
  value,
  onChange,
}: {
  value: Education[];
  onChange: (rows: Education[]) => void;
}) {
  function addRow() {
    onChange([
      ...value,
      {
        id: Date.now().toString(),
        degree: "",
        institution: "",
        percentage: "",
        year: new Date().getFullYear(),
        notes: "",
      },
    ]);
  }

  function update(i: number, patch: Partial<Education>) {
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
          Education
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
        {value.map((ed, i) => (
          <div
            key={ed.id}
            className="p-4 border rounded-xl bg-card dark:bg-transparent!"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* DEGREE */}
              <div className="flex flex-col gap-2">
                <div>
                  <label className="text-xs text-neutral-600 dark:text-neutral-500!">
                    Degree
                  </label>
                  <input
                    className="input-base w-full dark:bg-neutral-800!"
                    placeholder="e.g. Bachelors of Arts in Economics"
                    value={ed.degree ?? ""}
                    onChange={(e) => update(i, { degree: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs text-neutral-600 dark:text-neutral-500!">
                    Institution
                  </label>
                  <input
                    className="input-base w-full dark:bg-neutral-800!"
                    placeholder="e.g. Hansraj College"
                    value={ed.institution ?? ""}
                    onChange={(e) => update(i, { institution: e.target.value })}
                  />
                </div>
              </div>

              {/* PERCENTAGE */}
              <div>
                <label className="text-xs text-neutral-600 dark:text-neutral-500!">
                  Percentage / GPA
                </label>
                <input
                  className="input-base w-full dark:bg-neutral-800!"
                  placeholder="e.g. 88% or 8.6/10"
                  value={ed.percentage ?? ""}
                  onChange={(e) => update(i, { percentage: e.target.value })}
                />
              </div>

              {/* YEAR */}
              <div>
                <label className="text-xs text-neutral-600 dark:text-neutral-500!">
                  Graduation Year
                </label>
                <input
                  className="input-base w-full dark:bg-neutral-800!"
                  placeholder="Year"
                  value={ed.year ?? ""}
                  onChange={(e) =>
                    update(i, {
                      year: Number(e.target.value || 0) || undefined,
                    })
                  }
                />
              </div>
            </div>

            {/* NOTES */}
            <div className="mt-3">
              <label className="text-xs text-neutral-600 dark:text-neutral-500!">
                Notes (optional)
              </label>
              <textarea
                className="input-base mt-2 w-full resize-none dark:bg-neutral-800!"
                placeholder="Any academic honours, thesis title, brief notes..."
                value={ed.notes ?? ""}
                onChange={(e) => update(i, { notes: e.target.value })}
              />
            </div>

            <div className="mt-3 flex justify-end">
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
