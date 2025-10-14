"""
Analyze CHAU_VAN_LEN_AC.pdf to understand why it fails import
"""
import PyPDF2
import re

pdf_path = r'c:\Users\ancld\Downloads\7. CHAU_VAN_LEN_AC.pdf'

print("=" * 80)
print("PDF ANALYSIS: CHAU_VAN_LEN_AC.pdf")
print("=" * 80)

try:
    with open(pdf_path, 'rb') as pdf_file:
        reader = PyPDF2.PdfReader(pdf_file)
        
        # Basic info
        print(f"\n📄 BASIC INFO:")
        print(f"   Total pages: {len(reader.pages)}")
        print(f"   PDF version: {reader.metadata.get('/Producer', 'Unknown') if reader.metadata else 'Unknown'}")
        
        # Extract text from all pages
        full_text = ""
        for i, page in enumerate(reader.pages):
            page_text = page.extract_text()
            full_text += page_text
            print(f"\n📖 PAGE {i+1}:")
            print(f"   Characters: {len(page_text)}")
            print(f"   Lines: {len(page_text.splitlines())}")
            
            # Preview first 300 chars
            preview = page_text[:300].replace('\n', ' ').strip()
            print(f"   Preview: {preview}...")
        
        print(f"\n" + "=" * 80)
        print(f"📊 FULL TEXT ANALYSIS:")
        print(f"=" * 80)
        
        print(f"\n✓ Total characters: {len(full_text)}")
        print(f"✓ Total lines: {len(full_text.splitlines())}")
        print(f"✓ Word count: {len(full_text.split())}")
        
        # Check for Vietnamese characters
        vietnamese_chars = re.findall(r'[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]', full_text.lower())
        print(f"✓ Vietnamese chars: {len(vietnamese_chars)}")
        
        # Extract candidate info patterns
        print(f"\n" + "=" * 80)
        print(f"🔍 CANDIDATE INFO EXTRACTION:")
        print(f"=" * 80)
        
        # Name patterns
        name_patterns = [
            r'Họ và tên[:\s]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]+)',
            r'Tên[:\s]+([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]+)',
            r'^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]+)$',
        ]
        
        names_found = []
        for pattern in name_patterns:
            matches = re.findall(pattern, full_text, re.MULTILINE)
            names_found.extend(matches)
        
        print(f"\n✓ Potential names found: {len(names_found)}")
        for name in names_found[:5]:
            print(f"   - {name}")
        
        # Email patterns
        email_pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
        emails = re.findall(email_pattern, full_text)
        print(f"\n✓ Emails found: {len(emails)}")
        for email in emails[:3]:
            print(f"   - {email}")
        
        # Phone patterns
        phone_patterns = [
            r'(?:0|\+84)[0-9]{9,10}',
            r'\d{3}[-.\s]?\d{3}[-.\s]?\d{4}',
        ]
        phones = []
        for pattern in phone_patterns:
            phones.extend(re.findall(pattern, full_text))
        
        print(f"\n✓ Phone numbers found: {len(phones)}")
        for phone in phones[:3]:
            print(f"   - {phone}")
        
        # Full text preview
        print(f"\n" + "=" * 80)
        print(f"📝 FULL TEXT CONTENT:")
        print(f"=" * 80)
        print(full_text[:1500])
        print("\n...")
        print(full_text[-500:])
        
        # Validation check (mimic system logic)
        print(f"\n" + "=" * 80)
        print(f"✅ VALIDATION CHECK:")
        print(f"=" * 80)
        
        # Min 10 chars
        passes_min_chars = len(full_text) >= 10
        print(f"✓ Min 10 chars: {'PASS' if passes_min_chars else 'FAIL'} ({len(full_text)} chars)")
        
        # Min 3 words
        word_count = len(full_text.split())
        passes_min_words = word_count >= 3
        print(f"✓ Min 3 words: {'PASS' if passes_min_words else 'FAIL'} ({word_count} words)")
        
        # Has Vietnamese or English chars
        has_text = len(re.findall(r'[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]', full_text)) > 0
        print(f"✓ Has readable text: {'PASS' if has_text else 'FAIL'}")
        
        # Extract candidate info
        has_name = len(names_found) > 0
        has_email = len(emails) > 0
        has_phone = len(phones) > 0
        
        print(f"✓ Has name: {'PASS' if has_name else 'FAIL'}")
        print(f"✓ Has email: {'PASS' if has_email else 'FAIL'}")
        print(f"✓ Has phone: {'PASS' if has_phone else 'FAIL'}")
        
        all_pass = passes_min_chars and passes_min_words and has_text and (has_name or has_email or has_phone)
        
        print(f"\n" + "=" * 80)
        if all_pass:
            print(f"✅ RESULT: PDF SHOULD BE ACCEPTABLE")
        else:
            print(f"❌ RESULT: PDF WILL BE REJECTED")
            print(f"\n   Reasons:")
            if not passes_min_chars:
                print(f"   - Text too short ({len(full_text)} < 10 chars)")
            if not passes_min_words:
                print(f"   - Too few words ({word_count} < 3 words)")
            if not has_text:
                print(f"   - No readable text found")
            if not (has_name or has_email or has_phone):
                print(f"   - Missing candidate info (name/email/phone)")
        print(f"=" * 80)

except FileNotFoundError:
    print(f"\n❌ ERROR: File not found at {pdf_path}")
    print(f"   Please check the file path.")
except Exception as e:
    print(f"\n❌ ERROR: {type(e).__name__}: {e}")
    print(f"\n   This might be:")
    print(f"   - Image-based PDF (scanned, no text layer)")
    print(f"   - Corrupted PDF")
    print(f"   - Encrypted PDF")
    print(f"\n   If image-based → Needs OCR processing")
