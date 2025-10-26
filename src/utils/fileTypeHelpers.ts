/**
 * File Type Helper Utilities
 * Provides file type detection, icons, and categorization for batch import
 */

export interface FileTypeInfo {
  category: 'data' | 'document' | 'image';
  displayName: string;
  icon: string; // Lucide icon name
  color: string; // Tailwind color class
  processingMethod: 'standard' | 'pdf' | 'word' | 'ocr';
  description: string;
}

export const FILE_TYPE_MAP: Record<string, FileTypeInfo> = {
  // Structured Data Files
  '.csv': {
    category: 'data',
    displayName: 'CSV',
    icon: 'FileSpreadsheet',
    color: 'text-green-600',
    processingMethod: 'standard',
    description: 'Comma-separated values file'
  },
  '.xlsx': {
    category: 'data',
    displayName: 'Excel',
    icon: 'FileSpreadsheet',
    color: 'text-green-600',
    processingMethod: 'standard',
    description: 'Excel workbook'
  },
  '.xls': {
    category: 'data',
    displayName: 'Excel Legacy',
    icon: 'FileSpreadsheet',
    color: 'text-green-500',
    processingMethod: 'standard',
    description: 'Excel legacy format'
  },
  '.json': {
    category: 'data',
    displayName: 'JSON',
    icon: 'FileCode',
    color: 'text-blue-600',
    processingMethod: 'standard',
    description: 'JavaScript Object Notation'
  },

  // Document Files
  '.pdf': {
    category: 'document',
    displayName: 'PDF',
    icon: 'FileText',
    color: 'text-red-600',
    processingMethod: 'pdf',
    description: 'Portable Document Format'
  },
  '.docx': {
    category: 'document',
    displayName: 'Word',
    icon: 'FileText',
    color: 'text-blue-700',
    processingMethod: 'word',
    description: 'Microsoft Word document'
  },
  '.doc': {
    category: 'document',
    displayName: 'Word Legacy',
    icon: 'FileText',
    color: 'text-blue-600',
    processingMethod: 'word',
    description: 'Microsoft Word legacy format'
  },

  // Image Files
  '.jpg': {
    category: 'image',
    displayName: 'JPEG',
    icon: 'Image',
    color: 'text-purple-600',
    processingMethod: 'ocr',
    description: 'JPEG image (requires OCR)'
  },
  '.jpeg': {
    category: 'image',
    displayName: 'JPEG',
    icon: 'Image',
    color: 'text-purple-600',
    processingMethod: 'ocr',
    description: 'JPEG image (requires OCR)'
  },
  '.png': {
    category: 'image',
    displayName: 'PNG',
    icon: 'Image',
    color: 'text-purple-600',
    processingMethod: 'ocr',
    description: 'PNG image (requires OCR)'
  },
  '.tiff': {
    category: 'image',
    displayName: 'TIFF',
    icon: 'Image',
    color: 'text-purple-500',
    processingMethod: 'ocr',
    description: 'TIFF image (requires OCR)'
  },
  '.tif': {
    category: 'image',
    displayName: 'TIFF',
    icon: 'Image',
    color: 'text-purple-500',
    processingMethod: 'ocr',
    description: 'TIFF image (requires OCR)'
  },
  '.bmp': {
    category: 'image',
    displayName: 'Bitmap',
    icon: 'Image',
    color: 'text-purple-500',
    processingMethod: 'ocr',
    description: 'Bitmap image (requires OCR)'
  },
  '.webp': {
    category: 'image',
    displayName: 'WebP',
    icon: 'Image',
    color: 'text-purple-600',
    processingMethod: 'ocr',
    description: 'WebP image (requires OCR)'
  }
};

/**
 * Get file type information from file extension
 */
export function getFileTypeInfo(fileName: string): FileTypeInfo | null {
  const extension = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  return FILE_TYPE_MAP[extension] || null;
}

/**
 * Get file category for processing logic
 */
export function getFileCategory(fileName: string): 'data' | 'document' | 'image' | 'unknown' {
  const typeInfo = getFileTypeInfo(fileName);
  return typeInfo?.category || 'unknown';
}

/**
 * Check if file type is supported
 */
export function isFileTypeSupported(fileName: string): boolean {
  const extension = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  return extension in FILE_TYPE_MAP;
}

/**
 * Get all supported file extensions
 */
export function getSupportedExtensions(): string[] {
  return Object.keys(FILE_TYPE_MAP);
}

/**
 * Get supported file types by category
 */
export function getSupportedFilesByCategory(): Record<string, FileTypeInfo[]> {
  const categories: Record<string, FileTypeInfo[]> = {
    data: [],
    document: [],
    image: []
  };

  Object.values(FILE_TYPE_MAP).forEach(typeInfo => {
    categories[typeInfo.category].push(typeInfo);
  });

  return categories;
}

/**
 * Format file size in human readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Estimate processing time based on file type and size
 */
export function estimateProcessingTime(fileName: string, fileSize: number): number {
  const typeInfo = getFileTypeInfo(fileName);
  if (!typeInfo) return 30; // Default 30 seconds
  
  // Base processing time in seconds
  const baseTime = {
    'standard': 5,    // CSV, Excel, JSON
    'pdf': 15,        // PDF documents
    'word': 20,       // Word documents
    'ocr': 30         // Images requiring OCR
  };
  
  let estimatedTime = baseTime[typeInfo.processingMethod];
  
  // Adjust for file size (larger files take longer)
  const sizeMB = fileSize / (1024 * 1024);
  if (sizeMB > 1) {
    estimatedTime += Math.floor(sizeMB * 2); // +2 seconds per MB
  }
  
  return estimatedTime;
}

/**
 * Get processing method description
 */
export function getProcessingMethodDescription(fileName: string): string {
  const typeInfo = getFileTypeInfo(fileName);
  if (!typeInfo) return 'Unknown processing method';
  
  const descriptions = {
    'standard': 'Direct parsing of structured data',
    'pdf': 'PDF text extraction with OCR fallback',
    'word': 'Word document text extraction',
    'ocr': 'Optical Character Recognition from image'
  };
  
  return descriptions[typeInfo.processingMethod];
}