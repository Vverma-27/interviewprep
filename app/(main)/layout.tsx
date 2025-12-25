"use client";
import React from "react";
import Header from "@/components/Header";
import { ThemeProvider } from "next-themes";
import { usePathname } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hideOverflow = pathname !== "/profile" && pathname !== "/onboarding";

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem={true}>
      <div className="min-h-screen h-full bg-background flex flex-col">
        <Header />

        <main
          className={`${
            hideOverflow ? "overflow-hidden" : "overflow-auto"
          } flex-1 h-full`}
        >
          {children}
          <Toaster />
        </main>
      </div>
    </ThemeProvider>
  );
}
