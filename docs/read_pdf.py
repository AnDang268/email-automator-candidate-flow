import fitz

pdf_path = "d:\\Document\\SOURCE\\email-automator-candidate-flow\\docs\\misa.vn-Tài liệu Open API tích hợp MISA AMIS KETOAN.pdf"
out_path = "d:\\Document\\SOURCE\\email-automator-candidate-flow\\docs\\extracted_pdf.txt"

try:
    doc = fitz.open(pdf_path)
    text = ""
    for page in doc:
        text += page.get_text() + "\n---PAGE BREAK---\n"
        
    with open(out_path, 'w', encoding='utf-8') as out_file:
        out_file.write(text)
    print("Success")
except Exception as e:
    print(f"Error: {e}")
