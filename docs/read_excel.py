import pandas as pd

file_path = "d:\\Document\\SOURCE\\email-automator-candidate-flow\\docs\\sale_order_Product_Template.xlsx"
out_path = "d:\\Document\\SOURCE\\email-automator-candidate-flow\\docs\\excel_output.txt"
try:
    df = pd.read_excel(file_path, sheet_name=None)
    with open(out_path, 'w', encoding='utf-8') as f:
        for sheet_name, sheet_df in df.items():
            f.write(f"--- Sheet: {sheet_name} ---\n")
            f.write(sheet_df.head(20).to_markdown())
            f.write("\n\n")
    print("Success")
except Exception as e:
    print(f"Error: {e}")
