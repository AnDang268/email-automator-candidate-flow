/**
 * Enhanced Dialog Components for CRUD Forms
 * Modern, consistent design system for all forms
 */

import * as React from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./dialog";
import { Button } from "./button";
import { Label } from "./label";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Switch } from "./switch";
import { Save, X, Loader2 } from "lucide-react";

// Enhanced Dialog Wrapper
interface EnhancedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl";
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
    sm: "sm:max-w-[425px]",
    md: "sm:max-w-[600px]",
    lg: "sm:max-w-[800px]",
    xl: "sm:max-w-[1000px]"
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("gap-0", maxWidthClasses[maxWidth])}>
        <DialogHeader className="pb-6 border-b border-gray-100">
          <DialogTitle className="text-xl font-semibold text-gray-900">
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription className="text-gray-600 mt-2">
              {description}
            </DialogDescription>
          )}
        </DialogHeader>
        <div className="py-6">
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
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="space-y-6">
        {children}
      </div>

      <DialogFooter className="pt-6 border-t border-gray-100 gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={loading}
          className="h-11 px-6"
        >
          <X className="w-4 h-4 mr-2" />
          {cancelText}
        </Button>
        <Button
          type="submit"
          disabled={loading}
          className="h-11 px-6 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          {loading ? "Đang lưu..." : submitText}
        </Button>
      </DialogFooter>
    </form>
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
    1: "grid grid-cols-1 gap-4",
    2: "grid grid-cols-1 md:grid-cols-2 gap-4",
    3: "grid grid-cols-1 md:grid-cols-3 gap-4"
  };

  return (
    <div className="space-y-4">
      {title && (
        <h3 className="text-sm font-medium text-gray-900 pb-2 border-b border-gray-100">
          {title}
        </h3>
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
    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
      <div className="space-y-1">
        <Label className="text-sm font-medium text-gray-700">{label}</Label>
        {description && (
          <p className="text-sm text-gray-500">{description}</p>
        )}
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}