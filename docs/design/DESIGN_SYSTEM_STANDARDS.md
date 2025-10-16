# 🎨 Design System Standards

## Modal/Dialog Sizing Guidelines

### **Size Standards:**
- **Small (450px)**: Simple forms, confirmations, alerts
  - 1-3 fields
  - Basic CRUD operations
  - Delete confirmations

- **Medium (600px)**: Standard business forms
  - 4-8 fields
  - User management
  - Contact forms
  - Settings panels

- **Large (750px)**: Complex forms with multiple sections
  - 9+ fields
  - Multi-step workflows
  - Advanced configurations

- **Extra Large (900px)**: Data-heavy interfaces
  - Tables with inline editing
  - Dashboard configurations
  - Advanced settings

### **Special Cases:**
- **Preview Dialogs**: max-w-4xl (1024px) for email templates, documents
- **Full Content**: max-w-6xl (1152px) for rich text editors, image galleries

## Design Principles

### **Spacing System:**
- Base unit: 4px (Tailwind's default)
- Component padding: 24px (p-6)
- Section spacing: 24px (space-y-6)
- Field spacing: 20px (gap-5)
- Form elements: 44px height (h-11)

### **Visual Hierarchy:**
```css
/* Headers */
Dialog Title: text-xl font-semibold (20px, 600 weight)
Section Title: text-base font-semibold (16px, 600 weight)
Field Label: text-sm font-medium (14px, 500 weight)

/* Colors */
Primary: Red gradients (#dc2626 to #b91c1c)
Text: Gray-900 for titles, Gray-700 for labels, Gray-600 for descriptions
Borders: Gray-100 for subtle, Gray-200 for emphasis

/* Button Styles (Project Standard) */
Outline Variant: White background (#ffffff) with Red text (#dc2626)
  - Border: Red (#ef4444)
  - Hover: Light red background (#fef2f2) with darker red text (#b91c1c)
  - Use for: Import, Export, Print, Template, Refresh, Settings buttons

Primary Variant: Red background with white text
  - Use for: Primary actions (Add, Save, Submit)
```

### **Layout Patterns:**

#### **2-Column Form Layout:**
```tsx
<FormSection title="Basic Information" columns={2}>
  <FormField label="First Name" required>
    <EnhancedInput />
  </FormField>
  <FormField label="Last Name" required>
    <EnhancedInput />
  </FormField>
  <FormField label="Full Address" fullWidth>
    <EnhancedInput />
  </FormField>
</FormSection>
```

#### **Switch Field Design:**
```tsx
<SwitchField
  label="Enable Feature"
  description="This will activate the advanced feature set"
  checked={enabled}
  onCheckedChange={setEnabled}
/>
```

### **Responsive Behavior:**
- Mobile: Single column, full width
- Tablet: Maintain 2-column where appropriate
- Desktop: Full layout as designed
- Max height: 90vh with scroll

### **Animation & Transitions:**
- Modal entrance: Scale + fade (200ms ease-out)
- Hover states: 150ms ease-in-out
- Form validation: 200ms ease-in-out
- Loading states: Spinner with smooth rotation

## Component Usage

### **Enhanced Dialog System:**
```tsx
<EnhancedDialog
  open={isOpen}
  onOpenChange={setIsOpen}
  title="Create New User"
  description="Add a new user to the system"
  maxWidth="md" // sm, md, lg, xl
>
  <FormContainer
    onSubmit={handleSubmit}
    loading={loading}
    onCancel={() => setIsOpen(false)}
    submitText="Create User"
  >
    <FormSection title="Personal Information" columns={2}>
      {/* Form fields */}
    </FormSection>
  </FormContainer>
</EnhancedDialog>
```

### **Form Validation:**
- Real-time validation on blur
- Error states with red borders and messages
- Success states with subtle green accents
- Loading states with disabled controls

### **Accessibility:**
- Focus management (trap focus in modal)
- Keyboard navigation (Tab, Escape, Enter)
- Screen reader support (proper ARIA labels)
- Color contrast compliance (WCAG AA)

## Brand Guidelines

### **Color Palette:**
```css
/* Primary Brand Colors */
--red-50: #fef2f2
--red-500: #ef4444
--red-600: #dc2626
--red-700: #b91c1c

/* Neutral Colors */
--gray-50: #f9fafb
--gray-100: #f3f4f6
--gray-600: #4b5563
--gray-900: #111827
```

### **Typography Scale:**
- Headings: Inter font family
- Body: Inter font family
- Code: JetBrains Mono

### **Border Radius:**
- Small: 6px (rounded-md)
- Medium: 8px (rounded-lg)
- Large: 12px (rounded-xl)

## Implementation Checklist

### **For Every CRUD Dialog:**
- [ ] Appropriate sizing (sm/md/lg/xl)
- [ ] Proper padding and spacing
- [ ] 90vh max height with scroll
- [ ] Red brand colors for primary actions
- [ ] Loading states for async operations
- [ ] Form validation with error states
- [ ] Keyboard navigation support
- [ ] Mobile responsive design
- [ ] Consistent button sizing (h-11)
- [ ] Section-based organization for complex forms

### **Testing:**
- [ ] Mobile viewport (375px)
- [ ] Tablet viewport (768px)
- [ ] Desktop viewport (1024px+)
- [ ] Keyboard-only navigation
- [ ] Screen reader compatibility
- [ ] Form validation edge cases
- [ ] Loading state interruptions