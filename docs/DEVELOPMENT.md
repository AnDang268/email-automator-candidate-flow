# Development Guide

**Coding Standards & Best Practices**

## Code Conventions

### TypeScript
- Use strict mode
- Prefer interfaces over types
- Use const for immutable values

### React
- Functional components only
- Use hooks (useState, useEffect, useMemo)
- Custom hooks for reusable logic

### Naming
- Components: PascalCase (UserCard.tsx)
- Functions: camelCase (getUserData)
- Constants: UPPER_SNAKE_CASE (API_URL)
- Files: kebab-case or PascalCase

## Project Structure

```
src/
├── pages/              # Route pages
├── components/         # Reusable components
│   ├── ui/            # Shadcn/ui base
│   └── [feature]/     # Feature-specific
├── services/          # Business logic
├── lib/               # Utilities
├── hooks/             # Custom hooks
└── integrations/      # External services
```

## Config-Driven Development

### ❌ DON'T: Hardcode
```typescript
const email = "Chào {{name}}, bạn đã...";
```

### ✅ DO: Use database/config
```typescript
const template = await getTemplate('INTERVIEW_INVITATION');
const email = replaceVariables(template.body, variables);
```

## Import/Export Patterns

### Use Import Configs
```typescript
// src/config/importConfigs.ts
export const laptopImportConfig: ImportConfig = {
  tableName: 'basic_assets',
  columns: [...],
  category: 'COMPUTER'
};
```

## Testing

```bash
npm run lint          # ESLint
npm run typecheck     # TypeScript
npm run build         # Production build
```

## Git Workflow

```bash
git checkout -b feature/new-feature
# Make changes
git add .
git commit -m "✨ Feature: Add new feature"
git push origin feature/new-feature
```

## Related Docs
- [CODE_CONVENTIONS.md](CODE_CONVENTIONS.md)
- [CLAUDE_CODE_RULES.md](CLAUDE_CODE_RULES.md)
