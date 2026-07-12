# Katis Exam Portal — Design System

## Brand Feel
Academic, credible, modern. A university exam portal — should feel authoritative but clean, not sterile.

## Typography
- Display/Headings: "Poppins" (600/700)
- Body: "Poppins" (400/500)
- Monospace (timer/scores): "JetBrains Mono" style tabular numbers

## Color Palette
- Primary (Navy): #0B2545 — headers, primary buttons, nav
- Primary Deep: #071A33 — gradients, dark sections
- Accent (Gold): #D4A94B — highlights, CTAs, badges, active states
- Success: #1E8E5A (correct / pass)
- Danger: #D14343 (incorrect / fail / timer critical)
- Background: #F7F8FA (light neutral, subtle warm-white)
- Surface/Card: #FFFFFF with soft navy-tinted shadow
- Text primary: #101828, Text secondary: #5B6472

## Layout
- Max content width 1120px, generous padding
- Card-based sections with 16px radius, soft shadow (not overused rounded-everything — sharp header bars contrast rounded cards)
- Asymmetric hero on home page: large title left, exam stats/illustration right
- Sticky top nav: logo "KATIS" wordmark + gold underline accent

## Components
- Buttons: navy solid primary, gold outline secondary, pill-shaped for CTA, rectangular-soft (8px) for utility
- Timer: fixed pill top-right during exam, gold normally, pulses red under 60s
- Question card: numbered badge (gold circle), radio-style options with letter badges (A/B/C/D)
- Progress bar: thin gold bar under nav showing question progress
- Score ring: circular progress (SVG) navy track + gold/green fill showing %

## Motion
- Staggered fade/slide-up on page load for question cards and stat cards (CSS transitions)
- Timer pulse animation when critical
- Smooth transition between questions (fade)

## Anti-patterns avoided
- No purple gradients
- No generic rounded-everything card grid — mix sharp dividers with rounded cards
- No Inter/Space Grotesk — using Poppins throughout
