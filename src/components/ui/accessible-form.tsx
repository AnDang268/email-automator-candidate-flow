import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, Check } from "lucide-react";

interface AccessibleFieldProps {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactElement;
  className?: string;
}

export const AccessibleField = ({
  label,
  description,
  error,
  required = false,
  children,
  className,
}: AccessibleFieldProps) => {
  const fieldId = React.useId();
  const descriptionId = description ? `${fieldId}-description` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;

  const ariaDescribedBy = [descriptionId, errorId].filter(Boolean).join(" ");

  return (
    <div className={cn("space-y-2", className)}>
      <Label
        htmlFor={fieldId}
        className={cn(
          "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
          error && "text-destructive",
        )}
      >
        {label}
        {required && (
          <span className="text-destructive ml-1" aria-label="bắt buộc">
            *
          </span>
        )}
      </Label>

      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}

      {React.cloneElement(children, {
        id: fieldId,
        "aria-describedby": ariaDescribedBy || undefined,
        "aria-invalid": error ? "true" : undefined,
        "aria-required": required,
        className: cn(
          children.props.className,
          error && "border-destructive focus-visible:ring-destructive",
        ),
      })}

      {error && (
        <p
          id={errorId}
          className="flex items-center gap-2 text-sm text-destructive"
          role="alert"
          aria-live="polite"
        >
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
};

interface AccessibleInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  description?: string;
  error?: string;
  showValidState?: boolean;
}

export const AccessibleInput = React.forwardRef<
  HTMLInputElement,
  AccessibleInputProps
>(
  (
    { label, description, error, showValidState = false, className, ...props },
    ref,
  ) => {
    return (
      <AccessibleField
        label={label}
        description={description}
        error={error}
        required={props.required}
      >
        <div className="relative">
          <Input
            ref={ref}
            className={cn(
              className,
              showValidState &&
                !error &&
                "border-success focus-visible:ring-success",
            )}
            {...props}
          />
          {showValidState && !error && props.value && (
            <Check
              className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-success"
              aria-hidden="true"
            />
          )}
        </div>
      </AccessibleField>
    );
  },
);

AccessibleInput.displayName = "AccessibleInput";

interface AccessibleTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  description?: string;
  error?: string;
  showValidState?: boolean;
}

export const AccessibleTextarea = React.forwardRef<
  HTMLTextAreaElement,
  AccessibleTextareaProps
>(
  (
    { label, description, error, showValidState = false, className, ...props },
    ref,
  ) => {
    return (
      <AccessibleField
        label={label}
        description={description}
        error={error}
        required={props.required}
      >
        <div className="relative">
          <Textarea
            ref={ref}
            className={cn(
              className,
              showValidState &&
                !error &&
                "border-success focus-visible:ring-success",
            )}
            {...props}
          />
          {showValidState && !error && props.value && (
            <Check
              className="absolute right-2 top-2 h-4 w-4 text-success"
              aria-hidden="true"
            />
          )}
        </div>
      </AccessibleField>
    );
  },
);

AccessibleTextarea.displayName = "AccessibleTextarea";
