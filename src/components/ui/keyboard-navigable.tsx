import React, { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  useArrowKeyNavigation,
  useFocusManagement,
} from "@/hooks/useKeyboardNavigation";

// Keyboard navigable list component
interface KeyboardNavigableListProps {
  items: React.ReactNode[];
  onSelect?: (index: number) => void;
  className?: string;
  itemClassName?: string;
  direction?: "horizontal" | "vertical";
  loop?: boolean;
}

export const KeyboardNavigableList: React.FC<KeyboardNavigableListProps> = ({
  items,
  onSelect,
  className,
  itemClassName,
  direction = "vertical",
  loop = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useArrowKeyNavigation(containerRef, {
    direction,
    loop,
    itemSelector: "[data-navigable]",
    onSelect: (_element, index) => {
      onSelect?.(index);
    },
  });

  return (
    <div
      ref={containerRef}
      className={cn("focus-within:outline-none", className)}
      role="listbox"
      aria-label="Navigable list"
    >
      {items.map((item, index) => (
        <div
          key={index}
          data-navigable
          tabIndex={index === 0 ? 0 : -1}
          className={cn(
            "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-md",
            itemClassName,
          )}
          role="option"
          aria-selected={false}
        >
          {item}
        </div>
      ))}
    </div>
  );
};

// Keyboard navigable menu
interface MenuItemData {
  label: string;
  value: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  shortcut?: string;
}

interface KeyboardNavigableMenuProps {
  items: MenuItemData[];
  onSelect: (value: string) => void;
  className?: string;
}

export const KeyboardNavigableMenu: React.FC<KeyboardNavigableMenuProps> = ({
  items,
  onSelect,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useArrowKeyNavigation(containerRef, {
    direction: "vertical",
    loop: true,
    itemSelector: '[data-menu-item]:not([aria-disabled="true"])',
    onSelect: (element) => {
      const value = element.getAttribute("data-value");
      if (value) onSelect(value);
    },
  });

  return (
    <div
      ref={containerRef}
      className={cn(
        "py-1 bg-popover border rounded-md shadow-lg min-w-[200px]",
        className,
      )}
      role="menu"
      aria-label="Menu options"
    >
      {items.map((item, index) => (
        <div
          key={item.value}
          data-menu-item
          data-value={item.value}
          tabIndex={index === 0 ? 0 : -1}
          aria-disabled={item.disabled}
          className={cn(
            "flex items-center justify-between px-3 py-2 text-sm cursor-pointer",
            "focus:outline-none focus:bg-accent focus:text-accent-foreground",
            "hover:bg-accent hover:text-accent-foreground",
            item.disabled && "opacity-50 cursor-not-allowed",
          )}
          role="menuitem"
        >
          <div className="flex items-center gap-2">
            {item.icon && (
              <span className="h-4 w-4" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
          </div>
          {item.shortcut && (
            <span className="text-xs text-muted-foreground ml-4">
              {item.shortcut}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

// Focus trap component for modals/dialogs
interface FocusTrapProps {
  children: React.ReactNode;
  enabled?: boolean;
  restoreFocus?: boolean;
  className?: string;
}

export const FocusTrap: React.FC<FocusTrapProps> = ({
  children,
  enabled = true,
  restoreFocus = true,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const { trapFocus, restoreFocus: restore } = useFocusManagement();

  useEffect(() => {
    if (!enabled || !containerRef.current) return;

    // Store the previously focused element
    previousActiveElement.current = document.activeElement as HTMLElement;

    // Set up focus trap
    const cleanup = trapFocus(containerRef.current);

    return () => {
      cleanup();
      // Restore focus when component unmounts
      if (restoreFocus) {
        restore(previousActiveElement.current);
      }
    };
  }, [enabled, trapFocus, restore, restoreFocus]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
};

// Skip link component for accessibility
export const SkipLink: React.FC<{
  href: string;
  children: React.ReactNode;
}> = ({ href, children }) => (
  <a
    href={href}
    className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg focus:ring-2 focus:ring-ring focus:ring-offset-2"
  >
    {children}
  </a>
);

// Accessible button with keyboard support
interface AccessibleButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
  size?: "default" | "sm" | "lg" | "icon";
  shortcut?: string;
}

export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  children,
  shortcut,
  className,
  ...props
}) => {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium",
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
      {shortcut && <span className="sr-only">Shortcut: {shortcut}</span>}
    </button>
  );
};

// Keyboard hint component
export const KeyboardHint: React.FC<{
  keys: string[];
  description: string;
  className?: string;
}> = ({ keys, description, className }) => (
  <div
    className={cn(
      "flex items-center gap-2 text-xs text-muted-foreground",
      className,
    )}
  >
    <div className="flex items-center gap-1">
      {keys.map((key, index) => (
        <React.Fragment key={key}>
          {index > 0 && <span className="text-muted-foreground/50">+</span>}
          <kbd className="px-2 py-1 bg-muted rounded border text-xs font-mono">
            {key}
          </kbd>
        </React.Fragment>
      ))}
    </div>
    <span>{description}</span>
  </div>
);

// Keyboard shortcuts help dialog content
export const KeyboardShortcutsHelp: React.FC<{
  shortcuts: { keys: string[]; description: string; category?: string }[];
}> = ({ shortcuts }) => {
  const categories = shortcuts.reduce(
    (acc, shortcut) => {
      const category = shortcut.category || "General";
      if (!acc[category]) acc[category] = [];
      acc[category].push(shortcut);
      return acc;
    },
    {} as Record<string, typeof shortcuts>,
  );

  return (
    <div className="space-y-6">
      {Object.entries(categories).map(([category, items]) => (
        <div key={category}>
          <h3 className="font-semibold text-sm mb-3">{category}</h3>
          <div className="space-y-2">
            {items.map((item, index) => (
              <KeyboardHint
                key={index}
                keys={item.keys}
                description={item.description}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
