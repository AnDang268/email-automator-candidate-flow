import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/lib/utils";

const TabsContext = React.createContext<{
  value?: string;
  deferredValue?: string;
}>({});

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>
>(({ value, defaultValue, onValueChange, children, ...props }, ref) => {
  const [activeTab, setActiveTab] = React.useState(value || defaultValue);
  const [prevValue, setPrevValue] = React.useState(value);

  if (value !== prevValue) {
    setActiveTab(value);
    setPrevValue(value);
  }

  const deferredActiveTab = React.useDeferredValue(activeTab);

  const handleValueChange = React.useCallback(
    (val: string) => {
      setActiveTab(val);
      onValueChange?.(val);
    },
    [onValueChange],
  );

  return (
    <TabsPrimitive.Root
      ref={ref}
      value={value !== undefined ? value : activeTab}
      onValueChange={handleValueChange}
      {...props}
    >
      <TabsContext.Provider
        value={{ value: activeTab, deferredValue: deferredActiveTab }}
      >
        {children}
      </TabsContext.Provider>
    </TabsPrimitive.Root>
  );
});
Tabs.displayName = TabsPrimitive.Root.displayName;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center rounded-xl bg-slate-100/80 p-1 text-muted-foreground dark:bg-slate-800/80",
      className,
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 text-slate-600 hover:text-slate-900 hover:bg-white/30 dark:text-slate-400 dark:hover:text-slate-100 data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-sm dark:data-[state=active]:bg-slate-900",
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> & {
    lazy?: boolean;
  }
>(({ className, lazy, value, children, ...props }, ref) => {
  const context = React.useContext(TabsContext);
  const hasBeenActive = React.useRef(false);

  if (lazy && context.deferredValue === value) {
    hasBeenActive.current = true;
  }

  // If it is lazy and has never been active, do not render children
  if (lazy && !hasBeenActive.current) {
    return null;
  }

  return (
    <TabsPrimitive.Content
      ref={ref}
      value={value}
      className={cn(
        "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className,
      )}
      {...props}
    >
      {children}
    </TabsPrimitive.Content>
  );
});
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
