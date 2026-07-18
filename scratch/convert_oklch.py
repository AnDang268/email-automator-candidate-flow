# Quick OKLCH to RGB conversion using standard mathematical equations or python libraries
import math

def oklch_to_rgb(l, c, h_deg):
    h = math.radians(h_deg)
    
    # OKLCH to OKLAB
    a = c * math.cos(h)
    b = c * math.sin(h)
    
    # OKLAB to LMS
    l_ = l + 0.3963377774 * a + 0.2158037573 * b
    m_ = l - 0.1055613458 * a - 0.0638541728 * b
    s_ = l - 0.0894841775 * a - 1.2914855480 * b
    
    # LMS to linear RGB
    l_ = l_ ** 3
    m_ = m_ ** 3
    s_ = s_ ** 3
    
    r_ = +4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_
    g_ = -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_
    b_ = -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_
    
    # Gamma correction
    def gamma(x):
        if x <= 0.0031308:
            return 12.92 * x
        return 1.055 * (x ** (1.0 / 2.4)) - 0.055
        
    r = gamma(max(0, min(1, r_)))
    g = gamma(max(0, min(1, g_)))
    b = gamma(max(0, min(1, b_)))
    
    return int(round(r * 255)), int(round(g * 255)), int(round(b * 255))

colors = {
    "background": (0.985, 0.005, 260),
    "foreground": (0.18, 0.04, 265),
    "surface": (1.0, 0, 0),
    "surface-2": (0.975, 0.008, 260),
    "primary": (0.24, 0.08, 262),
    "gold": (0.75, 0.13, 82),
    "accent": (0.58, 0.11, 250),
    "success": (0.62, 0.16, 155),
    "success-soft": (0.94, 0.05, 155),
    "warning": (0.75, 0.15, 70),
    "warning-soft": (0.96, 0.06, 85),
    "danger": (0.60, 0.20, 25),
    "danger-soft": (0.95, 0.05, 25),
    "border": (0.92, 0.01, 260),
    "border-strong": (0.85, 0.02, 260),
}

print("=== OKLCH to HEX ===")
for name, val in colors.items():
    rgb = oklch_to_rgb(val[0], val[1], val[2])
    hex_code = f"#{rgb[0]:02x}{rgb[1]:02x}{rgb[2]:02x}"
    print(f"{name}: {hex_code} (RGB: {rgb})")
