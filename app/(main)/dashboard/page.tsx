"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type Interview = {
  id: string;
  mode: "focused" | "practice";
  created_at: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModePicker, setShowModePicker] = useState(false);
  const [creating, setCreating] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/interviews");
        if (!res.ok) throw new Error("Failed to fetch interviews");
        const data = await res.json();
        setInterviews(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  async function createInterviewWithMode(mode: "focused" | "practice") {
    setCreating(true);
    setShowModePicker(false);

    try {
      const res = await fetch("/api/interview/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });

      if (!res.ok) throw new Error("Failed to create interview");

      const interview = await res.json();
      router.push(`/interview/${interview.interview_id}`);
    } catch (err) {
      console.error(err);
      setCreating(false);
    }
  }

  function handleInterviewClick(id: string) {
    setDrawerOpen(false);
    router.push(`/interview/${id}`);
  }

  const SidebarContent = () => (
    <>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 mb-4">
        Your Interviews
      </h2>

      {loading && <div className="text-sm text-neutral-500">Loading…</div>}

      {!loading && interviews.length === 0 && (
        <div className="text-sm text-neutral-500 leading-relaxed">
          You haven't started any interviews yet.
          <br />
          Start one to see it appear here.
        </div>
      )}

      {interviews.length > 0 && (
        <div className="space-y-2">
          {interviews.map((i) => (
            <button
              key={i.id}
              onClick={() => handleInterviewClick(i.id)}
              className="w-full text-left p-3 rounded-lg hover:bg-neutral-100 hover:dark:text-neutral-500 transition"
            >
              <div className="text-sm font-medium">
                {i.mode === "focused"
                  ? "Focused Interview"
                  : "Practice Interview"}
              </div>
              <div className="text-xs text-neutral-500">
                {new Date(i.created_at).toLocaleDateString()}
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-[calc(100vh-64px)]">
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden sm:block w-72 overflow-auto border-r border-neutral-200 dark:border-neutral-700 bg-card p-4">
          <SidebarContent />
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 p-10 flex flex-col items-center justify-center relative">
          {/* MOBILE MENU BUTTON */}
          <div className="sm:hidden absolute top-4 left-4">
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
              <SheetTrigger asChild>
                <button className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition">
                  <Menu className="w-6 h-6" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-4">
                <SheetHeader>
                  <SheetTitle className="text-left text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Your Interviews
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  <SidebarContent />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <div className="max-w-xl w-full text-center">
            <div className="mb-6 text-sm uppercase tracking-wide text-neutral-500">
              Dashboard
            </div>

            <h1 className="text-3xl font-bold mb-3">
              Start Your Next MBA Interview
            </h1>

            <p className="text-neutral-600 mb-8 leading-relaxed">
              Simulate real interview panels with dynamic follow-ups, structured
              feedback, and realistic pressure — tailored to your profile.
            </p>

            <div className="relative flex flex-col items-center gap-4">
              <button
                onClick={() => setShowModePicker((v: boolean) => !v)}
                disabled={creating}
                className="btn-cta text-lg px-8 py-3"
              >
                {creating ? "Starting…" : "Start New Interview"}
              </button>

              {showModePicker && (
                <div className="absolute top-1/2 sm:top-2/3 mt-3 w-[calc(100vw-2rem)] max-w-80 bg-card border rounded-xl shadow-lg p-2 sm:p-3 z-20">
                  <button
                    onClick={() => createInterviewWithMode("focused")}
                    className="w-full text-left p-2 sm:p-3 rounded-lg hover:bg-neutral-100 dark:hover:text-neutral-500 transition"
                  >
                    <div className="text-sm sm:font-medium">Focused mode</div>
                    <div className="text-[11px] sm:text-xs text-neutral-500 mt-0.5 sm:mt-1">
                      One question at a time, realistic interview flow, deeper
                      probing.
                    </div>
                  </button>

                  <button
                    onClick={() => createInterviewWithMode("practice")}
                    className="w-full text-left p-2 sm:p-3 rounded-lg hover:bg-neutral-100 dark:hover:text-neutral-500 transition mt-1"
                  >
                    <div className="text-sm sm:font-medium">Practice mode</div>
                    <div className="text-[11px] sm:text-xs text-neutral-500 mt-0.5 sm:mt-1">
                      Multiple follow-ups, branching paths, explore different
                      answers.
                    </div>
                  </button>
                </div>
              )}

              <div className="text-sm text-neutral-500">
                Takes ~15–20 minutes • No prep required
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
