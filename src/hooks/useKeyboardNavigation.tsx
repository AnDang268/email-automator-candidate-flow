import { useEffect, useCallback, useRef } from "react";

type KeyHandler = (event: KeyboardEvent) => void | boolean;

interface UseKeyboardNavigationOptions {
  enabled?: boolean;
  preventDefault?: boolean;
  stopPropagation?: boolean;
}

// Custom hook for keyboard navigation
export const useKeyboardNavigation = (
  keyMap: Record<string, KeyHandler>,
  options: UseKeyboardNavigationOptions = {},
) => {
  const {
    enabled = true,
    preventDefault = false,
    stopPropagation = false,
  } = options;
  const handlersRef = useRef(keyMap);

  // Update handlers ref when keyMap changes
  handlersRef.current = keyMap;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const key = event.key.toLowerCase();
      const handler = handlersRef.current[key];

      if (handler) {
        const result = handler(event);

        // If handler returns false, don't prevent default
        if (result !== false) {
          if (preventDefault) event.preventDefault();
          if (stopPropagation) event.stopPropagation();
        }
      }
    },
    [enabled, preventDefault, stopPropagation],
  );

  useEffect(() => {
    if (enabled) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [handleKeyDown, enabled]);
};

// Hook for focus management
export const useFocusManagement = () => {
  const focusableElementsSelector = `
    a[href]:not([disabled]),
    button:not([disabled]),
    textarea:not([disabled]),
    input[type="text"]:not([disabled]),
    input[type="radio"]:not([disabled]),
    input[type="checkbox"]:not([disabled]),
    select:not([disabled]),
    [tabindex]:not([tabindex="-1"]):not([disabled])
  `;

  const getFocusableElements = useCallback(
    (container: Element = document.body) => {
      return Array.from(
        container.querySelectorAll(focusableElementsSelector),
      ) as HTMLElement[];
    },
    [focusableElementsSelector],
  );

  const trapFocus = useCallback(
    (container: Element) => {
      const focusableElements = getFocusableElements(container);
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      const handleTabKey = (event: KeyboardEvent) => {
        if (event.key === "Tab") {
          if (event.shiftKey) {
            if (document.activeElement === firstElement) {
              event.preventDefault();
              lastElement?.focus();
            }
          } else {
            if (document.activeElement === lastElement) {
              event.preventDefault();
              firstElement?.focus();
            }
          }
        }
      };

      container.addEventListener("keydown", handleTabKey as EventListener);
      firstElement?.focus();

      return () => {
        container.removeEventListener("keydown", handleTabKey as EventListener);
      };
    },
    [getFocusableElements],
  );

  const restoreFocus = useCallback((previousElement: HTMLElement | null) => {
    if (previousElement && document.contains(previousElement)) {
      previousElement.focus();
    }
  }, []);

  return {
    getFocusableElements,
    trapFocus,
    restoreFocus,
  };
};

// Hook for arrow key navigation in lists/grids
export const useArrowKeyNavigation = (
  containerRef: React.RefObject<HTMLElement>,
  options: {
    direction?: "horizontal" | "vertical" | "grid";
    loop?: boolean;
    itemSelector?: string;
    onSelect?: (element: HTMLElement, index: number) => void;
  } = {},
) => {
  const {
    direction = "vertical",
    loop = true,
    itemSelector = "[data-navigable]",
    onSelect,
  } = options;

  const currentIndex = useRef(0);

  const getNavigableItems = useCallback(() => {
    if (!containerRef.current) return [];
    return Array.from(
      containerRef.current.querySelectorAll(itemSelector),
    ) as HTMLElement[];
  }, [itemSelector, containerRef]);

  const focusItem = useCallback(
    (index: number) => {
      const items = getNavigableItems();
      if (items[index]) {
        items[index].focus();
        currentIndex.current = index;
      }
    },
    [getNavigableItems],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const items = getNavigableItems();
      if (items.length === 0) return;

      let newIndex = currentIndex.current;
      let handled = false;

      switch (event.key) {
        case "ArrowUp":
          if (direction === "vertical" || direction === "grid") {
            newIndex = loop
              ? (newIndex - 1 + items.length) % items.length
              : Math.max(0, newIndex - 1);
            handled = true;
          }
          break;
        case "ArrowDown":
          if (direction === "vertical" || direction === "grid") {
            newIndex = loop
              ? (newIndex + 1) % items.length
              : Math.min(items.length - 1, newIndex + 1);
            handled = true;
          }
          break;
        case "ArrowLeft":
          if (direction === "horizontal" || direction === "grid") {
            newIndex = loop
              ? (newIndex - 1 + items.length) % items.length
              : Math.max(0, newIndex - 1);
            handled = true;
          }
          break;
        case "ArrowRight":
          if (direction === "horizontal" || direction === "grid") {
            newIndex = loop
              ? (newIndex + 1) % items.length
              : Math.min(items.length - 1, newIndex + 1);
            handled = true;
          }
          break;
        case "Home":
          newIndex = 0;
          handled = true;
          break;
        case "End":
          newIndex = items.length - 1;
          handled = true;
          break;
        case "Enter":
        case " ":
          if (onSelect && items[currentIndex.current]) {
            onSelect(items[currentIndex.current], currentIndex.current);
            handled = true;
          }
          break;
      }

      if (handled) {
        event.preventDefault();
        focusItem(newIndex);
      }
    },
    [direction, loop, getNavigableItems, focusItem, onSelect],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      container.addEventListener("keydown", handleKeyDown);
      return () => container.removeEventListener("keydown", handleKeyDown);
    }
  }, [handleKeyDown, containerRef]);

  return {
    focusItem,
    getCurrentIndex: () => currentIndex.current,
    getNavigableItems,
  };
};

// Global keyboard shortcuts
export const useGlobalShortcuts = () => {
  const shortcuts = useRef<Map<string, () => void>>(new Map());

  const registerShortcut = useCallback((key: string, handler: () => void) => {
    shortcuts.current.set(key.toLowerCase(), handler);
  }, []);

  const unregisterShortcut = useCallback((key: string) => {
    shortcuts.current.delete(key.toLowerCase());
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Build shortcut key string
      const parts: string[] = [];
      if (event.ctrlKey || event.metaKey) parts.push("ctrl");
      if (event.shiftKey) parts.push("shift");
      if (event.altKey) parts.push("alt");
      parts.push(event.key.toLowerCase());

      const shortcut = parts.join("+");
      const handler = shortcuts.current.get(shortcut);

      if (handler) {
        event.preventDefault();
        handler();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return {
    registerShortcut,
    unregisterShortcut,
  };
};
