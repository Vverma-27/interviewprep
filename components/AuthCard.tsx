// components/AuthCard.tsx
"use client";

import React from "react";

type Props = {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export default function AuthCard({ title, subtitle, children, footer }: Props) {
  return (
    <div className="relative w-full">
      <div className="bg-white rounded-2xl shadow-xl border p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            {subtitle && (
              <div className="text-sm font-medium text-neutral-500">
                {subtitle}
              </div>
            )}
            {title && <div className="text-2xl font-extrabold">{title}</div>}
          </div>
        </div>

        {/* Content area (form / children) */}
        <div>{children}</div>

        {/* Footer area inside the same card */}
        {footer && (
          <div className="mt-6 text-center text-sm text-neutral-500">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
