import React from "react";

interface FormattedBulletListProps {
  text?: string | null;
  className?: string;
  bulletClassName?: string;
}

/**
 * Universal component that handles text with newlines or escaped "\n"
 * and renders distinct points as clean, indented bullet items.
 */
export const FormattedBulletList: React.FC<FormattedBulletListProps> = ({
  text,
  className = "",
  bulletClassName = "text-slate-400",
}) => {
  if (!text) return null;

  // 1. Normalize literal "\n" strings into real newlines
  // 2. Also split pipe separators if used as list delimiters
  const normalized = text
    .replace(/\\n/g, "\n")
    .replace(/\s*\|\s*[-•*]\s*/g, "\n- ")
    .replace(/\s*\|\s*/g, "\n- ");

  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  // If there's only one line and it does not start with a bullet marker, show as plain text
  if (lines.length === 1 && !lines[0].startsWith("-") && !lines[0].startsWith("•") && !lines[0].startsWith("*")) {
    return <span>{lines[0]}</span>;
  }

  // Check if first line is a header/intro (e.g. "Quý 4 tập trung vào...")
  const firstLineIsIntro = !lines[0].startsWith("-") && !lines[0].startsWith("•") && !lines[0].startsWith("*") && lines[0].endsWith(":");

  const introText = firstLineIsIntro ? lines[0] : null;
  const bulletLines = firstLineIsIntro ? lines.slice(1) : lines;

  return (
    <div className={`space-y-1 text-left ${className}`}>
      {introText && (
        <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1 leading-relaxed">
          {introText}
        </div>
      )}
      <ul className="space-y-1 list-none pl-0 my-0">
        {bulletLines.map((line, idx) => {
          const cleanLine = line.replace(/^[-•*]\s*/, "");
          return (
            <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
              <span className={`shrink-0 select-none font-bold ${bulletClassName}`}>-</span>
              <span className="flex-1">{cleanLine}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
