import os

config_path = r"d:\Document\SOURCE\email-automator-candidate-flow\tailwind.config.ts"

with open(config_path, "r", encoding="utf-8") as f:
    content = f.read()

old_card_block = '''        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },'''

new_card_block = '''        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        surface: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        "surface-2": {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },'''

content = content.replace(old_card_block, new_card_block)

with open(config_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated tailwind.config.ts successfully!")
