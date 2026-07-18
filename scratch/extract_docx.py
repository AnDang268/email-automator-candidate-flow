import zipfile
import xml.etree.ElementTree as ET

def docx_to_text(path):
    with zipfile.ZipFile(path) as z:
        xml_content = z.read('word/document.xml')
        root = ET.fromstring(xml_content)
        
        text = []
        for paragraph in root.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p'):
            p_text = []
            for run in paragraph.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}r'):
                for t in run.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t'):
                    if t.text:
                        p_text.append(t.text)
            text.append("".join(p_text))
        return "\n".join(text)

try:
    docx_path = r'D:\Document\SOURCE\email-automator-candidate-flow\docs\Bao_cao_phan_tich_khao_sat_KamiMind.docx'
    txt_path = r'D:\Document\SOURCE\email-automator-candidate-flow\docs\Bao_cao_phan_tich_khao_sat_KamiMind.txt'
    
    text = docx_to_text(docx_path)
    with open(txt_path, 'w', encoding='utf-8') as f:
        f.write(text)
    print(f"Extracted successfully! Length: {len(text)} characters. Saved to {txt_path}")
except Exception as e:
    print(f"Error: {e}")
