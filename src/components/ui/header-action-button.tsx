/**
 * 🎨 Header Action Button Component
 *
 * Standardized button component for page headers
 * Following KTT HR Management Design System:
 * - White background
 * - Red text (Red-600: #dc2626)
 * - Red hover state (Red-700: #b91c1c on Red-50 background)
 *
 * Usage:
 * <HeaderActionButton icon={<Plus />} onClick={handleClick}>
 *   Add Item
 * </HeaderActionButton>
 */

import * as React from "react";
import { Button, ButtonProps } from "./button";
import { cn } from "../../lib/utils";
import { LucideIcon } from "lucide-react";

export interface HeaderActionButtonProps extends ButtonProps {
  icon?: React.ReactNode | LucideIcon;
  children: React.ReactNode;
}

export const HeaderActionButton = React.forwardRef<
  HTMLButtonElement,
  HeaderActionButtonProps
>(({ className, icon, children, ...props }, ref) => {
  return (
    <Button
      ref={ref}
      variant="outline"
      className={cn(
        "header-action-button min-h-[44px] md:min-h-[40px]",
        className,
      )}
      {...props}
    >
      {icon && (
        <span className="mr-2 h-4 w-4">
          {React.isValidElement(icon)
            ? icon
            : React.createElement(icon as LucideIcon, { className: "h-4 w-4" })}
        </span>
      )}
      {children}
    </Button>
  );
});

HeaderActionButton.displayName = "HeaderActionButton";

/**
 * Header Action Button Group
 * Wrapper for multiple action buttons with consistent spacing
 */
export const HeaderActionButtonGroup = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => <div className={cn("flex flex-wrap gap-2", className)}>{children}</div>;
