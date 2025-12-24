"use client";

import React from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, usePathname } from "next/navigation";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  const supabase = createClient();
  const router = useRouter();
  const pathname = usePathname();

  const isOnboarding = pathname.startsWith("/onboarding");

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/auth/login");
  }

  return (
    <header className="w-full flex items-center justify-between px-6 py-3 border-b bg-card sticky top-0 z-50">
      {/* Left side brand */}
      <div
        className="flex items-center gap-3 cursor-pointer"
        onClick={() => {
          if (!isOnboarding) router.push("/dashboard");
        }}
      >
        <div className="text-xl font-bold">InterviewPrep</div>
        <div className="max-sm:hidden text-sm text-muted dark:text-neutral-500">
          {isOnboarding ? "Onboarding" : "Dashboard"}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <ThemeToggle />

        {/* Avatar + Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger>
            <div className="flex items-center gap-3 cursor-pointer">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-gradient-to-br from-primary-500 to-secondary-400 text-white font-bold">
                  U
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">Account</span>
            </div>
          </DropdownMenuTrigger>

          <DropdownMenuContent className="w-40" align="end">
            {!isOnboarding && (
              <DropdownMenuItem onClick={() => router.push("/profile")}>
                Profile
              </DropdownMenuItem>
            )}

            <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
