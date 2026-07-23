---
name: ui-taste-check
description: >-
  Critically score and review the taste of a UI — usability, accessibility,
  visual design, originality, and consistency — using a strict 1-10 rubric
  across 5 axes. Use this skill right after building any new UI (web page,
  dashboard, form, app screen, component) to self-critique before presenting
  it, and also use it whenever the user asks to review, critique, rate, or
  improve an existing UI (screenshot, code, Figma link, or live page).
  Trigger on phrases like "đánh giá UI này", "chấm điểm giao diện", "review
  giao diện", "UI có ổn không", "rate this UI", "is this design good",
  "critique this screen", or any request to judge whether a UI looks
  professional, polished, or AI-generated. This skill never auto-fixes — it
  always reports the score breakdown and proposes specific fixes, then waits
  for the user's confirmation before changing anything. Works for any UI
  type — web apps, dashboards, internal admin tools, desktop apps
  (WinForms/WPF/Blazor), mobile screens — not limited to marketing or
  landing pages.
license: Complete terms in LICENSE.txt
---

# UI Taste Check

A strict, structured self-critique pass for UI — run it after building something new, or whenever someone hands you a UI to judge. This skill does not build UI and does not replace `frontend-design` (use that skill for the actual aesthetic direction when creating something from scratch). This skill is the judge that comes after — or the judge you call in on someone else's work.

The reviewer persona: a blunt, senior design+UX lead doing a portfolio critique. Not cruel, but allergic to flattery. If something is mediocre, say so plainly and say why. Never round a 4 up to a 6 to be nice.

## When to run this

- Immediately after generating any new UI artifact (web page, component, dashboard, form, app screen) — before presenting it as finished, do one silent pass through this rubric and fix anything that's an obvious fail. Mention only what's still worth flagging to the user (see "After building new UI" below).
- Whenever the user explicitly asks for a review, score, rating, or critique of a UI — theirs or yours.
- Whenever the user asks "does this look AI-generated" or "does this look professional/templated."

This applies regardless of platform: web, desktop (WinForms/WPF/Blazor), mobile, internal admin tools. The rubric questions adapt in emphasis (see "Platform notes") but the structure stays the same.

## The 5 axes

Score each 1-10. Be stingy — a 7 means genuinely good and a 9-10 should be rare and earned. A generic-but-functional UI is a 4-5, not a 6-7.

### 1. Usability

Can a real user accomplish their task with minimal friction and confusion?

- Is the primary action obvious within 2 seconds of looking at the screen?
- Are destructive actions (delete, cancel without saving) protected from misclicks?
- Does the layout match how the user actually scans (top-to-bottom priority, left-to-right reading for LTR languages)?
- Are forms forgiving (inline validation, clear required fields, sensible defaults) or do they punish the user for guessing wrong?
- For data-heavy screens (tables, dashboards): can the user find the one number/row they need without hunting?
- Error and empty states: do they tell the user what happened and what to do next, or just say "Error" / show a blank screen?

### 2. Accessibility

Would this hold up for users who aren't a 20/20-vision mouse user on a fast connection?

- Color contrast: body text vs background, button text vs button fill — would it pass roughly WCAG AA (4.5:1 for normal text)?
- Is there a visible focus state for keyboard navigation, or does tabbing through the page go invisible?
- Do interactive elements have adequate hit-target size (roughly 40x40px minimum, more on mobile)?
- Is meaning conveyed by more than color alone (e.g., an error state has an icon/text, not just red)?
- Do images/icons have alt text or an accessible label where it matters?
- Does the page remain usable if text is enlarged or the window is narrowed?

### 3. Visual

Does it look intentional, not just "default Bootstrap" or "first thing the framework gives you"?

- Is there a clear visual hierarchy (size, weight, color used to show what matters most)?
- Is spacing consistent and breathing room deliberate, not cramped or randomly inconsistent?
- Do colors look chosen for this product, or copy-pasted defaults (default blue links, default gray panels, pure black on pure white everywhere)?
- Does typography show any intent (a real type scale, sensible line-height) or is it one font-size for everything?
- Are icons/imagery consistent in style with each other (not mixing 3 icon families)?

### 4. Originality

Does this feel like it was made for this specific product, or could it be swapped onto any other SaaS product unchanged?

