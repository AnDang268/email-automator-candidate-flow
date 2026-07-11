/**
 * Enhanced Dialog Components for CRUD Forms
 * Modern, consistent design system for all forms
 */

import * as React from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./dialog";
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
  children
}: EnhancedDialogProps) {
  const maxWidthClasses = {
    sm: "sm:max-w-[450px]",
    md: "sm:max-w-[600px]",
    lg: "sm:max-w-[750px]",
    xl: "sm:max-w-[900px]",
    "2xl": "sm:max-w-[1100px]",
    "3xl": "sm:max-w-[1280px]",
    "4xl": "sm:max-w-[1440px]",
    "5xl": "sm:max-w-[1600px]"
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "gap-0 max-h-[90vh] overflow-hidden flex flex-col",
          "p-0 rounded-xl shadow-2xl border-0 w-[90vw]",
          maxWidthClasses[maxWidth]
        )}
      >
        {/* Header - Fixed */}
        <DialogHeader className="px-6 py-5 border-b border-gray-100 bg-white rounded-t-xl">
          <DialogTitle className="text-xl font-semibold text-gray-900 leading-tight">
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="text-gray-600 mt-2 leading-relaxed">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Content - Scrollable if not using FormContainer or if explicitly needed */}
        <div className="flex-1 overflow-y-auto">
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
  cancelText = "Hủy"
}: FormContainerProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Form Content - Scrollable */}
      <form onSubmit={onSubmit} className="flex flex-col h-full">
        <div className="flex-1 space-y-6 pt-6 pb-6 px-6 overflow-y-auto">
          {children}
        </div>

        {/* Footer - Fixed */}
        <div className="border-t border-gray-100 bg-gray-50 -mx-6 px-6 py-4 rounded-b-xl">
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={loading}
              className="h-11 px-6 bg-white hover:bg-gray-50"
            >
              <X className="w-4 h-4 mr-2" />
              {cancelText}
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="h-11 px-6 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-md"
              style={{
                background: 'linear-gradient(to right, #dc2626, #b91c1c)',
                borderColor: '#dc2626'
              }}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {loading ? "Đang lưu..." : submitText}
            </Button>
          </div>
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

export function FormSection({ title, children, columns = 1 }: FormSectionProps) {
  const gridClasses = {
    1: "grid grid-cols-1 gap-5",
    2: "grid grid-cols-1 md:grid-cols-2 gap-5 gap-x-6",
    3: "grid grid-cols-1 md:grid-cols-3 gap-5 gap-x-6"
  };

  return (
    <div className="space-y-5">
      {title && (
        <div className="border-l-4 border-red-500 pl-4 py-2 bg-red-50 rounded-r-lg">
          <h3 className="text-base font-semibold text-gray-900">
            {title}
          </h3>
        </div>
      )}
      <div className={gridClasses[columns]}>
        {children}
      </div>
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

export function FormField({ label, required = false, error, children, fullWidth = false }: FormFieldProps) {
  return (
    <div className={cn("space-y-2", fullWidth && "md:col-span-2")}>
      <Label className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      {children}
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}

// Enhanced Input
interface EnhancedInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export function EnhancedInput({ error, className, ...props }: EnhancedInputProps) {
  return (
    <Input
      className={cn(
        "h-11 text-base transition-colors",
        error && "border-red-500 focus:border-red-500",
        className
      )}
      {...props}
    />
  );
}

// Enhanced Textarea
interface EnhancedTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function EnhancedTextarea({ error, className, ...props }: EnhancedTextareaProps) {
  return (
    <Textarea
      className={cn(
        "min-h-[80px] text-base transition-colors resize-none",
        error && "border-red-500 focus:border-red-500",
        className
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

export function EnhancedSelect({ value, onValueChange, placeholder, error, children }: EnhancedSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={cn("h-11 text-base", error && "border-red-500")}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {children}
      </SelectContent>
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

export function SwitchField({ label, checked, onCheckedChange, description }: SwitchFieldProps) {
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