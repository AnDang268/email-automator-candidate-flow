# Migration to pdf-parse Library

## Summary

This document describes the migration from direct `pdfjs-dist` usage to the `pdf-parse` library for PDF text extraction in the email-automator-candidate-flow project.

## Date

October 16, 2025

## Motivation

The user reported issues with importing information from normal PDF files using the previous implementation. The `pdf-parse` library provides a simpler, more reliable API for text extraction from standard PDFs.

## Changes Made

### 1. Dependencies Added

- **pdf-parse@2.3.12**: Main library for PDF text extraction
- **@types/pdf-parse@1.1.5**: TypeScript type definitions

### 2. Files Modified

#### src/services/jsonPDFExtractor.ts

- **Before**: Used `pdfjs-dist` directly with manual page iteration and text content extraction
- **After**: Uses `pdf-parse` library with simpler API
- **Key Changes**:
  - Removed `pdfjsLib` import and worker configuration
  - Added `pdfParse` import from 'pdf-parse'
  - Simplified `extractPDFAsJSON()` method to use `pdfParse(buffer)`
  - Updated extraction method name from 'json-structured' to 'pdf-parse'
  - Removed font detection (pdf-parse doesn't provide this)

#### src/services/enhancedPDFTextExtractor.ts

- **Before**: Used dynamic import of `pdfjs-dist` in `extractViaPDFJS()` method
- **After**: Uses dynamic import of `pdf-parse` library
- **Key Changes**:
  - Replaced `pdfjsLib` with `pdfParse` import
  - Simplified text extraction logic
  - Updated method name from 'PDF.js Library' to 'pdf-parse Library'
  - Removed worker configuration
  - Updated comments to reflect pdf-parse usage

### 3. Files NOT Modified (Intentionally)

The following services still use `pdfjs-dist` because they need canvas rendering capabilities:

- **src/services/hybridOCRService.ts**: Renders PDF pages to canvas for OCR
- **src/services/enhancedOCRService.ts**: Renders PDF pages to canvas for OCR
- **src/services/dynamicOCRService.ts**: Renders PDF pages to canvas for OCR
- **src/services/ocrService.ts**: Renders PDF pages to canvas for OCR

**Rationale**: The `pdf-parse` library is designed for text extraction only. For OCR processing, we need to render PDF pages to canvas elements, which requires the full `pdfjs-dist` library with its rendering capabilities.

## Technical Details

### pdf-parse vs pdfjs-dist

| Feature | pdf-parse | pdfjs-dist |
|---------|-----------|------------|
| Text Extraction | ✅ Simplified API | ✅ Full API with page iteration |
| Canvas Rendering | ❌ Not supported | ✅ Full rendering support |
| Bundle Size | ~475 KB | ~292 KB (core only) |
| API Complexity | Low (single function) | High (requires page iteration) |
| Use Case | Normal text-based PDFs | Complex PDFs, OCR, rendering |

### Bundle Impact

After migration:
- New bundle: `pdf-parse.es-Djobt9xm.js` (475.73 kB, gzipped: 140.45 kB)
- Existing: `pdf-vendor-Br2KrwKb.js` (292.49 kB, gzipped: 84.01 kB) - still needed for OCR services

## Benefits

1. **Simpler API**: Single function call vs manual page iteration
2. **Better Reliability**: pdf-parse handles edge cases better for normal PDFs
3. **Cleaner Code**: Less boilerplate code in extraction methods
4. **Maintained**: pdf-parse is actively maintained and wraps the latest pdfjs-dist

## Testing

- ✅ TypeScript compilation passes
- ✅ Build process completes successfully
- ✅ No security vulnerabilities introduced

## Future Considerations

1. Consider migrating OCR services to use pdf-parse for initial text extraction, falling back to canvas rendering only when needed
2. Monitor bundle size impact in production
3. Consider lazy loading pdf-parse only when needed to reduce initial bundle size

## Rollback Plan

If issues arise, reverting requires:
1. Remove pdf-parse from dependencies
2. Restore original pdfjs-dist implementation in jsonPDFExtractor.ts and enhancedPDFTextExtractor.ts
3. Rebuild and redeploy

## References

- pdf-parse npm package: https://www.npmjs.com/package/pdf-parse
- pdf-parse documentation: https://mehmet-kozan.github.io/pdf-parse/
- Original issue: User reported problems importing from normal PDFs
