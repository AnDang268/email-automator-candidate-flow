# Commit Message Template

```
fix: resolve deprecated packages and security vulnerabilities

- Update Node.js engine requirement from "20.x" to ">=20.0.0" for Node 22.x compatibility
- Add npm overrides for 6 deprecated packages (rimraf, npmlog, gauge, node-domexception, inflight, glob)
- Fix pdfjs-dist high severity vulnerability (CVE update)
- Create .npmrc for stricter npm behavior (engine-strict, audit-level)
- Add security monitoring scripts (security:check, security:report)
- Document accepted risks in SECURITY_STATUS.md (xlsx, esbuild/vite)

Vulnerabilities: 5 → 3 (2 accepted risks documented)
TypeScript: ✅ 0 errors
Dependencies: 655 packages audited

Breaking Changes: None
Risk Level: LOW (accepted vulnerabilities are dev-only or controlled)

Refs: #security-audit-oct-2025
```

---

## Quick Commands After This Commit

```powershell
# Run security check
npm run security:check

# Generate detailed report
npm run security:report

# Verify build
npm run build

# Start dev server
npm run dev
```

---

## Files Changed

1. `package.json`
   - Updated engines.node to ">=20.0.0"
   - Added 6 npm overrides
   - Added 2 new security scripts

2. `.npmrc` (NEW)
   - Stricter npm configuration
   - Engine version enforcement

3. `SECURITY_STATUS.md` (NEW)
   - Complete security audit documentation
   - Accepted risks with justification
   - Future migration roadmap

4. `COMMIT_MESSAGE.md` (NEW - this file)
   - Template for commit message

---

**Ready to commit!** ✅
