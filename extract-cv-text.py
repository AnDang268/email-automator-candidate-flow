"""
Extract text from CV PDF
Install: pip install PyPDF2
Run: python extract-cv-text.py
"""

import sys

try:
    from PyPDF2 import PdfReader
except ImportError:
    print("❌ PyPDF2 not installed")
    print("Run: pip install PyPDF2")
    sys.exit(1)

def extract_pdf_text(pdf_path):
    """Extract all text from PDF"""
    print(f"📄 Reading PDF: {pdf_path}\n")
    
    try:
        reader = PdfReader(pdf_path)
        print(f"📊 Total pages: {len(reader.pages)}\n")
        
        full_text = ""
        for i, page in enumerate(reader.pages, 1):
            text = page.extract_text()
            full_text += text + "\n"
            print(f"✅ Page {i} extracted ({len(text)} chars)")
        
        print(f"\n📏 Total text length: {len(full_text)} characters\n")
        print("=" * 60)
        print("EXTRACTED TEXT:")
        print("=" * 60)
        print(full_text)
        print("=" * 60)
        
        # Save to file
        output_file = "cv-extracted-text.txt"
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(full_text)
        
        print(f"\n✅ Text saved to: {output_file}")
        
        return full_text
        
    except Exception as e:
        print(f"❌ Error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    pdf_path = r"c:\Users\ancld\Downloads\7. CHAU_VAN_LEN_AC.pdf"
    extract_pdf_text(pdf_path)
