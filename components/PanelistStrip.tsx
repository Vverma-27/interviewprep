"use client";

import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

type Panelist = {
  id: string;
  name: string;
  label: string;
};

export default function PanelistStrip({
  panelists,
}: {
  panelists: Panelist[];
}) {
  return (
    <div className="flex items-center gap-4">
      {panelists.map((p) => (
        <Tooltip key={p.id}>
          <TooltipTrigger asChild>
            <div className="cursor-pointer">
              <Avatar className="h-12 w-12 border shadow-sm">
                <AvatarFallback className="bg-gradient-to-br from-primary-500 to-secondary-400 text-white font-semibold">
                  {p.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </AvatarFallback>
              </Avatar>
            </div>
          </TooltipTrigger>

          <TooltipContent
            className="max-w-xs 
    bg-neutral-900/90
    text-white
    border border-white/10
    rounded-lg
    shadow-xl
    px-3 py-2"
          >
            <div className="text-sm font-medium">{p.name}</div>
            <div className="text-xs text-neutral-400">{p.label}</div>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
