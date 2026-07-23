import React, { useState } from "react";
import { HelpCircle } from "lucide-react";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "./tooltip";

interface HelpTooltipProps {
  content: string;
  className?: string;
}

export function HelpTooltip({
  content,
  className = "h-3 w-3",
}: HelpTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpen((prev) => !prev);
            }}
            className="focus:outline-none p-0 bg-transparent border-none inline-flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <HelpCircle className={className} />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-[280px] bg-slate-900 text-white border-none p-2.5 text-xs font-semibold rounded-lg shadow-lg font-sans z-50">
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
