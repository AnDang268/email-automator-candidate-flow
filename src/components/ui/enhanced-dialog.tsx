/**
 * Enhanced Dialog Components for CRUD Forms
 * Modern, consistent design system for all forms
 */

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./dialog";
import { Button } from "./button";
import { Label } from "./label";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { Select, SelectContent, SelectTrigger, SelectValue } from "./select";
import { Switch } from "./switch";
import { Save, X, Loader2 } from "lucide-react";

// Enhanced Dialog Wrapper
interface EnhancedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl";
  children: React.ReactNode;
}

export function EnhancedDialog({
  open,
  onOpenChange,
  title,
  description,
  maxWidth = "md",
  children,
}: EnhancedDialogProps) {
  const maxWidthClasses = {
    sm: "dialog-max-sm",
    md: "dialog-max-md",
    lg: "dialog-max-lg",
    xl: "dialog-max-xl",
    "2xl": "dialog-max-2xl",
    "3xl": "dialog-max-3xl",
    "4xl": "dialog-max-4xl",
    "5xl": "dialog-max-5xl",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "gap-0 max-h-[90vh] !overflow-hidden flex flex-col !p-0",
          "rounded-xl shadow-2xl border-0 w-[90vw]",
          maxWidthClasses[maxWidth],
        )}
      >
        {/* Header - Fixed */}
        <DialogHeader className="px-6 py-5 border-b border-gray-100 bg-white rounded-t-xl text-left">
          <DialogTitle className="text-xl font-heading font-bold text-[#0f1b3d] leading-tight">
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="text-slate-500 mt-1.5 leading-relaxed text-xs font-medium font-sans">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Content - Fixed layout wrapper, no scrollbar here so child container controls scrolling */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Enhanced Form Container
interface FormContainerProps {
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
  loading?: boolean;
  onCancel: () => void;
  submitText?: string;
  cancelText?: string;
}

export function FormContainer({
  onSubmit,
  children,
  loading = false,
  onCancel,
  submitText = "Lưu",
  cancelText = "Hủy",
}: FormContainerProps) {
  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden enhanced-form-theme">
      {/* Form Content - Scrollable */}
      <form
        onSubmit={onSubmit}
        className="flex flex-col h-full min-h-0 overflow-hidden"
      >
        <div className="flex-1 space-y-6 pt-5 pb-5 px-6 overflow-y-auto dialog-scrollable">
          {children}
        </div>

        {/* Footer - Fixed */}
        <div className="border-t border-slate-100 bg-slate-50 px-6 py-3.5 rounded-b-xl flex justify-end gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="h-10 px-5 bg-white hover:bg-slate-50 border-slate-200 text-slate-700 font-sans font-semibold text-xs rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5 mr-1.5" />
            {cancelText}
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="h-10 px-5 text-white font-sans font-semibold text-xs rounded-lg shadow-sm cursor-pointer transition-colors"
            style={{
              background: "linear-gradient(to right, #0f1b3d, #1e3a5f)",
              border: "1px solid #0f1b3d",
            }}
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 mr-1.5" />
            )}
            {loading ? "Đang lưu..." : submitText}
          </Button>
        </div>
      </form>
    </div>
  );
}

// Form Section
interface FormSectionProps {
  title?: string;
  children: React.ReactNode;
  columns?: 1 | 2 | 3;
}

export function FormSection({
  title,
  children,
  columns = 1,
}: FormSectionProps) {
  const gridClasses = {
    1: "grid grid-cols-1 gap-4",
    2: "grid grid-cols-1 md:grid-cols-2 gap-4 gap-x-5",
    3: "grid grid-cols-1 md:grid-cols-3 gap-4 gap-x-5",
  };

  return (
    <div className="space-y-4">
      {title && (
        <div className="border-l-4 border-[#0f1b3d] pl-3 py-1.5 bg-slate-50 dark:bg-slate-900/20 rounded-r-md">
          <h3 className="text-xs font-bold text-[#0f1b3d] dark:text-slate-100 uppercase tracking-wider font-heading">
            {title}
          </h3>
        </div>
      )}
      <div className={gridClasses[columns]}>{children}</div>
    </div>
  );
}

// Enhanced Form Field
interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  fullWidth?: boolean;
}

export function FormField({
  label,
  required = false,
  error,
  children,
  fullWidth = false,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5 text-left", fullWidth && "md:col-span-2")}>
      <Label className="text-xs font-bold text-slate-800 dark:text-slate-200 tracking-wide block mb-1">
        {label}
        {required && <span className="text-rose-500 ml-1 font-bold">*</span>}
      </Label>
      {children}
      {error && (
        <p className="text-xs font-semibold text-rose-600 mt-1">{error}</p>
      )}
    </div>
  );
}

// Enhanced Input
interface EnhancedInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export function EnhancedInput({
  error,
  className,
  ...props
}: EnhancedInputProps) {
  return (
    <Input
      className={cn(
        "h-11 text-base transition-colors",
        error && "border-red-500 focus:border-red-500",
        className,
      )}
      {...props}
    />
  );
}

// Enhanced Textarea
interface EnhancedTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function EnhancedTextarea({
  error,
  className,
  ...props
}: EnhancedTextareaProps) {
  return (
    <Textarea
      className={cn(
        "min-h-[80px] text-base transition-colors resize-none",
        error && "border-red-500 focus:border-red-500",
        className,
      )}
      {...props}
    />
  );
}

// Enhanced Select
interface EnhancedSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  error?: boolean;
  children: React.ReactNode;
}

export function EnhancedSelect({
  value,
  onValueChange,
  placeholder,
  error,
  children,
}: EnhancedSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        className={cn("h-11 text-base", error && "border-red-500")}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  );
}

// Enhanced Switch Field
interface SwitchFieldProps {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  description?: string;
}

export function SwitchField({
  label,
  checked,
  onCheckedChange,
  description,
}: SwitchFieldProps) {
  return (
    <div className="flex items-start justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
      <div className="space-y-1 flex-1 pr-4">
        <Label className="text-sm font-semibold text-gray-800">{label}</Label>
        {description && (
          <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
        )}
      </div>
      <div className="flex-shrink-0">
        <Switch
          checked={checked}
          onCheckedChange={onCheckedChange}
          className="data-[state=checked]:bg-red-600"
        />
      </div>
    </div>
  );
}
