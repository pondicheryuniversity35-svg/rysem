# Design Brief: Rysem

## Tone & Purpose
Premium professional desktop file converter—luxury SaaS with refined, purpose-driven aesthetic. Glassmorphism as structural principle, not decoration. Every surface intentional, every interaction smooth.

## Visual Direction
Dark-first experience with electric violet/indigo accents. Frosted glass surfaces over deep charcoal backgrounds. Geometric modern typography. Smooth micro-interactions create sense of precision and care.

## Palette

| Token | OKLCH | Use |
|-------|-------|-----|
| **Primary** | 0.65 0.21 283 | Interactive elements, accents, file category highlights |
| **Accent** | 0.68 0.23 283 | Call-to-actions, active states, conversion buttons |
| **Destructive** | 0.58 0.28 29 | Delete, clear, destructive actions |
| **Background** | 0.11 0 0 | Page background, deep foundation |
| **Card** | 0.145 0.008 291 | Glassmorphic panels, sidebar |
| **Foreground** | 0.96 0 0 | Text, primary content |
| **Muted** | 0.19 0 0 | Secondary text, borders, disabled states |
| **Chart-1 to Chart-5** | Per palette | Data visualization, file type indicators |

## Typography
- **Display**: Bricolage Grotesque (geometric, modern, distinctive)
- **Body**: General Sans (clean, highly legible, professional)
- **Mono**: JetBrains Mono (technical, consistent spacing)

Type scale: 12, 14, 16, 18, 20, 24, 32 (px). Weight: 400 body, 600/700 headings.

## Elevation & Depth
- **Z0**: Background (deep charcoal)
- **Z1**: Card surfaces (frosted glass, border: white/20%, bg: white/10%, blur: 12px)
- **Z2**: Floating elements (toolbars, popovers; elevated shadows)
- **Z3**: Modals, overlays (highest elevation)

Shadow hierarchy: `shadow-glass` for cards, `shadow-glass-elevated` for floating toolbars.

## Structural Zones

| Zone | Treatment | Density |
|------|-----------|---------|
| **Sidebar** | `bg-sidebar`, frosted glass effect, dark card appearance, `border-r` | Compact icons + labels |
| **Main Workspace** | `bg-background`, subtle gradient, canvas for tabs + editor | Medium |
| **Tab Bar** | `bg-card`, `border-b border-border`, light frosted glass, active tab highlighted | Compact |
| **File Editor** | `bg-popover`, scrollable content area, smooth transitions | High |
| **Floating Toolbar** | Glassmorphic panel, `shadow-glass-elevated`, rounded-lg, positioned absolutely | Minimal |
| **Action Buttons** | `bg-accent`, `text-accent-foreground`, smooth hover transitions | Sparse |

## Spacing & Rhythm
- **Gutters**: 16px (sidebar), 24px (main content)
- **Gap between elements**: 12px
- **Card padding**: 16px (compact) to 24px (spacious)
- **Button padding**: 10px 16px (default), 8px 12px (sm)

Breathing room prevents visual clutter; consistent rhythm aids navigation.

## Component Patterns
- **Buttons**: Accent-colored with smooth transition, hover state: opacity + scale
- **Tabs**: Underline highlight on active, smooth color transition
- **Cards**: Glassmorphic with border accent on hover
- **Inputs**: Dark background with subtle border, focus: ring effect
- **File List**: Row-based, hover state highlights row with glass effect
- **Floating Actions**: Persistent, icon-based, glow accent on hover

## Motion & Micro-interactions
- **Fade-in**: 0.3s ease-out (panels, content load)
- **Slide-down**: 0.4s ease-out (dropdowns, toolbars)
- **Float**: 6s ease-in-out infinite (decorative hover states)
- **Scale + Opacity**: Buttons on click/hover (0.95 scale, smooth)
- **Transition default**: `cubic-bezier(0.4, 0, 0.2, 1)` all 0.3s

Choreography: interactions staggered by 50ms for visual harmony.

## Constraints & Differentiation
- **No rainbow palettes**: Violet accent only, neutral greys, red for destructive
- **No flat surfaces**: All cards use frosted glass with backdrop blur
- **Glassmorphism principle**: Semi-transparent layers, backdrop blur, soft borders
- **High contrast text**: Foreground always 0.96 L (near white) on dark backgrounds
- **Signature detail**: Frosted glass panels with white/20% border + 12px blur, soft shadow glow

## Accessibility
- WCAG AA contrast ratio maintained (4.5:1 text minimum)
- Focus states: ring effect visible on all interactive elements
- Keyboard navigation: tab order logical across workspace
- Reduced motion: animations respect `prefers-reduced-motion`

## Export & Token Layer
- **index.css**: OKLCH palette (dark-first), font declarations, glassmorphism utilities (.glass, .glass-sm, .shadow-glass)
- **tailwind.config.js**: Custom shadows (glass, glass-elevated), animations (fade-in, slide-down, float)
- **Responsive**: Mobile-first breakpoints (sm: 640px, md: 768px, lg: 1024px)
