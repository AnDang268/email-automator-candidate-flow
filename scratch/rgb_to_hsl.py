def rgb_to_hsl_tailwind(r, g, b):
    r_ = r / 255.0
    g_ = g / 255.0
    b_ = b / 255.0
    
    cmax = max(r_, g_, b_)
    cmin = min(r_, g_, b_)
    diff = cmax - cmin
    
    # Hue
    if diff == 0:
        h = 0
    elif cmax == r_:
        h = (60 * ((g_ - b_) / diff) + 360) % 360
    elif cmax == g_:
        h = (60 * ((b_ - r_) / diff) + 120) % 360
    else:
        h = (60 * ((r_ - g_) / diff) + 240) % 360
        
    # Lightness
    l = (cmax + cmin) / 2.0
    
    # Saturation
    if diff == 0:
        s = 0
    else:
        s = diff / (1.0 - abs(2.0 * l - 1.0))
        
    return round(h), round(s * 100), round(l * 100)

colors_rgb = {
    "background": (248, 250, 254),
    "foreground": (9, 17, 35),
    "surface": (255, 255, 255),
    "surface-2": (244, 247, 252),
    "primary": (8, 28, 68),
    "gold": (215, 165, 63),
    "accent": (67, 126, 185),
    "success": (0, 161, 89),
    "success-soft": (210, 246, 221),
    "warning": (233, 155, 42),
    "warning-soft": (255, 240, 197),
    "danger": (222, 59, 61),
    "danger-soft": (255, 226, 222),
    "border": (225, 229, 235),
    "border-strong": (198, 206, 219),
}

print("=== RGB to HSL Tailwind format ===")
for name, val in colors_rgb.items():
    hsl = rgb_to_hsl_tailwind(val[0], val[1], val[2])
    print(f"--{name}: {hsl[0]} {hsl[1]}% {hsl[2]}%;")
