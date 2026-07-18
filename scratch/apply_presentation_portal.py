import os

quarterly_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\QuarterlyDashboard.tsx"
bsc_path = r"d:\Document\SOURCE\email-automator-candidate-flow\src\components\bod-report\BscInteractiveDashboard.tsx"

# 1. Update QuarterlyDashboard.tsx
with open(quarterly_path, "r", encoding="utf-8") as f:
    q_content = f.read()

# Add import
if 'import { createPortal } } from "react-dom";' not in q_content and 'import { createPortal } from "react-dom";' not in q_content:
    q_content = q_content.replace(
        'import { useState, useEffect, useRef } from "react";',
        'import { useState, useEffect, useRef } from "react";\nimport { createPortal } from "react-dom";'
    )

# Wrap presentation mode return block with createPortal
target_q_return = """    return (
      <div className="fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode">"""

# Let's find the closing parenthesis and brace for if (presentationMode)
# In QuarterlyDashboard.tsx:
#   if (presentationMode) {
#     ...
#     return (
#       <div className="...">
#         ...
#       </div>
#     );
#   }
# We can replace the return with:
#     return createPortal(
#       <div className="...">
#         ...
#       </div>,
#       document.body
#     );

target_q_block = """    return (
      <div className="fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode">"""

# Let's search for this block and replace it up to the end of the return statement
# The return statement ends with:
#         {/* TV Timer progress bar */}
#         {tvAutoplay && (
#           <div 
#             className="absolute bottom-0 left-0 h-1.5 bg-blue-500 transition-all"
#             style={{ 
#               width: "100%",
#               animation: "tvTimerBar 12s linear forwards"
#             }}
#           />
#         )}
#       </div>
#     );
#   }

q_end_marker = """        {/* TV Timer progress bar */}
        {tvAutoplay && (
          <div 
            className="absolute bottom-0 left-0 h-1.5 bg-blue-500 transition-all"
            style={{ 
              width: "100%",
              animation: "tvTimerBar 12s linear forwards"
            }}
          />
        )}
      </div>
    );"""

replacement_q_end_marker = """        {/* TV Timer progress bar */}
        {tvAutoplay && (
          <div 
            className="absolute bottom-0 left-0 h-1.5 bg-blue-500 transition-all"
            style={{ 
              width: "100%",
              animation: "tvTimerBar 12s linear forwards"
            }}
          />
        )}
      </div>,
      document.body
    );"""

q_content = q_content.replace("return (\n      <div className=\"fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode\">", "return createPortal(\n      <div className=\"fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode\">")
q_content = q_content.replace(q_end_marker, replacement_q_end_marker)

with open(quarterly_path, "w", encoding="utf-8") as f:
    f.write(q_content)

print("Updated QuarterlyDashboard.tsx presentation mode portal successfully!")


# 2. Update BscInteractiveDashboard.tsx
with open(bsc_path, "r", encoding="utf-8") as f:
    b_content = f.read()

# Add import
if 'import { createPortal }' not in b_content:
    b_content = b_content.replace(
        'import { useState, useEffect, useRef } from "react";',
        'import { useState, useEffect, useRef } from "react";\nimport { createPortal } from "react-dom";'
    )

# Replace the presentation return
b_content = b_content.replace("return (\n      <div className=\"fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode\">", "return createPortal(\n      <div className=\"fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode\">")
# Note that in BscInteractiveDashboard.tsx, the container might have bg-slate-950 instead of bg-slate-955
b_content = b_content.replace("return (\n      <div className=\"fixed inset-0 z-50 bg-slate-955 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode\">".replace("955", "950"), "return createPortal(\n      <div className=\"fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col p-12 overflow-hidden select-none font-sans tv-mode\">")

b_end_marker = """        {/* TV Timer progress bar */}
        {tvAutoplay && (
          <div 
            className="absolute bottom-0 left-0 h-1.5 bg-blue-500 transition-all"
            style={{ 
              width: "100%",
              animation: "tvTimerBar 12s linear forwards"
            }}
          />
        )}
      </div>
    );"""

replacement_b_end_marker = """        {/* TV Timer progress bar */}
        {tvAutoplay && (
          <div 
            className="absolute bottom-0 left-0 h-1.5 bg-blue-500 transition-all"
            style={{ 
              width: "100%",
              animation: "tvTimerBar 12s linear forwards"
            }}
          />
        )}
      </div>,
      document.body
    );"""

b_content = b_content.replace(b_end_marker, replacement_b_end_marker)

with open(bsc_path, "w", encoding="utf-8") as f:
    f.write(b_content)

print("Updated BscInteractiveDashboard.tsx presentation mode portal successfully!")
