// app/(auth)/layout.tsx
import Image from "next/image";
import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-background relative">
      {/* LEFT HERO (desktop only) */}
      {/* LEFT HERO (desktop only) */}
      {/* LEFT HERO (desktop only) */}
      <aside className="hidden md:flex md:w-1/2 lg:w-2/3 items-stretch overflow-hidden">
        <div className="relative flex-1 bg-linear-to-br from-primary-600 via-primary-500 to-indigo-500 flex items-center">
          {/* content container with subtle glass */}
          <div className="relative z-20 pl-12 pr-8 py-16">
            <div className="auth-hero-container text-white/95">
              <h1 className="text-4xl text-white lg:text-5xl font-extrabold leading-tight">
                Sign in to{" "}
                <span className="block text-4xl lg:text-5xl text-white">
                  InterviewPrep
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-white/80 text-base">
                Practice MBA interviews with AI-simulated panels. Get targeted
                feedback, improve answers, and practice follow-ups that mirror
                real panels.
              </p>

              <div className="mt-8 flex gap-3">
                <span className="px-3 py-2 rounded-lg bg-white/10 text-white text-sm">
                  Mock interviews
                </span>
                <span className="px-3 py-2 rounded-lg bg-white/10 text-white text-sm">
                  Personalised flows
                </span>
              </div>
            </div>
          </div>

          {/* decorative gradient blobs / circles */}
          <div className="pointer-events-none absolute inset-0 z-10">
            {/* bright top-right blue glow */}
            <div
              className="
    absolute -top-24 right-0 
    w-[420px] h-[420px] 
    rounded-full

    /* your original glow color */
    bg-[#7dd3fc]
blob-anim-1
    /* glass effect */
    bg-white/20               /* background: rgba(255,255,255,0.2) */
    backdrop-blur-[5px]      /* blur(5px) */
    border border-white/30   /* white border with transparency */
    shadow-[0_4px_30px_rgba(0,0,0,0.1)]  /* custom shadow */
    
    opacity-60
  "
            />

            {/* mid-left purple glow */}
            <div
              className="absolute top-1/6 -left-32 w-[520px] h-[520px]
    rounded-full opacity-70
blob-anim-2
    bg-white/30             /* light frost tint */
    backdrop-blur-[12px]    /* more frosted */
    border border-white/40  /* subtle border */
    shadow-[0_6px_35px_rgba(255,255,255,0.2)]"
            />

            {/* bottom-right soft white glow */}
            <div
              className="absolute bottom-0 right-55 w-[380px] h-[380px]
    rounded-full opacity-65
    blob-anim-3
    bg-white/30             /* light frost tint */
    backdrop-blur-[12px]    /* more frosted */
    border border-white/40  /* subtle border */
    shadow-[0_6px_35px_rgba(255,255,255,0.2)]"
            />
          </div>
        </div>
      </aside>

      {/* RIGHT: form area (always visible) */}
      <main className="flex-1 md:w-1/2 lg:w-1/3 flex items-stretch p-6">
        <div className="w-full max-w-md flex flex-col">
          {/* Header — pinned at top */}
          <div className="mb-6 text-center md:text-left flex-[0.2]">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white shadow-sm">
              <div className="h-15 w-15">
                <Image
                  src="/interviewpreplogo.png"
                  alt="Logo"
                  width={150}
                  height={150}
                />
              </div>
              <div className="text-left">
                <div className="text-sm font-semibold">InterviewPrep</div>
                <div className="text-xs muted">
                  Practice MBA interviews — sharpen your edge
                </div>
              </div>
            </div>
          </div>

          {/* MAIN CONTENT AREA — centered vertically */}
          <div className="flex-1 flex items-start justify-start">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