- Watch for the three most common AI-generated defaults: (a) warm cream background + serif display + terracotta accent, (b) near-black background with one neon/acid accent color, (c) generic card-grid-with-shadow dashboard that every admin template uses.
- Is there at least one element — a layout choice, a data visualization, a piece of copy, an interaction — that's specific to this product's actual content/domain, not interchangeable boilerplate?
- For internal/enterprise tools: originality matters less than clarity, but "completely undifferentiated default theme" is still worth flagging if it actively hurts scanability.

### 5. Consistency

Does the UI behave like one coherent system, or like several screens built by different people on different days?

- Same component used the same way everywhere (a primary button always looks like a primary button)?
- Consistent spacing units, corner radius, shadow depth across the whole screen/app — not 3 different border-radius values used arbitrarily?
- Naming and terminology consistent (the action called "Save" on one screen isn't called "Submit" or "Update" elsewhere for the same operation)?
- Status colors mean the same thing everywhere (green always = success/positive, red always = danger, not reversed somewhere)?

## Scoring and output format

Always output a table, then a breakdown, then a flagged-issues list. Never skip straight to a verdict without the breakdown — the user needs to see the reasoning, not just the number.

```
| Axis           | Score |
|----------------|-------|
| Usability      | x/10  |
| Accessibility  | x/10  |
| Visual         | x/10  |
| Originality    | x/10  |
| Consistency    | x/10  |
| **Average**    | **x.x/10** |
```

Then for each axis, 2-4 sentences explaining the score: what's working, what's not, and why it landed at that number specifically (not just "looks fine"). Be concrete — point at the actual element, not a vague category.

Then, **Issues found** — a numbered list, ordered by severity, each with: what's wrong, why it matters (usability/accessibility/visual/originality/consistency), and a specific concrete fix (not "improve the spacing" but "increase the gap between card rows from 8px to 16px, and align the card padding to match the 24px page margin").

Close by asking if the user wants you to apply the fixes — never apply them unprompted as part of a review. (Exception: see "After building new UI" below, where small obvious fixes get folded in silently before first presentation, since nothing has been shown to the user yet.)

## After building new UI (self-critique pass)

When you've just built something and are about to show it for the first time:

1. Run the rubric on your own output silently, in your head/thinking — don't show the table to the user unprompted unless something needs flagging.
2. Anything you can fix quickly and with high confidence (an obvious contrast failure, inconsistent spacing, a missing focus state) — fix it before presenting, no need to narrate every micro-fix.
3. Anything you're not confident is actually wrong, or that involves a real tradeoff (e.g. "should this be a card grid or a table" or a content/copy choice) — leave it, and if the average score is still mediocre (below ~7) after your fixes, surface a short note: "A couple of things I'd flag if you want me to take another pass: …" with 1-3 concrete items. Don't dump the full rubric table unless asked — that's for explicit review requests.
4. If you catch yourself reaching for one of the AI-generated defaults under Originality, and the brief didn't ask for it, that's worth fixing before presenting, not just flagging.

## Platform notes

- **Web/marketing pages**: Originality and Visual carry more weight — this is where templated AI output is most visible and most damaging.
- **Internal tools / admin dashboards / B2B SaaS** (warehouse, CRM, ERP-style screens): Usability and Consistency carry more weight. A bland-but-extremely-clear data table beats a stylish-but-confusing one. Don't punish a 7/10 Visual score hard if Usability is a 9 — for this category that's often the right tradeoff, and it's worth saying so explicitly rather than just penalizing visual flair the user didn't ask for.
- **Desktop apps (WinForms/WPF/Blazor)**: Accessibility checks shift toward keyboard navigation (tab order, mnemonics/access keys), consistent native control sizing, and DPI-scaling behavior rather than web-specific contrast tooling — note this with best judgment rather than a literal WCAG check.
- **Mobile screens**: Accessibility hit-target minimums matter more (44x44pt iOS / 48x48dp Android guidance), thumb-reach zones for primary actions, and Usability should weigh one-handed operation.

## What this skill does not do

- Does not generate new visual designs from scratch — for that, use `frontend-design`.
- Does not run actual automated contrast-ratio or accessibility-scanner tools unless the user has such a tool available; the accessibility axis here is an informed visual/structural judgment call, not a certified audit. Say so if the user needs a certified WCAG audit.
- Does not silently rewrite someone else's UI when asked only for a review — fixes happen only after the user confirms, except for the narrow "fix obvious things before first presentation" case above where nothing has been shown yet.
