
import re

file_path = r'd:\Document\SOURCE\email-automator-candidate-flow\src\pages\BulkQrPrintingPage.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

def check_balance(text, opener, closer, name):
    stack = []
    in_string = False
    string_char = ''
    escaped = False
    
    lines = text.splitlines()
    
    for row, line in enumerate(lines):
        col = 0
        while col < len(line):
            char = line[col]
            
            # minimal string handling
            if char in ['"', "'", '`'] and not escaped:
                if not in_string:
                    in_string = True
                    string_char = char
                elif char == string_char:
                    in_string = False
            
            if char == '\\' and in_string:
                escaped = not escaped
            else:
                escaped = False
                
            if not in_string:
                if char == opener:
                    stack.append((row + 1, col + 1))
                elif char == closer:
                    if not stack:
                        print(f"Excess '{closer}' at line {row+1}:{col+1}")
                    else:
                        stack.pop()
            
            col += 1
            
    if stack:
        print(f"Unbalanced '{opener}' (missing '{closer}'). Stack: {stack[:3]}...")
    else:
        print(f"'{opener}' and '{closer}' are balanced.")

check_balance(content, '{', '}', 'Braces')
check_balance(content, '(', ')', 'Parens')
check_balance(content, '[', ']', 'Brackets')

# Check quotes simple count (naive)
print(f"Double quotes: {content.count('\"')}")
print(f"Single quotes: {content.count('\'')}")
print(f"Backticks: {content.count('`')}")
