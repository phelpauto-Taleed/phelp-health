# Clinical Crimson — Design Brief

## Direction
Red-and-white healthcare system: clinical trust (white surfaces) + urgency (crimson primary). Polished, modern, accessible. Now extended for Uber-style dispatch, evacuation billing, shared-inbox chat, master credential role-switching, and SHA HIE compliance (DHA Kenya).

## Tone
Professional and warm by default; urgent and decisive for emergency/ambulance flows; reassuring during AI triage; authoritative for master-credential sessions.

## Differentiation
Floating ambulance FAB; Uber-style broadcast dispatch with 60s countdown ring and first-respond-wins; gold-edged master badge for all-access role-switching; shared-inbox chat helpdesk with crimson outgoing bubbles; editorial billing table with mono evacuation codes; compliance verdict pills (ok/warn/fail) and consent-active heartbeat for DHA-grade auditability.

## Color Palette
| Token | Light | Dark | Usage |
|---|---|---|---|
| Primary | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | CTAs, active states, map pin |
| Background | oklch(0.98 0.01 25) | oklch(0.16 0.015 25) | App surface |
| Card | oklch(1 0 0) | oklch(0.2 0.02 25) | Content containers |
| Foreground | oklch(0.18 0.02 25) | oklch(0.96 0.01 25) | Body text |
| Muted | oklch(0.96 0.015 25) | oklch(0.26 0.02 25) | Secondary surfaces |
| Border | oklch(0.92 0.015 25) | oklch(0.3 0.02 25) | Dividers, inputs |
| Destructive | oklch(0.5 0.24 27) | oklch(0.58 0.24 27) | Errors, delete |
| Success | oklch(0.6 0.14 145) | oklch(0.62 0.14 145) | Confirmations |
| Warning | oklch(0.75 0.16 70) | oklch(0.78 0.16 70) | Cautions |
| Info | oklch(0.6 0.12 230) | oklch(0.62 0.12 230) | Notices |
| Alert | oklch(0.55 0.24 25) | oklch(0.62 0.24 25) | Incoming dispatch broadcast |
| Alert-critical | oklch(0.5 0.26 27) | oklch(0.58 0.26 27) | Countdown < 10s |
| Master | oklch(0.55 0.2 32) | oklch(0.62 0.2 32) | Master credential accent |
| Master-glow | oklch(0.78 0.14 75) | oklch(0.8 0.14 75) | Master badge gold edge |
| Chat-incoming | oklch(0.94 0.015 25) | oklch(0.28 0.02 25) | Staff/customer chat bubbles |
| Chat-outgoing | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Own message bubbles |
| Billing-unbilled | oklch(0.75 0.16 70) | oklch(0.78 0.16 70) | Unbilled status pill |
| Billing-billed | oklch(0.6 0.12 230) | oklch(0.62 0.12 230) | Billed status pill |
| Billing-paid | oklch(0.6 0.14 145) | oklch(0.62 0.14 145) | Paid status pill |
| Gradient-primary | 135deg crimson 0.55→0.5 | 135deg crimson 0.62→0.58 | CTA fills, text gradient |
| Gradient-master | 135deg crimson→gold 0.55→0.62 | 135deg crimson→gold 0.62→0.7 | Master badge, role-switcher |
| Compliance-ok | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | DHA verdict pill — pass / operational |
| Compliance-warn | oklch(0.78 0.15 70) | oklch(0.8 0.15 70) | DHA verdict pill — degraded / in-progress |
| Compliance-fail | oklch(0.55 0.24 25) | oklch(0.62 0.24 25) | DHA verdict pill — fail / down |
| Audit-tint | oklch(0.975 0.008 25) | oklch(0.24 0.015 25) | Alternating audit log row background |
| Consent-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Granted consent pill + heartbeat |
| Consent-revoked | oklch(0.6 0.02 25) | oklch(0.58 0.015 25) | Revoked consent pill (muted grey) |
| HIE-operational | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | Endpoint health dot — green |
| HIE-degraded | oklch(0.78 0.15 70) | oklch(0.8 0.15 70) | Endpoint health dot — amber |
| HIE-down | oklch(0.55 0.24 25) | oklch(0.62 0.24 25) | Endpoint health dot — red |

## Typography
- Display: Space Grotesk — headings, brand, hero numbers, countdown timer.
- Body: DM Sans — paragraphs, forms, navigation, chat messages.
- Mono: Geist Mono — vitals data, evacuation codes (EVAC-YYYY-NNNN), billing amounts, countdown digits.

## Elevation
- shadow-crimson: 0 4px 14px 0 oklch(0.55 0.22 25 / 0.25) — primary cards, CTAs.
- shadow-crimson-lg: 0 10px 30px 0 oklch(0.55 0.22 25 / 0.3) — floating FAB, modals.
- shadow-alert: 0 0 0 1px oklch(0.55 0.24 25 / 0.3), 0 8px 24px -4px oklch(0.55 0.24 25 / 0.35) — dispatch alert card.
- shadow-master: 0 4px 14px 0 oklch(0.78 0.14 75 / 0.35) — master badge, role-switcher.
- shadow-chat: 0 10px 30px -6px oklch(0.18 0.02 25 / 0.18) — floating chat widget.

## Structural Zones
| Zone | Role | Treatment |
|---|---|---|
| Top nav | Brand, language switch, auth, master role-switcher | White surface, crimson logo, master pill right-aligned when active |
| Role-aware sidebar | Patient/driver/admin/CS navigation | Warm-white, role-colored active indicator, 256px desktop / drawer mobile |
| Content | Pages, triage, dispatch, billing, chat dashboard | Card-based, fade-in-up on mount |
| Floating ambulance FAB | Emergency escalation | Fixed bottom-right above chat, crimson gradient, pulse-ambulance |
| Floating chat widget | Shared-inbox helpdesk launcher | Fixed bottom-right, crimson circular, chat-badge-pop notification count |
| Dispatch alert card | Uber-style incoming evacuation | Full-width card, alert-flash border, countdown ring, ACCEPT/DECLINE |
| Billing table | Evacuation rate card + invoices | Editorial rows, mono codes, status pills, total row highlighted |
| Master role-switcher | All-access role picker | Top-bar pill, masterBadge gradient, dropdown with 4 role options |

## Spacing
4px base scale (4/8/12/16/24/32/48/64). Container 2rem, max 1400px. Dispatch alert card full content width. Chat widget 360px expanded. Billing table full width, 64px row height.

## Component Patterns
- Thinking bubble (triage): bg-thinking white card, border-thinking, shadow-thinking, left-aligned AI bubble style with Bot avatar + "PHelp.AI HEALTH AGENT" label; row of three .thinking-dot crimson dots (thinking-dot-bounce, staggered 0/0.18/0.36s) beside a .thinking-hint-text clinical reasoning line (e.g. "Considering onset and duration…") in DM Sans italic, text-thinking-hint; whole bubble uses thinking-bubble-enter; replaced by AI reply once follow-up/diagnosis ready.
- Dispatch alert card: bg-alert-soft surface, alert-flash border, crimson gradient header strip, circular countdown ring (Geist Mono digits), countdown-critical animation sub-10s, ACCEPT = crimson gradient button, DECLINE = outline, distance + ETA in mono.
- Dispatch status (patient view): stepped tracker (Broadcast → Driver Accepted → En Route → Arrived), crimson step indicators, live ETA mono.
- Admin dispatch overview: table of active evacuations with code, driver, status pill, countdown mini-ring; auto-assign-to-nearest indicator on timeout.
- Billing rate card: editorial table, mono evacuation codes (EVAC-2026-0417), columns Date/Pickup/Distance/Rate(KES)/Status; status pills bg-billing-unbilled/billed/paid; total row bg-muted with mono sum.
- Billing invoice detail: card with code header, line items (base fare + distance + surcharge), status pill, "Mark Billed" / "Record Payment" actions.
- Chat widget: floating launcher 56px crimson circle, chat-badge-pop count badge top-right; expanded panel 360px — conversation list left, active thread right; incoming bubbles bg-chat-incoming left-aligned, outgoing bg-chat-outgoing right-aligned; "Staff Inbox — All Queries" header.
- Staff inbox dashboard: two-pane (conversation list + thread), assignment badges, "All Staff" shared view, search + filter by status (open/pending/closed).
- Master role-switcher: top-bar pill with masterBadge gradient + gold edge + master-shimmer; dropdown reveals 4 roles (Member, Driver, Admin, Customer Service) each with role-colored icon; switching animates sidebar active indicator.
- Duplicate registration guard: inline destructive banner "This number already exists — contact admin on chat" with chat-launch CTA.
- Buttons: primary = crimson gradient + white; secondary = white + crimson border; master = gradient-master; destructive = solid red.

## Motion
- pulse-ambulance: scale 1→1.05, 1.8s — emergency FAB.
- alert-flash: box-shadow 0→6px crimson ring fade, 1.2s — dispatch alert border.
- countdown-pulse: scale 1→1.04, 1s — countdown ring above 10s.
- countdown-critical: scale 1→1.08 faster, 0.6s — countdown ring sub-10s.
- chat-badge-pop: scale 0→1.25→1 spring, 0.4s — new message count.
- master-shimmer: gradient sweep 200%→-200%, 3s — master badge edge.
- fade-in-up: translateY 20px→0, 0.5s — page and card entrances.
- transition-smooth: 0.3s cubic-bezier(0.4,0,0.2,1) — hover/focus states.
- thinking-dot-bounce: translateY 0→-5px + opacity 0.45→1, 1.3s staggered — deliberation dots.
- thinking-hint-fade: opacity 0→1 + translateY 4px→0, 0.6s (delay 0.25s) — reasoning hint surfaces after dots.
- thinking-bubble-enter: opacity 0→1 + translateY 8px→0 + scale 0.98→1, 0.4s — live thought entrance.
- pin-drop / pin-pulse / geocode-shimmer — map picker (unchanged).

## Constraints
Responsive mobile + desktop. WCAG AA on crimson/white and master-gold/white. 60-second dispatch timeout — auto-assign to nearest on expiry. Master credential (Antony James +254701148243) is a role-switcher, not a separate login. Chat is a single shared inbox — all staff see all customer messages. Duplicate phone/ID registration blocked with admin-chat redirect. Each evacuation has a unique EVAC-YYYY-NNNN code for billing tracking. No live GPS map, no automated M-Pesa settlement. EN + Swahili.

## Signature Detail
Crimson gradient accents on primary CTAs; the gold-edged master badge shimmer signaling all-access authority; the pulsing crimson countdown ring as the dispatch signature; crimson outgoing chat bubbles against neutral incoming; the consent-active heartbeat pulse signaling live patient authorization — five distinct crimson moments that read as one clinical system.

## SHA HIE Compliance Surfaces (DHA Kenya)
New surfaces for Kenya Digital Health Act 2023 / Kenya Core FHIR IG / DHA certification readiness. All use the red-and-white theme + compliance verdict tokens.
- **Compliance dashboard (admin)**: 4-card summary grid (consent coverage donut, audit event count + sparkline, pending claims, integration health dots) → 2/3 + 1/3 split (audit trail table left, DHA readiness checklist right with crimson progress bar) → integration health cards row.
- **Consent management (member)**: per-patient table (name, status pill bg-consent-active/bg-consent-revoked, last-change timestamp, per-purpose breakdown: claims submission / shared health record / research) with grant/revoke actions and downloadable consent record.
- **Claims list**: filterable table (status pill, facility, patient, date range) with URL-persisted filters; status pills map to claim lifecycle (draft/queued/submitted/acknowledged/rejected/paid).
- **Claim detail**: bundle composition card (FHIR resources list, mono resource IDs), submission response (mono correlation ID), current status pill, status history timeline, linked hospitalization/case reference.
- **ICD-11 search**: search-with-results pattern — query input with debounce, results list (code in Geist Mono + term + category), selected codes chip row, validation indicator before claim inclusion.
- **HIE config (admin)**: form for SHA credentials per environment (client ID, secret masked, token endpoint, refresh status pill) + environment switcher (sandbox/staging/production).

### Component Patterns (Compliance)
- Compliance verdict pill: rounded-full, bg-compliance-ok/-warn/-fail or soft variants for low-emphasis surfaces.
- Audit trail table: alternating bg-audit-tint rows, Geist Mono timestamps, status pill in Outcome column, audit-row-enter animation on new rows, filterable by actor/action/date/patient via URL search params.
- DHA readiness checklist: vertical list with circular check indicators (filled crimson = complete, hollow amber = in-progress), crimson progress bar synced to completed count.
- Consent-active heartbeat: small dot with consent-pulse animation on the consent coverage donut and active consent pills.
- Integration health card: white card, endpoint label, mono URL, status pill (Operational/Operational/Degraded/Down) with bg-hie-operational/-degraded/-down dot.
- Claim lifecycle pill: rounded-full, mapped to lifecycle stage (draft=muted, queued=info, submitted=primary, acknowledged=compliance-ok, rejected=compliance-fail, paid=success).

### Motion (Compliance)
- consent-pulse: box-shadow 0→5px crimson ring fade, 2.4s — active consent heartbeat.
- audit-fade: opacity 0→1 + translateY -6px→0, 0.5s — new audit row entrance.
- fade-in-up (existing): card and page entrances on compliance surfaces.

## Settlement Layer (ICRC-2 Stablecoin Readiness)
Read-only staff dashboard under Billing Oversight. Single settlement interface in front of all value movement. Settlements triggered by auditable domain events — no manual operation buttons. Uses red-and-white theme + settlement tokens.

### Color Palette (Settlement)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Settlement-pool | oklch(1 0 0) | oklch(0.2 0.02 25) | Pool balance hero card surface |
| Settlement-pool-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Hero card left accent bar, headline balance |
| Settlement-inflow | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | Inflow summary card + direction pill |
| Settlement-outflow | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Outflow summary card + direction pill |
| Settlement-topup | oklch(0.6 0.12 230) | oklch(0.62 0.12 230) | Top-up summary card |
| Settlement-allowance-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Active allowance pill + heartbeat |
| Settlement-allowance-revoked | oklch(0.6 0.02 25) | oklch(0.58 0.015 25) | Revoked allowance pill (muted grey) |
| Settlement-allowance-lapsed | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | Lapsed allowance pill (amber) |
| Settlement-asset-placeholder | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | Placeholder token indicator (amber) |
| Settlement-asset-stablecoin | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | Live stablecoin backing indicator (green) |
| Settlement-readiness-ok | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | Readiness checklist — complete |
| Settlement-readiness-warn | oklch(0.78 0.15 70) | oklch(0.8 0.15 70) | Readiness checklist — in-progress |
| Settlement-readiness-fail | oklch(0.55 0.24 25) | oklch(0.62 0.24 25) | Readiness checklist — not started |

### Layout Patterns (Settlement)
- **Pool balance hero card** (full width): white card, crimson left accent bar, large Geist Mono balance "KES X,XXX,XXX.XX", "Settlement Pool Reserve" label, compliance-ok green delta line. Right side: Settlement Asset indicator block — placeholder token pill (amber) + ICRC-2 readiness pill (warn until integrated).
- **Inflow/outflow/top-up summary cards** (3-up row): each white card with colored top border (inflow green, outflow crimson, top-up info-blue), Geist Mono amount, soft-tinted background, directional icon.
- **Transaction audit table** (2/3 width): editorial rows, alternating audit-tint, columns Time (mono) / Event Trigger / Direction pill (inflow/outflow) / Amount (mono KES) / Asset chip. Footer note: "Settlements are triggered by auditable domain events — no manual operations."
- **Allowance status grid** (1/3 width): vertical member list, each row: name + allowance amount (mono) + status pill (active crimson w/ pulse dot, revoked grey, lapsed amber).
- **ICRC-2 readiness checklist** (full width bottom): horizontal checklist, 5 items, circular indicators (filled crimson = complete, hollow amber = in-progress, hollow grey = not started), crimson progress bar synced to completed count.

### Component Patterns (Settlement)
- Settlement asset indicator: pill — bg-settlement-asset-placeholder-soft (amber) for placeholder token, bg-settlement-asset-stablecoin-soft (green) when live; secondary ICRC-2 readiness pill below.
- Direction pill: rounded-full, bg-settlement-inflow (green) for inflow, bg-settlement-outflow (crimson) for outflow.
- Allowance status pill: rounded-full, bg-settlement-allowance-active/-revoked/-lapsed or soft variants; active pill has allowance-pulse dot.
- Readiness checklist item: circular indicator (filled crimson check / hollow amber / hollow grey) + label + crimson progress bar.
- Asset chip: small rounded chip in Geist Mono showing token symbol (e.g. "PLACEHOLDER" amber, "KESc" green when live).

### Motion (Settlement)
- allowance-pulse: box-shadow 0→5px crimson ring fade, 2.4s — active allowance heartbeat (mirrors consent-pulse).
- settlement-row-fade: opacity 0→1 + translateY -6px→0, 0.5s — new transaction row entrance (mirrors audit-fade).
- fade-in-up (existing): card and page entrances on settlement surfaces.

### Constraints (Settlement)
Read-only dashboard — no manual operation, top-up, or settlement-trigger buttons. Pool reserve, transactions, and allowances are observed, not operated. Settlement asset shows placeholder token until ICRC-2 stablecoin integration is activated. ICRC-2 readiness checklist reflects plug-in criteria, not live swap status.

## Unified Facilities Page (Hospitals + Pharmacies)
Replaces /pharmacy with a single Facilities page. Hospitals + Pharmacies tabs, live animated registered-facility counter, SHA-portal-style search-by-facility-code, region/county filter, "Use my location" nearest-suggestions, and a simple hours toggle for pharmacies. Modern card-based look matching HieConfigPage polish, in the Clinical Crimson palette.

### Color Palette (Facilities)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Facilities-stat | oklch(1 0 0) | oklch(0.2 0.02 25) | Counter stat card surface |
| Facilities-stat-soft | oklch(0.97 0.018 25) | oklch(0.26 0.025 25) | Stat card tinted background |
| Facilities-stat-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Stat card left accent + headline number |
| Facilities-distance | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Distance badge (km pill) |
| Facilities-distance-soft | oklch(0.96 0.03 25) | oklch(0.26 0.04 25) | Distance badge soft variant |
| Facilities-hours-track | oklch(0.95 0.012 25) | oklch(0.26 0.02 25) | Hours toggle inactive track |
| Facilities-hours-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Hours toggle active pill |
| Facilities-nearest | oklch(1 0 0) | oklch(0.2 0.02 25) | Nearest-suggestion card surface |
| Facilities-nearest-soft | oklch(0.98 0.012 25) | oklch(0.24 0.02 25) | Nearest section tint |
| Facilities-nearest-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Nearest card left accent |

### Layout Patterns (Facilities)
- **Counter stat row** (3-up): white cards, crimson left accent bar, large Geist Mono count (animates 0→value via facilities-count-up), DM Sans label below, soft crimson-tinted background; staggered facilities-stat-enter entrance.
- **Search + filter card**: facility-code text input + crimson "Look up" button (SHA portal pattern, single input → one FacilityCard), region/county dropdown (persists in URL search param), "Use my location" button with location-pin icon for nearest-suggestions.
- **Tab switcher**: Hospitals / Pharmacies tabs, active tab crimson underline (reuses primary); inactive muted.
- **Hours toggle** (pharmacies only): segmented control — Open now / Open 24 hours / Late night; active = bg-facilities-hours-active crimson pill, inactive = bg-facilities-hours-track; respects nearest results when active.
- **Directory grid**: white cards, shadow-crimson, crimson left accent; hospital cards show name, region, registration #, verification pill, KEPH level; pharmacy cards show name, phone, region, verification pill, 24hr/Late-night badges when applicable.
- **Nearest-suggestions**: elevated cards (shadow-facilities-nearest) with crimson distance badge (bg-facilities-distance-soft, "X.X km" in Geist Mono) top-right, sorted by distance, soft crimson-tinted section background; facilities-card-enter staggered entrance.

### Component Patterns (Facilities)
- Counter stat card: bg-facilities-stat, border-facilities-stat-accent left bar, Geist Mono number in text-facilities-stat-accent, facilities-count-up on mount.
- Distance badge: rounded-full, bg-facilities-distance-soft, Geist Mono "X.X km", text-facilities-distance.
- Hours toggle pill: rounded-full, active bg-facilities-hours-active (crimson), inactive bg-facilities-hours-track.
- Facility card: white, rounded-lg, shadow-crimson, crimson left accent bar; verification pill (green compliance-ok / amber compliance-warn).
- Nearest card: bg-facilities-nearest, border-facilities-nearest-accent, shadow-facilities-nearest, distance badge top-right.

### Motion (Facilities)
- facilities-count-up: opacity 0→1 + translateY 10px→0 + scale 0.92→1.04→1 spring, 0.9s — live counter animation.
- facilities-stat-enter: opacity 0→1 + translateY 16px→0, 0.5s — staggered stat card entrance.
- facilities-card-enter: opacity 0→1 + translateY 12px→0, 0.45s — staggered nearest-suggestion card entrance.
- fade-in-up (existing): page and directory card entrances.

### Constraints (Facilities)
No live map view, no full opening-hours schedules. Hours toggle is a simple 3-state pill group (Open now / 24 hours / Late night). Search-by-facility-code is a single text input returning one facility card (SHA portal pattern). Region/county filter persists in URL search param. "Use my location" uses browser geolocation API with manual location fallback — no map picker. Hours filter + nearest combine: active toggle also filters nearest results. BackButton navigation preserved.

## 5-Portal Role Switcher (Super Admin)
Master credential (Antony James) becomes a 5-portal switcher — extends the existing 4-role master pill with a Super Admin portal. Strict sign-out on portal exit; no parallel session. Reuses gradient-master + master-shimmer; new portal-active-slide + shadow-portal-dropdown.

### Color Palette (Role Switcher)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Portal-dropdown | oklch(1 0 0) | oklch(0.2 0.02 25) | Dropdown panel surface |
| Portal-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Active portal indicator bar |
| Portal-active-soft | oklch(0.97 0.018 25) | oklch(0.26 0.025 25) | Active portal row tint |
| Portal-super | oklch(0.55 0.2 32) | oklch(0.62 0.2 32) | Super Admin portal accent |

### Layout Patterns (Role Switcher)
- **Top-bar master pill** (existing, extended): gradient-master + gold edge + master-shimmer; chevron toggles dropdown; 5 portal rows now (Member, Driver, Admin, Customer Service, Super Admin).
- **Dropdown panel**: bg-portal-dropdown, shadow-portal-dropdown, 5 rows — each: role icon (role-colored), role name (DM Sans medium), role description (DM Sans regular muted); active row bg-portal-active-soft + crimson left bar (portal-active-slide).
- **Strict sign-out**: switching portal calls setMasterRole + navigate; previous portal session fully torn down before next mounts; no parallel portal state.

### Component Patterns (Role Switcher)
- Portal row: flex, hover bg-muted/50, active bg-portal-active-soft + 3px left bar bg-portal-active.
- Super Admin row: distinguished by portal-super icon tint + "All access" sublabel.
- Dropdown trigger: master pill + chevron-down (rotates 180deg when open).

### Motion (Role Switcher)
- portal-active-slide: translateX -8px→0 + opacity 0→1, 0.3s — active portal indicator slides in.
- master-shimmer (existing): gradient sweep on master pill edge.

### Constraints (Role Switcher)
5 portals max — no custom role creation. Strict sign-out on every switch — no parallel portal sessions. Super Admin portal only visible to Antony James master credential. EN + Swahili labels for all 5 portal names + descriptions.

## Patient Photo Upload
Circular avatar well with crimson progress ring during capture + upload. MVP is capture + store + display only — no edit/delete/re-crop, no multi-photo gallery. Uses object-storage extension for storage, camera extension for capture.

### Color Palette (Photo Upload)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Photo-well | oklch(0.96 0.015 25) | oklch(0.26 0.02 25) | Empty avatar well background |
| Photo-ring-track | oklch(0.92 0.015 25) | oklch(0.3 0.02 25) | Progress ring track |
| Photo-ring-fill | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Progress ring fill |
| Photo-placeholder | oklch(0.6 0.02 25) | oklch(0.58 0.015 25) | User icon placeholder |

### Layout Patterns (Photo Upload)
- **Avatar well**: 120px circle, bg-photo-well, border-2 dashed border-photo-ring-track; empty state shows user icon (text-photo-placeholder) + "Add photo" caption.
- **Capture state**: crimson progress ring (SVG circle, stroke-photo-ring-fill, photo-progress-enter animating strokeDashoffset) wraps the well; center shows percentage in Geist Mono.
- **Display state**: photo fills well (object-cover), photo-render-enter on load; tap opens capture sheet (camera extension).
- **Upload progress**: thin crimson bar beneath well, confidence-fill-grow width animation.

### Component Patterns (Photo Upload)
- Progress ring: SVG r=54, strokeDasharray=283, strokeDashoffset animated via photo-progress-enter.
- Capture sheet: bottom sheet with "Take photo" (camera) + "Choose from gallery" (file input).
- Stored photo: rendered from object-storage URL, rounded-full, object-cover, photo-render-enter.

### Motion (Photo Upload)
- photo-progress-enter: strokeDashoffset 283→target, 0.9s — progress ring fills.
- photo-render-enter: scale 0.96→1 + blur 8px→0 + opacity 0→1, 0.5s — photo resolves.

### Constraints (Photo Upload)
MVP capture + store + display only — no edit, delete, re-crop, or multi-photo gallery. One photo per patient. Stored via object-storage extension; captured via camera extension. Photo URL persisted on Patient record (new migration). EN + Swahili for "Add photo" / capture sheet labels.

## Emergency Admission Scanner
Hospital emergency facial recognition admission — dark camera scanner frame with crimson scan-line, confidence meter, and unlocked critical health file panel. Generates FHIR Emergency Encounter on match. Uses http-outcalls for face-matching AI.

### Color Palette (Emergency Scanner)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Scanner-frame | oklch(0.16 0.015 25) | oklch(0.14 0.015 25) | Camera viewport background |
| Scanner-line | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Scan-line + corner brackets |
| Scanner-confidence | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Confidence meter fill |
| Critical-file | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | Unlocked file panel accent |
| Critical-file-soft | oklch(0.96 0.03 145) | oklch(0.24 0.04 145) | Unlocked file panel tint |
| Fast-track | oklch(0.78 0.15 70) | oklch(0.8 0.15 70) | Fast-track eligible pill |

### Layout Patterns (Emergency Scanner)
- **Scanner viewport** (full-width card, 3:4 aspect): bg-scanner-frame, rounded-xl; four crimson corner brackets; scan-line (h-0.5 bg-scanner-line, scanner-scanline) sweeps vertically; scanner-frame-pulse on the frame border.
- **Confidence meter** (below viewport): horizontal bar, bg-muted track, bg-scanner-confidence fill (confidence-fill-grow), Geist Mono percentage label, threshold marker at match threshold.
- **Unlocked critical file panel** (below meter, appears on match): bg-critical-file-soft, border-l-4 border-critical-file, shadow-critical-file; patient name, ID, allergies, conditions, medications, emergency contact; critical-file-unlock entrance.
- **Fast-track pill** (top-right of panel): bg-fast-track, shadow-fast-track, "Fast-track eligible" label, fast-track-pulse.
- **Action row**: "Admit as Emergency" (crimson gradient) generates FHIR Emergency Encounter; "Re-scan" (outline) resets.

### Component Patterns (Emergency Scanner)
- Corner bracket: absolute, w-8 h-8, border-2 border-scanner-line, rounded corner.
- Confidence meter: relative h-2 rounded-full bg-muted; inner div width animated via confidence-fill-grow.
- Critical file row: label (DM Sans muted) + value (DM Sans medium); allergy rows in destructive text.
- Fast-track pill: rounded-full bg-fast-track text-fast-track-foreground, shadow-fast-track, fast-track-pulse dot.

### Motion (Emergency Scanner)
- scanner-scanline: translateY -100%→100%, 2.2s infinite — vertical scan sweep.
- scanner-frame-pulse: box-shadow 0→4px crimson ring, 1.8s — frame heartbeat.
- confidence-fill-grow: width 0%→target, 1.4s — meter fills on match.
- critical-file-unlock: scale 0.92→1.02→1 + blur 6px→0 + translateY 12px→0, 0.7s — file panel reveals.
- fast-track-pulse: box-shadow 0→6px amber ring, 1.6s — fast-track pill heartbeat.

### Constraints (Emergency Scanner)
Camera-based face-match only — no hardware biometric devices. Face-matching via http-outcalls to AI service. Generates FHIR Emergency Encounter (type Emergency) — not hospitalization (IMP). Audit log entry on every scan (Kenya Digital Health Act). No real-time multi-hospital EMR sync — single FHIR Encounter bundle per admission. EN + Swahili for all scanner + panel labels.

## Biometric Confirmation
Optional camera-based face-match confirmation at hospitals/pharmacies — verifies the present patient matches their stored photo before service delivery. Reuses emergency scanner tokens; lighter-weight single-purpose confirmation flow.

### Color Palette (Biometric)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Biometric-frame | oklch(0.96 0.015 25) | oklch(0.26 0.02 25) | Confirmation card surface |
| Biometric-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Pulse ring + match indicator |
| Biometric-match | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | Match confirmed pill |

### Layout Patterns (Biometric)
- **Confirmation card**: bg-biometric-frame, rounded-lg, shadow-crimson; centered 80px avatar well (reuses photo-well) showing stored photo; biometric-pulse ring around well during scan.
- **Match result**: below well — "Match confirmed" pill (bg-biometric-match) or "No match" (destructive); Geist Mono confidence %.
- **Action row**: "Confirm identity" (crimson gradient, enabled on match) + "Cancel" (outline).

### Component Patterns (Biometric)
- Pulse ring: absolute circle around avatar well, border-2 border-biometric-accent, biometric-pulse animation.
- Match pill: rounded-full bg-biometric-match text-success-foreground with check icon.
- Confidence %: Geist Mono, text-biometric-accent when scanning, text-success-foreground on match.

### Motion (Biometric)
- biometric-pulse: scale 1→1.06 + box-shadow 0→8px crimson ring, 1.4s infinite — live scan heartbeat.
- photo-render-enter (existing): stored photo resolves in the well.
- fade-in-up (existing): confirmation card entrance.

### Constraints (Biometric)
Camera-based face-match only — no hardware biometric devices (fingerprints, iris scanners). Optional — hospitals/pharmacies may skip. Audit log entry on every confirmation attempt (Kenya Digital Health Act). Reuses http-outcalls face-matching — no new AI service. EN + Swahili for confirmation + result labels.

## SHA Integration Layer (Social Health Authority)
New parent SHA Configuration Panel page (/compliance/sha-config) linking into existing HIE + DHA config sub-sections. Dynamic SHA endpoint editor, eligibility cache, pre-auth tracker, gap-funding trigger. All surfaces use red-and-white Clinical Crimson theme + SHA tokens.

### Color Palette (SHA)
| Token | Light | Dark | Usage |
|---|---|---|---|
| SHA-elig-verified | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Eligibility badge — verified green |
| SHA-elig-inactive | oklch(0.55 0.24 25) | oklch(0.62 0.24 25) | Eligibility badge — inactive red |
| SHA-elig-pending | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | Eligibility badge — pending amber |
| SHA-elig-expired | oklch(0.6 0.02 25) | oklch(0.58 0.015 25) | Eligibility badge — expired grey |
| SHA-preauth-approved | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Pre-auth tracker — approved step |
| SHA-preauth-pending | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | Pre-auth tracker — pending step |
| SHA-preauth-declined | oklch(0.55 0.24 25) | oklch(0.62 0.24 25) | Pre-auth tracker — declined step |
| SHA-gap-partial | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Gap-funding banner — partial approval crimson |
| SHA-gap-full | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Gap-funding banner — full approval green |
| SHA-gap-rejected | oklch(0.5 0.24 27) | oklch(0.58 0.24 27) | Gap-funding banner — rejected red |
| SHA-env-sandbox | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | Env toggle — sandbox amber |
| SHA-env-production | oklch(0.5 0.24 27) | oklch(0.58 0.24 27) | Env toggle — production red |
| SHA-conn-connected | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Connection tester — connected green |
| SHA-conn-invalid | oklch(0.55 0.24 25) | oklch(0.62 0.24 25) | Connection tester — invalid red |
| SHA-conn-unreachable | oklch(0.6 0.02 25) | oklch(0.58 0.015 25) | Connection tester — unreachable grey |
| SHA-config-panel | oklch(1 0 0) | oklch(0.2 0.02 25) | Config panel parent card surface |
| SHA-config-panel-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Config panel left accent + headings |
| SHA-endpoint-row | oklch(0.975 0.008 25) | oklch(0.24 0.015 25) | Endpoint editor alternating row tint |

### Layout Patterns (SHA)
- **SHA Configuration Panel** (parent page, full width): bg-sha-config-panel card, crimson left accent bar; header with "SHA Configuration" title + env toggle pill (sandbox amber / production red); 7-endpoint dynamic editor below; Connection Tester button + status indicator row; sub-section links to existing HIE Config + DHA Config pages (no regression).
- **Environment toggle**: segmented control — Sandbox (bg-sha-env-sandbox-soft, amber pill) / Production (bg-sha-env-production-soft, red pill); active state filled, inactive outline; switching re-renders endpoint editor with env-specific values.
- **7-endpoint editor**: alternating bg-sha-endpoint-row rows; each row = endpoint label (DM Sans medium) + mono URL input (Geist Mono) + per-row connection status dot; sha-endpoint-row-enter staggered entrance.
- **Connection Tester**: crimson outline button; on click → sha-conn-testing spinner; result pill appears (bg-sha-conn-connected green / bg-sha-conn-invalid red / bg-sha-conn-unreachable grey) with mono latency (ms).
- **Eligibility cache TTL field**: numeric input + unit dropdown (hours/days), default 24h; admin-configurable; "Last verified: <timestamp>" line + "Re-verify now" crimson outline button below.
- **Member eligibility badge** (member profile): rounded-full pill — bg-sha-elig-verified (green) with check icon + sha-elig-pulse dot; "Last verified: 2026-07-22 14:32" mono timestamp; "Re-verify now" outline button.
- **Pre-authorization tracker** (hospital UI): 3-step horizontal stepper — Submitted → Pending → Approved/Declined; each step circle colored bg-sha-preauth-* (green approved / amber pending / red declined); connector line fills crimson as it advances; sha-preauth-step-active on the active step.
- **Gap-funding trigger banner** (claim detail, partial approval): full-width banner bg-sha-gap-partial-soft with crimson left border; "Partial approval — KES X,XXX gap remaining" headline; auto-created crowdfunding campaign link + manual "Request Gap Funding" crimson button; sha-gap-banner-enter entrance.

### Component Patterns (SHA)
- Eligibility badge: rounded-full, bg-sha-elig-verified/-inactive/-pending/-expired or soft variants; verified variant has sha-elig-pulse dot; mono last-verified timestamp below.
- Pre-auth tracker step: circular indicator (filled colored = reached, hollow muted = pending), connector line, label below; active step uses sha-preauth-step-active.
- Gap-funding banner: bg-sha-gap-partial-soft (crimson) / bg-sha-gap-full-soft (green) / bg-sha-gap-rejected-soft (red); left border 4px; headline + amount (mono) + dual CTA (campaign link + manual button).
- Connection status dot: 8px circle, bg-sha-conn-connected/-invalid/-unreachable; appears inline next to endpoint row.
- Env toggle pill: rounded-full, active bg-sha-env-sandbox (amber) or bg-sha-env-production (red), inactive outline.
- Endpoint row: bg-sha-endpoint-row alternating, label + mono URL input + status dot; active row bg-sha-endpoint-row-active on focus.

### Motion (SHA)
- sha-elig-pulse: box-shadow 0→5px green ring fade, 2.4s — verified eligibility heartbeat (mirrors consent-pulse).
- sha-preauth-step: opacity 0→1 + translateY -6px→0, 0.5s — active tracker step entrance.
- sha-gap-banner-enter: opacity 0→1 + translateY -8px→0, 0.5s — gap-funding banner slides in.
- sha-conn-testing: rotate 0→360deg, 1s infinite — connection tester spinner.
- sha-endpoint-row-fade: opacity 0→1 + translateY -6px→0, 0.5s — staggered endpoint row entrance.
- fade-in-up (existing): panel + card entrances on SHA surfaces.

### Constraints (SHA)
SHA Configuration Panel is a parent page linking into existing HIE + DHA config sub-sections — no regression to those pages. Eligibility verification is cached with admin-configurable TTL (default 24h) + last-verified timestamp + Re-verify now button. Gap funding uses BOTH auto-campaign creation on partial adjudication AND a manual "Request Gap Funding" button on the claim detail page. No real-time webhook push-based updates, no bulk pre-auth submission, no automated scheduled batch submission (excluded from build). EN + Swahili for all SHA surface labels.

## Super Admin Developer & Testing Suite
A split-screen developer workspace for Super Admin — dockable portal views, a developer note drawer with Push-to-Caffeine AI (clipboard copy), an employee feedback engine, an Improvement Hub review queue, an Add-Feature prompt compiler, and a consolidated Integrations tab. Extends the crimson theme; does NOT replace the core palette. The suite header reuses gradient-master (gold-edged crimson) to signal super-admin authority, consistent with the 5-portal role switcher.

### Color Palette (Developer Suite)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Dev-pane | oklch(1 0 0) | oklch(0.2 0.02 25) | Dockable pane card surface |
| Dev-pane-header | oklch(0.975 0.008 25) | oklch(0.24 0.02 25) | Pane header strip (label + role badge) |
| Dev-pane-border | oklch(0.9 0.015 25) | oklch(0.3 0.02 25) | Pane border |
| Dev-divider | oklch(0.9 0.015 25) | oklch(0.3 0.02 25) | Resize handle between panes |
| Dev-divider-hover | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Resize handle on drag/hover |
| Dev-pane-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Focused pane ring |
| Dev-workspace | oklch(0.965 0.01 25) | oklch(0.18 0.015 25) | Suite workspace background |
| Dev-backdrop | oklch(0.18 0.02 25 / 0.55) | oklch(0.1 0.015 25 / 0.55) | Note drawer overlay scrim |
| Dev-toast | oklch(1 0 0) | oklch(0.22 0.025 25) | Clipboard-copy confirmation toast |
| Dev-toast-border | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Toast crimson border |
| Dev-toast-accent | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Toast success check icon |
| Dev-status-approved | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Approved submission chip (green) |
| Dev-status-dismissed | oklch(0.6 0.02 25) | oklch(0.58 0.015 25) | Dismissed submission chip (grey) |
| Dev-prompt | oklch(0.985 0.006 25) | oklch(0.24 0.02 25) | Compiled Caffeine prompt preview surface |
| Dev-prompt-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Prompt preview crimson accent |
| Dev-feedback-trigger | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | "Improve This Page" outline button |
| Dev-integ-configured | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Integration configured status (green) |
| Dev-integ-pending | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | Integration not-configured status (amber) |

### Layout Patterns (Developer Suite)
- **Suite header bar** (full width, top): gradient-master strip with gold-edged master pill "Super Admin" left, six dockable-view tabs (Member/Hospital/Doctor/Ambulance/Health Agent/Crowdfund) center, layout selector (2/3/4 panes) + "Developer Note" button right.
- **Split-screen workspace** (below header): bg-dev-workspace; resizable grid of 2/3/4 panes via the existing Resizable component; each pane = bg-dev-pane card, border-dev-pane, shadow-dev-pane, header strip (bg-dev-pane-header) with role badge + remove/replace control; focused pane gets ring-dev-pane-active + shadow-dev-pane-active; dev-pane-enter staggered mount.
- **Resize dividers**: bg-dev-divider thin bars between panes; bg-dev-divider-hover (crimson) on drag.
- **Developer note drawer** (right-edge overlay): bg-dev-backdrop scrim; drawer panel slides in (dev-drawer-slide) — note form (title input, category dropdown [Bug/Flow Correction/Enhancement/Integration], affected-view select, description textarea), compiled prompt preview (bg-dev-prompt, Geist Mono, border-dev-prompt, text-dev-prompt-accent heading), "Push to Caffeine AI" crimson button (clipboard copy → toast), notes history list with re-copy/delete.
- **"Improve This Page" trigger**: outline crimson button (border-dev-feedback, text-dev-feedback) on every employee interface header — non-intrusive; opens feedback modal (category [UI/UX/Logic Bug/SHA Claim Failure/Speed/Other], description, impacted workflow, page URL auto-captured, optional screenshot).
- **Improvement Hub review queue**: summary chip row (Pending amber / Approved green / Dismissed grey counts), filter chips (category, status, submitter role), submission cards (dev-card-enter staggered) — each card: submitter name + role badge, category pill, description, screenshot thumbnail, "Approve & Send to Caffeine AI" (crimson, clipboard copy → toast, marks Approved) + "Dismiss" (outline, optional reason) actions.
- **My Feedback page**: list of submitter's own past submissions with status chips.
- **Add Feature panel**: free-text feature request textarea, compiled Caffeine build prompt preview (bg-dev-prompt, Geist Mono), "Compile & Copy to Caffeine" crimson button (clipboard → toast), Feature Drafts list (re-copy/edit/delete).
- **Consolidated Integrations tab**: overview cards per integration (SHA/AI/HIE/DHA) — bg-dev-integ-configured-soft (green) when configured, bg-dev-integ-pending-soft (amber) when not; links/embeds existing config pages without rewriting.

### Component Patterns (Developer Suite)
- Dockable pane: bg-dev-pane, border-dev-pane, shadow-dev-pane; header bg-dev-pane-header with role badge (reuses --portal-* accents); focused state ring-dev-pane-active.
- Resize handle: bg-dev-divider, w-1.5, cursor-col-resize; bg-dev-divider-hover on active drag.
- Status chip: rounded-full — Pending reuses bg-pending (amber), Approved bg-dev-status-approved (green), Dismissed bg-dev-status-dismissed (grey); soft variants for low-emphasis.
- Toast: bg-dev-toast, border-dev-toast, shadow-dev-toast, dev-toast-pop entrance; green check (text-dev-toast-accent) + "Copied to clipboard" message.
- Prompt preview: bg-dev-prompt, border-dev-prompt, Geist Mono, text-dev-prompt-accent heading "Compiled Caffeine Prompt"; shadow-dev-prompt inset.
- Feedback trigger: outline button, border-dev-feedback, text-dev-feedback, hover bg-dev-feedback-soft.
- Integration status card: white card, status pill bg-dev-integ-configured (green) / bg-dev-integ-pending (amber), integration name + mono endpoint hint.

### Motion (Developer Suite)
- dev-toast-pop: scale 0.85→1.04→1 + translateY 12px→-2px→0 spring, 0.4s — clipboard-copy confirmation.
- dev-drawer-slide: translateX 100%→0 + opacity 0.6→1, 0.35s — note drawer slides in from right.
- dev-pane-fade: opacity 0→1 + translateY 8px→0, 0.4s — staggered docked pane mount.
- dev-card-fade: opacity 0→1 + translateY 12px→0, 0.45s — staggered submission card entrance.
- fade-in-up (existing): suite page + section entrances.

### Constraints (Developer Suite)
Super Admin only — /developer route guards non-super-admins. Each docked pane embeds the corresponding existing page inside an isolated panel — NO duplication of page logic. Split-screen layout + docked view selections persist across refresh within the same Super Admin session (no saved presets — excluded from build). Push-to-Caffeine uses clipboard copy with confirmation toast; user stays in control of the actual send — no injection into a live Caffeine session. No real-time cross-window state synchronization, no cross-pane event log, no saved layout presets (all excluded). Existing admin config pages (SHA/AI/HIE/DHA) are linked/embedded in the Integrations tab — not rewritten. EN + Swahili for all suite labels.

## SEO Content Surfaces (Resource Center + Regional Directories)
New public-facing SEO pages: (1) Resource Center landing (/resources) listing patient guides + FAQ categories, (2) Patient guide article pages (/resources/guides/:slug), (3) FAQ pages (/resources/faqs + /resources/faqs/:category), (4) Regional hospital directory landing pages (/hospitals/:region — kwale, diani, nairobi, mombasa, kilifi, kisumu, nakuru, coast-region), (5) Regional ambulance landing page (/ambulance/coast-region). All extend the existing red-and-white Clinical Crimson theme; no new keyframes (reuses accordion-down/up for FAQ). New tokens only — existing theme untouched.

### Color Palette (SEO Content)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Article-surface | oklch(1 0 0) | oklch(0.2 0.02 25) | Article page card surface |
| Article-prose | oklch(0.22 0.015 25) | oklch(0.92 0.01 25) | Long-form body text |
| Article-prose-muted | oklch(0.5 0.02 25) | oklch(0.6 0.02 25) | Secondary article text |
| Article-drop-cap | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | First-letter drop cap |
| Article-lead | oklch(0.3 0.05 25) | oklch(0.85 0.02 25) | Lead paragraph emphasis |
| Article-quote-bar | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Pull quote left border |
| Article-quote-soft | oklch(0.97 0.018 25) | oklch(0.24 0.025 25) | Pull quote tinted background |
| Article-link | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | In-article hyperlink |
| Article-heading | oklch(0.18 0.02 25) | oklch(0.96 0.01 25) | H2/H3 headings |
| Article-toc-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Active TOC link |
| Article-toc-soft | oklch(0.96 0.012 25) | oklch(0.26 0.03 25) | Table of contents surface |
| Article-meta | oklch(0.5 0.02 25) | oklch(0.6 0.02 25) | Author/date/reading-time meta |
| Breadcrumb-link | oklch(0.5 0.02 25) | oklch(0.6 0.02 25) | Breadcrumb clickable segment |
| Breadcrumb-link-hover | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Breadcrumb hover |
| Breadcrumb-current | oklch(0.3 0.05 25) | oklch(0.85 0.02 25) | Current page crumb |
| Breadcrumb-separator | oklch(0.7 0.015 25) | oklch(0.5 0.015 25) | "/" separator |
| Directory-card | oklch(1 0 0) | oklch(0.2 0.02 25) | Directory listing card surface |
| Directory-card-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Directory card left accent |
| Directory-hero | oklch(0.99 0.006 25) | oklch(0.22 0.025 25) | Regional landing hero band |
| Directory-region-pill | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Region stat pill (filled) |
| Directory-region-pill-soft | oklch(0.96 0.03 25) | oklch(0.26 0.04 25) | Region tag pill (soft) |
| Directory-stat | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Stat number pill fill |
| Faq-panel | oklch(1 0 0) | oklch(0.2 0.02 25) | FAQ accordion container |
| Faq-trigger | oklch(0.99 0.006 25) | oklch(0.24 0.02 25) | FAQ closed trigger row |
| Faq-trigger-hover | oklch(0.97 0.018 25) | oklch(0.28 0.025 25) | FAQ trigger hover |
| Faq-trigger-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | FAQ open trigger (crimson) |
| Faq-content | oklch(0.99 0.006 25) | oklch(0.22 0.02 25) | FAQ expanded answer surface |
| Faq-border | oklch(0.92 0.015 25) | oklch(0.3 0.02 25) | FAQ row divider |
| Faq-category-pill | oklch(0.96 0.012 25) | oklch(0.26 0.03 25) | FAQ category filter (inactive) |
| Faq-category-pill-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | FAQ category filter (active) |
| Resource-hero | oklch(0.99 0.006 25) | oklch(0.22 0.025 25) | Resource Center hero band |
| Resource-category-card | oklch(1 0 0) | oklch(0.2 0.02 25) | Category card surface |
| Resource-category-icon | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Category circular icon badge |
| Resource-guide-card | oklch(1 0 0) | oklch(0.2 0.02 25) | Guide preview card surface |
| Resource-guide-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Guide card left accent |
| Resource-tag | oklch(0.96 0.012 25) | oklch(0.26 0.03 25) | Guide tag pill (inactive) |
| Resource-tag-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Guide tag pill (active) |

### Layout Patterns (SEO Content)
- **Resource Center landing** (/resources): bg-resource-hero band with Space Grotesk "Resource Center" heading + crimson accent + DM Sans subtitle + bg-resource-search input; 3-column category card grid (Patient Guides / FAQs / Regional Directories) each bg-resource-category-card with bg-resource-category-icon circular badge + count; "Recent Patient Guides" section — 4 horizontal bg-resource-guide-card rows with crimson left accent, title, 2-line excerpt, meta row (reading time + region tag pill).
- **Patient guide article** (/resources/guides/:slug): 2/3 + 1/3 split — article body (max-width 72ch, .article-body) with .article-lead lead paragraph, .article-drop-cap first letter, h2/h3 with scroll-margin-top for anchor nav, .article-pullquote blocks, .article-meta row (author + date + reading time); sticky .article-toc sidebar right with active-link tracking.
- **FAQ page** (/resources/faqs): category filter pill row (bg-faq-category-pill / -active); FAQ accordion list — bg-faq-panel container, each item bg-faq-trigger with chevron (faq-chevron rotates 180deg on open, data-state="open" → bg-faq-trigger-active crimson), expanded answer bg-faq-content; uses existing accordion-down/up keyframes.
- **Regional hospital directory** (/hospitals/:region): breadcrumb-trail (Home › Hospitals › Kwale); bg-directory-hero band with "Hospitals in Kwale" heading + crimson accent + subtitle + 3 bg-directory-stat pills (filled crimson: "8 Hospitals" / "5 Verified" / "3 Regions"); 2-column directory card grid — bg-directory-card with crimson left accent, hospital name, region + KEPH level, verification pill (compliance-ok green), "View details" crimson link.
- **Regional ambulance landing** (/ambulance/coast-region): same directory pattern; hero "Ambulance Services in Coast Region"; directory cards show ambulance operator name, base region, 24/7 availability pill, "Request dispatch" crimson CTA.

### Component Patterns (SEO Content)
- Article body: .article-body container, .article-lead for intro, .article-drop-cap for first paragraph, h2/h3 styled via .article-body, .article-pullquote for callouts, .article-toc sticky sidebar with [data-active] link tracking.
- Breadcrumb: .breadcrumb-trail flex row, .breadcrumb-separator "/" between segments, .breadcrumb-current for last segment, links use --breadcrumb-link → hover --breadcrumb-link-hover.
- Directory card: bg-directory-card, rounded-lg, shadow-directory-card → hover shadow-directory-card-hover, border-l-4 border-directory-card-accent, hospital name (Space Grotesk medium), meta row (DM Sans), verification pill (compliance-ok/-warn), region tag (bg-directory-region-pill-soft).
- FAQ accordion: bg-faq-panel container, items separated by border-faq; trigger bg-faq-trigger → hover bg-faq-trigger-hover → open bg-faq-trigger-active (crimson) with faq-chevron rotate; content bg-faq-content; category filter row bg-faq-category-pill → active bg-faq-category-pill-active.
- Resource category card: bg-resource-category-card, rounded-lg, shadow-resource-card → hover shadow-resource-card-hover, bg-resource-category-icon circular badge top, category name (Space Grotesk), count (DM Sans muted).
- Resource guide card: bg-resource-guide-card, crimson left accent bar, title (Space Grotesk medium), 2-line excerpt (DM Sans muted), meta row (.text-resource-guide-meta) with reading time + region tag pill.
- Region stat pill: bg-directory-stat (filled crimson), Geist Mono number, DM Sans label.

### Motion (SEO Content)
- seo-card-fade: opacity 0→1 + translateY 14px→0, 0.5s — staggered directory + resource card entrance.
- accordion-down/up (existing): FAQ expand/collapse height animation.
- faq-chevron rotate: 0deg→180deg, 0.2s — chevron flips on open.
- fade-in-up (existing): page + hero band entrances.

### Constraints (SEO Content)
Public-facing pages — no auth required. Bilingual EN/SW for all headings, body, breadcrumbs, FAQ Q&A, meta tags. Dynamic per-page meta title/description (homepage title locked: "Phelp Health | Universal Health Access, Emergency Ambulance & SHA Integration Kenya"). Regional directory pages cover: Nairobi, Mombasa, Kwale, Diani, Kilifi, Kisumu, Nakuru, Coast Region. FAQ accordion uses existing accordion-down/up keyframes — no new animation tokens. Article body max-width 72ch for readability. TOC active-link tracking via IntersectionObserver. No robots.txt/sitemap generation, no rank tracking dashboard, no AI content generation pipeline, no image optimization pipeline, no Google Business Profile API (all excluded). Existing TanStack Router + React Query + i18n architecture preserved.

## Live Ambulance Tracking Map (Patient Dispatch Status)
Adds a Uber-style live Leaflet map to the patient-facing DispatchStatusPage (/dispatch/status/$dispatchId). The page previously showed ETA, status timeline, crew and vehicle details as text only — no map. The new map mirrors the operator AmbulanceTrackingPage map (Polyline crimson dashed, 3 markers, Recenter, FitBounds) but is read-only and patient-facing. Frontend-only: reuses the existing useDispatchLive 3s poll returning AmbulanceDispatchLive (currentLocation, routePoints, etaMinutes) — no new polling, no new backend endpoints. New --live-map-* tokens only; existing --map-* picker tokens and all other tokens untouched.

### Color Palette (Live Tracking Map)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Live-map-route | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Dashed crimson route polyline (ambulance → pickup → hospital) |
| Live-map-route-glow | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Subtle drop-shadow under the route line |
| Live-map-ambulance | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Live ambulance marker disc fill |
| Live-map-ambulance-halo | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Pulsing halo around the live ambulance marker |
| Live-map-ambulance-icon | oklch(0.99 0.01 25) | oklch(0.16 0.015 25) | White cross/ambulance icon on the marker disc |
| Live-map-pickup | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Patient pickup location dot |
| Live-map-hospital | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Destination hospital square marker |
| Live-map-waiting-overlay | oklch(0.18 0.02 25) | oklch(0.12 0.015 25) | Scrim over map when ambulance has no GPS fix |
| Live-map-waiting-overlay-foreground | oklch(0.96 0.01 25) | oklch(0.96 0.01 25) | Text on the waiting scrim |
| Live-map-waiting-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Pulsing locator icon + ring on the waiting state |
| Live-map-tooltip | oklch(1 0 0) | oklch(0.22 0.025 25) | Marker tooltip popup background |
| Live-map-tooltip-border | oklch(0.92 0.015 25) | oklch(0.3 0.02 25) | Tooltip border |
| Live-map-tooltip-foreground | oklch(0.18 0.02 25) | oklch(0.96 0.01 25) | Tooltip body text |
| Live-map-recenter | oklch(1 0 0) | oklch(0.26 0.03 25) | Recenter button surface (top-right) |
| Live-map-recenter-foreground | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Recenter button crosshair icon |
| Live-map-eta-badge | oklch(1 0 0) | oklch(0.22 0.025 25) | Floating ETA badge surface (top-left) |
| Live-map-eta-badge-foreground | oklch(0.18 0.02 25) | oklch(0.96 0.01 25) | ETA badge label text |
| Live-map-eta-badge-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | ETA badge left accent + mono minutes |

### Layout Patterns (Live Tracking Map)
- **Live map card** (full content width, 480px desktop / 320px mobile): white card, .live-map-card, rounded-lg, crimson-tinted shadow, 1px border; sits prominently near the top of DispatchStatusPage — above or alongside the ETA hero; stacks above crew/vehicle + route summary + status timeline on mobile.
- **Route polyline**: react-leaflet Polyline, .live-map-route (crimson, stroke-width 4, dashed 8/8, round caps, drop-shadow glow); live-map-route-draw entrance; traced ambulance currentLocation → pickup → hospital from routePoints (GeoPoint latE7/lngE7 / 1e7 → Leaflet [lat,lng]).
- **Three markers**: (1) live ambulance — .live-ambulance-marker (36px crimson disc, white cross icon, .live-ambulance-marker-halo pulsing via pulse-ambulance); (2) pickup — .live-pickup-marker (18px crimson dot, white ring); (3) hospital — .live-hospital-marker (22px crimson rounded square, white "H").
- **Floating ETA badge** (top-left): .live-map-eta-badge — white pill, crimson 3px left accent, clock icon + "ETA" label (DM Sans) + minutes in Geist Mono (.live-map-eta-badge-mono, crimson); updates every 3s from etaMinutes.
- **Recenter button** (top-right): .live-map-recenter — 40px white circle, crimson crosshair icon; snaps map view to ambulance currentLocation; mirrors operator AmbulanceTrackingPage Recenter.
- **FitBounds**: map auto-fits to show all 3 markers + route on first load and on route change (mirrors operator FitBounds).
- **Waiting-for-location overlay**: when currentLocation is null (no GPS fix yet) — .live-map-waiting full scrim (dark 55% + 2px blur), centered .live-map-waiting-icon (56px white circle, crimson locator crosshair, live-map-waiting-pulse), title "Waiting for ambulance location" (Space Grotesk) + sub "We'll show the live route as soon as the crew's GPS connects" (DM Sans); EN + SW strings via i18n.
- **Tooltip**: .live-map-tooltip on marker tap — title (.live-map-tooltip-title, crimson) + location label (DM Sans) + coordinates/ETA in Geist Mono (.live-map-tooltip-mono).

### Component Patterns (Live Tracking Map)
- Live ambulance marker: .live-ambulance-marker wrapper → .live-ambulance-marker-halo (pulse-ambulance) + .live-ambulance-marker-disc (crimson, white icon).
- Pickup dot: .live-pickup-marker — small crimson dot with white ring + soft shadow.
- Hospital square: .live-hospital-marker — crimson rounded square with white "H".
- ETA badge: .live-map-eta-badge — white pill, crimson left accent, mono minutes.
- Recenter: .live-map-recenter — white circle, crimson icon, hover lifts.
- Waiting overlay: .live-map-waiting scrim + .live-map-waiting-icon pulse + title/sub.
- Tooltip: .live-map-tooltip Leaflet popup variant — crimson title, mono coordinates.
- Map container reuses .map-container / .leaflet-bar / .leaflet-control-attribution from the existing map picker (already crimsonized).

### Motion (Live Tracking Map)
- pulse-ambulance (existing): scale 1→1.05, 1.8s — live ambulance marker halo heartbeat.
- live-map-route-draw: stroke-dashoffset 200→0 + opacity 0→1, 0.9s — route polyline traces in on load.
- live-map-waiting-pulse: box-shadow 0→12px crimson ring + scale 1→1.04, 1.8s — waiting locator icon heartbeat.
- fade-in-up (existing): map card entrance.

### Constraints (Live Tracking Map)
Frontend-only — no new backend endpoints, no polling interval change (reuses useDispatchLive 3s). Operator AmbulanceTrackingPage stays unchanged — this mirrors its map approach on the patient side, does not modify it. GeoPoint latE7/lngE7 converts to Leaflet [lat,lng] via /1e7. Map is read-only on the patient side — no drag-to-edit, no search box, no GPS-locate-me button (those belong to the picker). Waiting-for-location overlay shows when currentLocation is null. EN + Swahili for all new user-facing strings (ETA badge label, waiting title + sub, tooltip labels, recenter aria-label) — new i18n keys required. No trip history playback, no real push notifications (excluded).

## Super-Admin Marketing Hub
New /marketing-hub route gated by guardSuperAdmin. Productivity/admin surface with 5 tabs: AI Post Generator, Content Calendar, Blog Manager, Integrations, AI Provider Status. Extends Clinical Crimson; mirrors AiSettingsPage + DeveloperSuitePage admin language (white cards, crimson left accents, mono counters, soft tints). New --mkt-* tokens only; existing theme untouched.

### Color Palette (Marketing Hub)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Mkt-hub | oklch(0.965 0.01 25) | oklch(0.18 0.015 25) | Hub workspace background |
| Mkt-tab-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Active tab underline + label |
| Mkt-pane | oklch(1 0 0) | oklch(0.2 0.02 25) | Tab content card surface |
| Mkt-pane-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Pane left accent bar |
| Mkt-prompt | oklch(0.99 0.006 25) | oklch(0.22 0.025 25) | Topic input surface |
| Mkt-generate | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Generate Post CTA |
| Mkt-platform-x | oklch(0.6 0.12 230) | oklch(0.62 0.12 230) | Twitter/X platform chip |
| Mkt-platform-facebook | oklch(0.5 0.16 255) | oklch(0.55 0.16 255) | Facebook platform chip |
| Mkt-platform-linkedin | oklch(0.45 0.1 255) | oklch(0.5 0.1 255) | LinkedIn platform chip |
| Mkt-preview | oklch(0.99 0.006 25) | oklch(0.22 0.025 25) | Post preview card surface |
| Mkt-counter-ok | oklch(0.6 0.14 145) | oklch(0.62 0.14 145) | Char counter — within limit (green) |
| Mkt-counter-warn | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | Char counter — near limit (amber) |
| Mkt-counter-over | oklch(0.5 0.24 27) | oklch(0.58 0.24 27) | Char counter — over limit (red) |
| Mkt-theme-pill-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Active weekly theme preset |
| Mkt-calendar-today | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Today cell highlight |
| Mkt-calendar-entry | oklch(0.96 0.03 25) | oklch(0.26 0.04 25) | Calendar entry chip |
| Mkt-status-draft | oklch(0.6 0.02 25) | oklch(0.58 0.015 25) | Draft status pill (grey) |
| Mkt-status-scheduled | oklch(0.6 0.12 230) | oklch(0.62 0.12 230) | Scheduled status pill (blue) |
| Mkt-status-published | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Published status pill (green) |
| Mkt-blog-editor | oklch(1 0 0) | oklch(0.2 0.02 25) | Rich text editor surface |
| Mkt-blog-toolbar-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Active toolbar button |
| Mkt-lang-toggle-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Active EN/SW language toggle |
| Mkt-share-whatsapp | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | WhatsApp share button |
| Mkt-share-x | oklch(0.6 0.12 230) | oklch(0.62 0.12 230) | X share button |
| Mkt-share-facebook | oklch(0.5 0.16 255) | oklch(0.55 0.16 255) | Facebook share button |
| Mkt-mpesa | oklch(0.62 0.15 145) | oklch(0.68 0.15 145) | M-Pesa Daraja integration accent |
| Mkt-buffer | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Buffer integration accent |
| Mkt-vault-masked | oklch(0.96 0.012 25) | oklch(0.26 0.03 25) | Masked credential read-back |
| Mkt-txn-success | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | STK push success row |
| Mkt-txn-failed | oklch(0.5 0.24 27) | oklch(0.58 0.24 27) | STK push failed row |
| Mkt-provider-mock | oklch(0.75 0.16 70) | oklch(0.8 0.16 70) | AI provider — mock mode (amber) |
| Mkt-provider-canister | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | AI provider — canister mode (green) |
| Mkt-provider-key-unset | oklch(0.5 0.24 27) | oklch(0.58 0.24 27) | OpenAI key not persisted (red) |

### Layout Patterns (Marketing Hub)
- **Hub shell** (full width): bg-mkt-hub workspace; top tab bar (Radix Tabs) — 5 triggers, active tab crimson underline + text-mkt-tab-active; content area below renders the active tab pane.
- **AI Post Generator tab**: 2/5 + 3/5 split. Left pane (bg-mkt-pane, crimson left accent): "AI Post Generator" heading (Space Grotesk), topic textarea (bg-mkt-prompt), 3 platform chip toggles (Twitter/X bg-mkt-platform-x-soft / Facebook / LinkedIn — selected state fills), weekly theme preset pills row (Mon SHA / Wed Telemedicine / Fri Emergency — one active bg-mkt-theme-pill-active), "Generate Post" crimson gradient button (mkt-generate-shimmer while loading). Right: stacked post preview cards (one per selected platform) — bg-mkt-preview, platform icon + name header, editable preview text, footer with Geist Mono char counter (color shifts ok→warn→over) + "Save to Calendar" outline crimson button.
- **Content Calendar tab**: 30-day grid (7-col), bg-mkt-calendar card; header row bg-mkt-calendar-header (Mon-Sun); cells bg-mkt-calendar-cell with date number top-left, today cell bg-mkt-calendar-today + shadow-mkt-calendar-today; entries render as small chips bg-mkt-calendar-entry with platform color dot + status pill (draft/scheduled/published); filter row above (platform checkboxes + status dropdown, persists in URL search param).
- **Blog Manager tab**: 1/3 + 2/3 split. Left: article list (search input + category filter, rows bg-mkt-blog-row alternating, title + status pill + EN/SW badges). Right: editor — bg-mkt-blog-editor, react-quill-new rich text, toolbar bg-mkt-blog-toolbar with active button bg-mkt-blog-toolbar-active, EN/SW language toggle (bg-mkt-lang-toggle-active), publish/unpublish switch, "Save" crimson button.
- **Integrations tab**: 2-up card row. M-Pesa Daraja card (bg-mkt-integ-card, green-led accent bg-mkt-mpesa): credential vault fields (Consumer Key, Secret masked bg-mkt-vault-masked, Shortcode, Passkey, Environment toggle sandbox/production), "Test STK Push" crimson outline button + phone input, transaction history table (alternating bg-mkt-txn-row, status pills success/failed/pending). Buffer card (crimson-led bg-mkt-buffer): Access Token vault field, "Push to Buffer" button on calendar entries.
- **AI Provider Status tab**: single diagnostic card (bg-mkt-provider-card, shadow-mkt-provider) — mode badge (Mock bg-mkt-provider-mock-soft amber / Canister bg-mkt-provider-canister-soft green), OpenAI key state (Set bg-mkt-provider-key-set / Unset bg-mkt-provider-key-unset with mkt-provider-pulse), backend_canister_id readout (Geist Mono), "Re-check" outline button.

### Component Patterns (Marketing Hub)
- Tab trigger: Radix TabsTrigger, inactive text-mkt-tab-foreground, active text-mkt-tab-active + 2px bottom border bg-mkt-tab-active.
- Platform chip: rounded-full pill, inactive bg-muted, selected bg-mkt-platform-*-soft + border-mkt-platform-*; platform icon left.
- Post preview card: bg-mkt-preview, border-mkt-preview-border, shadow-mkt-preview, mkt-preview-enter on generate; platform header row + editable textarea + counter/footer.
- Char counter: Geist Mono, color via mkt-counter-ok/-warn/-over by remaining chars (green >20, amber ≤20, red <0).
- Calendar cell: bg-mkt-calendar-cell, border-mkt-calendar-border; today bg-mkt-calendar-today; entry chip bg-mkt-calendar-entry with 4px left dot in platform color.
- Status pill: rounded-full — draft bg-mkt-status-draft-soft, scheduled bg-mkt-status-scheduled-soft, published bg-mkt-status-published-soft.
- Credential vault field: bg-mkt-vault, masked read-back bg-mkt-vault-masked showing last 4 chars (mirrors dha-afhalink pattern), admin-only write.
- Integration status card: bg-mkt-integ-card, border-l-4 accent (mpesa green / buffer crimson), shadow-mkt-integ.
- Provider status badge: rounded-full, bg-mkt-provider-mock-soft (amber) or bg-mkt-provider-canister-soft (green), with mode label + mono canister id.

### Motion (Marketing Hub)
- mkt-preview-enter: opacity 0→1 + translateY 10px→0 + scale 0.98→1, 0.4s — generated preview card entrance.
- mkt-calendar-cell-enter: opacity 0→1 + scale 0.96→1, 0.3s — staggered calendar cell mount.
- mkt-counter-pulse: color green↔amber, 1.4s — char counter near limit.
- mkt-generate-shimmer: gradient sweep 200%→-200%, 1.6s — Generate button loading state.
- mkt-txn-row-enter: opacity 0→1 + translateY -6px→0, 0.5s — new transaction row.
- mkt-provider-pulse: box-shadow 0→5px crimson ring, 2.4s — unset-key warning heartbeat.
- fade-in-up (existing): hub + pane entrances.

### Constraints (Marketing Hub)
Super Admin only — /marketing-hub gated by guardSuperAdmin. AI post generation calls OpenAI via http-outcalls (existing pattern). M-Pesa Daraja prioritized before Buffer connectivity. Credential vaults use masked read-back (last 4 chars, admin-only write, stable storage) mirroring lib/dha-afhalink.mo. Blog Manager uses react-quill-new (already a dependency) with bilingual EN/SW fields. Public ArticlePage gains WhatsApp/X/Facebook share buttons (new — not in existing read-only ResourceCenterPage). KMHFL-style lookup resilience does not apply. No AI-generated video, no infographics, no DM replies, no WhatsApp/SMS engine, no social listening inbox, no auto-publish-to-social, no Buffer analytics dashboard, no automated weekly calendar generation (all excluded). EN + Swahili for all hub labels via existing i18n (3-place pattern: TranslationKey union + english + swahili).

## Doctor Profile Detail Page
Public-facing doctor profile (/doctors/:id) — discoverable, SEO-indexed, with appointment request CTA. Extends Clinical Crimson; uses --doctor-* tokens already added to index.css.

### Color Palette (Doctor Profile)
References the new `--doctor-*` token family already added to `:root` / `.dark` / `@theme` in `src/frontend/src/index.css` — `--doctor-hero`, `--doctor-hero-accent`, `--doctor-chip`, `--doctor-chip-active`, `--doctor-affil`, `--doctor-affil-accent`, `--doctor-slot-open`, `--doctor-slot-open-soft`, `--doctor-slot-booked`, `--doctor-slot-booked-soft`, `--doctor-rating`, `--doctor-rating-fill`, `--doctor-rating-track`, `--doctor-review`, `--doctor-review-accent`, `--doctor-cta`, `--doctor-cta-soft`. All crimson-leaning (oklch 0.55/0.62 0.22 25 family) with green for open slots and grey for booked slots.

### Layout Patterns (Doctor Profile)
- **Doctor hero** (full width): bg-doctor-hero card, crimson left accent bar; 96px circular avatar (reuses photo-well), name (Space Grotesk 2xl), credentials line (DM Sans muted), specialty chip row (bg-doctor-chip → active bg-doctor-chip-active), facility affiliation mini-card inline, 5-star summary inline (rating number Geist Mono + stars), "Request appointment" crimson gradient CTA right-aligned.
- **Facility affiliation card** (1/3 right column): bg-doctor-affil, border-l-4 border-doctor-affil-accent; facility name, region, KEPH level, verification pill (compliance-ok), phone, "View facility" link.
- **Availability calendar grid** (2/3 left): 7-day × N-slot grid; open slots bg-doctor-slot-open-soft + border-doctor-slot-open (green); booked slots bg-doctor-slot-booked-soft + border-doctor-slot-booked (grey, strikethrough time); selected slot lifts via shadow-doctor-slot-selected; date header row sticky.
- **Rating summary + review cards** (full width below): left 1/3 — bg-doctor-rating card with big Geist Mono average, star distribution bars (bg-doctor-rating-track / bg-doctor-rating-fill), total count; right 2/3 — review card list, each bg-doctor-review with border-l-4 border-doctor-review-accent, reviewer name, stars, date, body, doctor reply block (if any).
- **Appointment request CTA** (sticky bottom on mobile, inline on desktop): bg-doctor-cta gradient strip with "Request appointment" + bg-doctor-cta-soft secondary "Ask a question" outline.

### Component Patterns (Doctor Profile)
- Specialty chip: rounded-full, bg-doctor-chip-soft, active bg-doctor-chip-active (crimson filled).
- Slot cell: rounded-md, time in Geist Mono; open = green tint + clickable; booked = grey tint + disabled cursor.
- Star row: 5 SVG stars, filled via bg-doctor-rating-fill, empty bg-doctor-rating-track.
- Review card: bg-doctor-review, left accent, reviewer avatar (32px), star row, body, optional reply.
- Affiliation card: bg-doctor-affil, crimson left bar, facility meta + verification pill.

### Motion (Doctor Profile)
- `doctor-hero-enter`: opacity 0→1 + translateY 16px→0, 0.5s — hero entrance.
- `doctor-slot-pop`: scale 0.92→1.04→1 spring, 0.35s — slot selection.
- `doctor-review-fade`: opacity 0→1 + translateY 12px→0, 0.45s — staggered review card entrance.
- `fade-in-up` (existing): page + section entrances.

### Constraints (Doctor Profile)
Public page — no auth to view; appointment request requires member auth (redirect to login with return URL). Availability is a static 7-day grid from backend schedule (no live booking confirmation — request only). No real-time slot locking. EN + Swahili. SEO meta per-doctor (title, description, JSON-LD Physician schema). No telemedicine video embed (excluded).

## Session Management (Member + Admin)
Member-facing active sessions list + admin session oversight. Uses `--session-*` tokens already added.

### Color Palette (Session Management)
References new `--session-*` family: `--session-current`, `--session-current-soft`, `--session-active`, `--session-active-soft`, `--session-revoked`, `--session-revoked-soft`, `--session-device-icon`, `--session-revoke-btn`. Crimson for current, green for active, grey for revoked.

### Layout Patterns (Session Management)
- **Member sessions page** (/account/sessions): hero card "Your active sessions" with current device highlighted (bg-session-current-soft, border-l-4 border-session-current, "This device" pill); list of other active sessions (bg-session-active-soft, device icon, location, last-active mono timestamp, "Revoke" outline crimson button); "Revoke all other sessions" destructive button at bottom.
- **Admin sessions oversight** (admin): table of all active sessions across members — member name, device, location, last-active, role badge; filter by member/role; bulk revoke selected.

### Component Patterns (Session Management)
- Session row: bg-session-active, device icon (text-session-device-icon), location + last-active mono, revoke button border-session-revoke-btn.
- Current device pill: rounded-full bg-session-current, white text, "This device" label.
- Revoked row: bg-session-revoked-soft, opacity-60, strikethrough timestamp.

### Motion (Session Management)
- `session-row-fade`: opacity 0→1 + translateY -6px→0, 0.5s — new session row entrance.
- `session-revoke-fade`: opacity 1→0 + translateX 0→-12px, 0.4s — revoked row exits.
- `fade-in-up` (existing): page entrance.

### Constraints (Session Management)
Current device cannot be revoked from the list (must use explicit logout). 90-day rolling expiry enforced backend-side (validateSession update func). No real-time session push, no device fingerprinting beyond user-agent. EN + Swahili.

## Bulk Import (Admin)
CSV/JSON bulk import for members, facilities, or tariffs. Uses `--bulk-*` tokens already added.

### Color Palette (Bulk Import)
References new `--bulk-*` family: `--bulk-dropzone`, `--bulk-dropzone-active`, `--bulk-dropzone-border`, `--bulk-progress-track`, `--bulk-progress-fill`, `--bulk-row-ok`, `--bulk-row-warn`, `--bulk-row-fail`, `--bulk-summary`. Green/amber/red row states.

### Layout Patterns (Bulk Import)
- **Import wizard** (3 steps): (1) Dropzone card — bg-bulk-dropzone, dashed border-bulk-dropzone-border, active state bg-bulk-dropzone-active + scale 1.02; supported formats list; (2) Preview table — first 10 rows with per-row status pill (ok/warn/fail), column mapping row; (3) Progress + summary — bg-bulk-progress-track bar with bg-bulk-progress-fill, bg-bulk-summary card with ok/warn/fail counts + "Download error report" link.

### Component Patterns (Bulk Import)
- Dropzone: dashed border, drag-over lifts via shadow + bg-bulk-dropzone-active.
- Progress bar: relative h-2 rounded-full bg-bulk-progress-track; inner bg-bulk-progress-fill width-bound to percent.
- Row status pill: rounded-full bg-bulk-row-ok-soft (green) / bg-bulk-row-warn-soft (amber) / bg-bulk-row-fail-soft (red).
- Summary card: 3-up stat tiles + error report download.

### Motion (Bulk Import)
- `bulk-dropzone-active`: scale 1→1.02 + box-shadow 0→8px crimson ring, 0.3s — drag-over feedback.
- `bulk-progress-fill`: width 0→100%, 1.2s ease-out — import progress.
- `bulk-row-enter`: opacity 0→1 + translateY -6px→0, 0.4s — staggered preview row.
- `fade-in-up` (existing): wizard step entrance.

### Constraints (Bulk Import)
Max 5000 rows per import. Dry-run preview before commit. Error report downloadable as CSV. No background queue — synchronous import with progress bar. Admin only. EN + Swahili.

## Branch Management (Facility Admin)
Facility admin manages branches (sub-locations) under a parent facility. Uses `--branch-*` tokens already added.

### Color Palette (Branch Management)
References new `--branch-*` family: `--branch-card`, `--branch-card-accent`, `--branch-primary-badge`, `--branch-status-active`, `--branch-status-inactive`, `--branch-add-btn`. Crimson accents + green/grey status.

### Layout Patterns (Branch Management)
- **Branch list page** (/admin/facilities/:id/branches): parent facility header card; 2-column grid of branch cards (bg-branch-card, border-l-4 border-branch-card-accent) — branch name, region, status pill (active green / inactive grey), "Primary" badge (bg-branch-primary-badge) on main branch, contact phone, "Edit" + "Deactivate" actions; "Add branch" crimson outline button (border-branch-add-btn) top-right.
- **Branch editor** (modal or inline): form — name, region, KEPH level, phone, isPrimary toggle, status toggle.

### Component Patterns (Branch Management)
- Branch card: bg-branch-card, crimson left bar, status pill, primary badge top-right.
- Primary badge: rounded-full bg-branch-primary-badge, gold-edged.
- Status pill: rounded-full bg-branch-status-active (green) / bg-branch-status-inactive (grey).

### Motion (Branch Management)
- `branch-card-enter`: opacity 0→1 + translateY 12px→0, 0.45s — staggered card entrance.
- `branch-toggle`: scale 1→1.05 + color shift, 0.2s — status toggle.
- `fade-in-up` (existing): page entrance.

### Constraints (Branch Management)
One primary branch per facility. Deactivating a branch hides it from public directory but keeps records. Facility admin only (not super admin). EN + Swahili.

## Buffer Analytics (Marketing Hub)
Read-only analytics view for published social posts pushed via Buffer. Uses `--buffer-*` tokens already added.

### Color Palette (Buffer Analytics)
References new `--buffer-*` family: `--buffer-card`, `--buffer-accent`, `--buffer-metric`, `--buffer-metric-soft`, `--buffer-chart-track`, `--buffer-chart-fill`, `--buffer-engagement`, `--buffer-reach`, `--buffer-clicks`. Crimson chart fills + soft tints.

### Layout Patterns (Buffer Analytics)
- **Analytics tab** (inside Marketing Hub): 4-up metric card row (bg-buffer-card, crimson left accent) — Reach, Engagement, Clicks, Shares (Geist Mono numbers, bg-buffer-metric-soft tint, delta % vs last period); 2/3 + 1/3 split — engagement trend chart (bg-buffer-chart-track axes, bg-buffer-chart-fill area) left, top posts table right (post text excerpt, platform icon, metrics, status pill published); date range selector + platform filter above.

### Component Patterns (Buffer Analytics)
- Metric card: bg-buffer-card, border-l-4 border-buffer-accent, Geist Mono number, delta pill (green up / red down).
- Chart: SVG area chart, bg-buffer-chart-fill gradient, bg-buffer-chart-track grid lines.
- Top post row: excerpt, platform icon, mono metrics, published pill.

### Motion (Buffer Analytics)
- `buffer-metric-count`: opacity 0→1 + translateY 10px→0 + scale 0.92→1, 0.8s — metric number animates up.
- `buffer-chart-draw`: stroke-dashoffset 200→0 + opacity 0→1, 1s — chart line draws in.
- `fade-in-up` (existing): tab entrance.

### Constraints (Buffer Analytics)
Read-only — pulls from Buffer API for already-published posts only. No real-time streaming, no engagement-by-demographic breakdown, no export. Date range max 90 days. Super admin only. EN + Swahili.

## Weekly Calendar (Marketing Hub)
Manual weekly content calendar (no AI auto-generation). Uses `--cal-*` tokens already added.

### Color Palette (Weekly Calendar)
References new `--cal-*` family: `--cal-grid`, `--cal-cell`, `--cal-today`, `--cal-entry`, `--cal-entry-draft`, `--cal-entry-scheduled`, `--cal-entry-published`, `--cal-theme-pill`, `--cal-theme-pill-active`. Crimson today + status-colored entries.

### Layout Patterns (Weekly Calendar)
- **Weekly calendar view** (Marketing Hub tab): 7-column grid (Mon-Sun), bg-cal-grid; cells bg-cal-cell, today bg-cal-today + shadow; entries render as chips bg-cal-entry with status color (draft grey bg-cal-entry-draft / scheduled blue bg-cal-entry-scheduled / published green bg-cal-entry-published) + platform dot + time; week navigator prev/next + "This week" button; theme preset pill row (manual selection only — no auto-generation) bg-cal-theme-pill → active bg-cal-theme-pill-active.

### Component Patterns (Weekly Calendar)
- Calendar cell: bg-cal-cell, rounded-md, date number top-left, today bg-cal-today.
- Entry chip: bg-cal-entry, 4px left dot in platform color, status-colored background, time in Geist Mono.
- Theme pill: rounded-full bg-cal-theme-pill → active bg-cal-theme-pill-active (crimson filled).

### Motion (Weekly Calendar)
- `cal-cell-enter`: opacity 0→1 + scale 0.96→1, 0.3s — staggered cell mount.
- `cal-entry-pop`: scale 0.9→1.04→1 spring, 0.35s — new entry added.
- `fade-in-up` (existing): tab entrance.

### Constraints (Weekly Calendar)
Manual entry only — no AI auto-generation from a single theme prompt (excluded). Drag-to-reschedule supported within the same week. Theme presets are manual labels, not generators. Super admin only. EN + Swahili.

## Ambulance Replay (Operator)
Trip history playback for completed ambulance dispatches. Uses `--replay-*` tokens already added.

### Color Palette (Ambulance Replay)
References new `--replay-*` family: `--replay-card`, `--replay-accent`, `--replay-route`, `--replay-route-glow`, `--replay-marker`, `--replay-timeline-track`, `--replay-timeline-fill`, `--replay-play-btn`, `--replay-speed-active`. Crimson route + timeline.

### Layout Patterns (Ambulance Replay)
- **Replay page** (/admin/dispatch/:id/replay): bg-replay-card map (reuses live-map container); crimson dashed route polyline (bg-replay-route) with glow; 3 markers (start, ambulance path, end); timeline scrubber below — bg-replay-timeline-track bar with bg-replay-timeline-fill, draggable playhead; play/pause button (bg-replay-play-btn) + speed selector (1x/2x/4x, active bg-replay-speed-active); current timestamp + ETA mono readout.

### Component Patterns (Ambulance Replay)
- Map: reuses live-map-card container; route = bg-replay-route dashed crimson.
- Timeline scrubber: relative h-2 bg-replay-timeline-track; inner bg-replay-timeline-fill; playhead circle draggable.
- Play button: 48px circle bg-replay-play-btn, white play icon.
- Speed pill: rounded-full, active bg-replay-speed-active (crimson).

### Motion (Ambulance Replay)
- `replay-route-draw`: stroke-dashoffset 200→0 + opacity 0→1, 0.9s — route traces on load.
- `replay-playhead-pulse`: box-shadow 0→4px crimson ring, 1s — playhead while playing.
- `fade-in-up` (existing): page entrance.

### Constraints (Ambulance Replay)
Operator/admin only. Replay uses stored routePoints from completed dispatch (no live polling). Scrubber steps through routePoints by timestamp. No real-time GPS, no multi-trip overlay. EN + Swahili.

## Pre-Authorization Portal (Hospital Staff)
Hospital-facing SHA pre-auth submission tracker. Uses `--preauth-*` tokens already added (distinct from the member-facing pre-auth tracker in SHA Integration Layer).

### Color Palette (Pre-Auth Portal)
References new `--preauth-*` family: `--preauth-portal`, `--preauth-portal-accent`, `--preauth-submitted`, `--preauth-pending`, `--preauth-approved`, `--preauth-declined`, `--preauth-step-active`, `--preauth-claim-row`, `--preauth-submit-btn`. Crimson portal accent + status colors.

### Layout Patterns (Pre-Auth Portal)
- **Portal page** (/hospital/preauth): bg-preauth-portal card, crimson left accent bar; header with "Pre-Authorization Portal" + env toggle (sandbox amber / production red, reuses SHA env tokens); 2/3 + 1/3 split — claims table left (member, procedure, status pill, submitted date, mono pre-auth ID), submission form right (member select, ICD-11 code chip, procedure, estimated cost, "Submit pre-auth" bg-preauth-submit-btn crimson); selected claim detail below — 3-step tracker (Submitted → Pending → Approved/Declined) with bg-preauth-step-active on current step.

### Component Patterns (Pre-Auth Portal)
- Claim row: bg-preauth-claim-row alternating, status pill (submitted blue / pending amber / approved green / declined red), mono pre-auth ID.
- Tracker step: circular indicator, filled colored = reached, hollow muted = pending, active bg-preauth-step-active.
- Submit form: stacked inputs, ICD-11 chip selector (reuses ICD-11 search), crimson submit button.

### Motion (Pre-Auth Portal)
- `preauth-step-enter`: opacity 0→1 + translateY -6px→0, 0.5s — active tracker step.
- `preauth-row-fade`: opacity 0→1 + translateY -6px→0, 0.5s — new claim row.
- `fade-in-up` (existing): portal entrance.

### Constraints (Pre-Auth Portal)
Hospital staff only. No bulk submission, no automated scheduled batch (excluded). One pre-auth per submission. ICD-11 prefix search only (no full-text). Status updates via manual refresh or poll — no webhook push. EN + Swahili.

## FHIR Signature Badges (Compliance)
Visual badges indicating FHIR Claim Bundle digital signature status (attending doctor + billing supervisor). Uses `--fhir-sig-*` tokens already added.

### Color Palette (FHIR Signature Badges)
References new `--fhir-sig-*` family: `--fhir-sig-signed`, `--fhir-sig-signed-soft`, `--fhir-sig-pending`, `--fhir-sig-pending-soft`, `--fhir-sig-missing`, `--fhir-sig-missing-soft`, `--fhir-sig-icon`, `--fhir-sig-tooltip`. Green signed, amber pending, red missing.

### Layout Patterns (FHIR Signature Badges)
- **Signature badge row** (inside claim detail): two badges side-by-side — "Attending doctor" + "Billing supervisor"; each badge shows signer name, signed timestamp (mono), status pill (signed green bg-fhir-sig-signed / pending amber bg-fhir-sig-pending / missing red bg-fhir-sig-missing); hover reveals bg-fhir-sig-tooltip with certificate info; "Sign now" outline button on pending/missing badges.

### Component Patterns (FHIR Signature Badges)
- Signature badge: rounded-lg, bg-fhir-sig-*-soft, left status dot, signer name + mono timestamp, status pill.
- Tooltip: bg-fhir-sig-tooltip, mono certificate fingerprint, issuer, expiry.
- Sign button: outline crimson, opens signing modal (credential prompt).

### Motion (FHIR Signature Badges)
- `fhir-sig-pulse`: box-shadow 0→5px amber ring, 2.4s — pending signature heartbeat.
- `fhir-sig-signed-pop`: scale 0.92→1.04→1 + color amber→green, 0.4s — signature completes.
- `fade-in-up` (existing): badge row entrance.

### Constraints (FHIR Signature Badges)
Both signatures required before SHA transmission (enforced backend-side). Badges are read-only display except the "Sign now" action for authorized signers. No private key storage in frontend — signing delegates to backend. EN + Swahili.

## Crowdfunding Deficit Trigger & Stripe Donation
Automated crowdfunding trigger on hospitalization billing deficit (3-term formula: totalBilled − (shaCovered + privateInsuranceApproved) > 0). Surfaces: deficit alert panel on HospitalizationPage, tabulated deposit request modal with 4 line categories, Stripe donation link card with copy button + progress bar, manually-entered private insurance approved amount field, and an enhanced financial ledger. All extend Clinical Crimson; new `--crowdfund-*` tokens only. Stripe is the live card contribution path; M-Pesa shown as a future enhancement (not built this session).

### Color Palette (Crowdfund)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Crowdfund-deficit | oklch(0.7 0.18 55) | oklch(0.78 0.18 55) | Deficit alert accent (amber-crimson blend) |
| Crowdfund-deficit-alert-bg | oklch(0.96 0.05 55) | oklch(0.28 0.05 55) | Deficit alert panel background |
| Crowdfund-deficit-alert-border | oklch(0.7 0.18 55) | oklch(0.78 0.18 55) | Deficit alert panel border |
| Crowdfund-cta | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Start Campaign CTA (reuses primary) |
| Crowdfund-cta-soft | oklch(0.96 0.03 25) | oklch(0.26 0.04 25) | CTA soft tint |
| Crowdfund-deposit-modal | oklch(1 0 0) | oklch(0.2 0.02 25) | Deposit request modal surface |
| Crowdfund-deposit-line-item | oklch(0.975 0.008 25) | oklch(0.24 0.015 25) | Deposit line-item alternating row |
| Crowdfund-deposit-line-item-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Deposit line-item left accent |
| Crowdfund-stripe-card | oklch(1 0 0) | oklch(0.2 0.02 25) | Stripe donation link card surface |
| Crowdfund-stripe-card-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Stripe card left accent bar |
| Crowdfund-stripe-link | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Donation link field accent |
| Crowdfund-stripe-progress-track | oklch(0.92 0.015 25) | oklch(0.3 0.02 25) | Donation progress bar track |
| Crowdfund-stripe-progress-fill | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Donation progress bar fill |
| Crowdfund-stripe-progress-complete | oklch(0.6 0.14 145) | oklch(0.68 0.15 145) | Donation progress bar complete |
| Crowdfund-stripe-copy-btn | oklch(0.96 0.012 25) | oklch(0.26 0.03 25) | Copy link button (inactive) |
| Crowdfund-stripe-copy-btn-active | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Copy link button (copied state) |
| Crowdfund-insurance-input | oklch(1 0 0) | oklch(0.2 0.02 25) | Private insurance amount input surface |
| Crowdfund-insurance-input-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Insurance input focus ring |
| Crowdfund-insurance-amount | oklch(0.18 0.02 25) | oklch(0.96 0.01 25) | Insurance approved amount value |
| Crowdfund-ledger-row | oklch(0.975 0.008 25) | oklch(0.24 0.015 25) | Enhanced ledger alternating row |
| Crowdfund-ledger-row-deficit | oklch(0.96 0.05 55) | oklch(0.28 0.05 55) | Ledger deficit row tint |
| Crowdfund-ledger-row-covered | oklch(0.95 0.04 145) | oklch(0.26 0.04 145) | Ledger covered row tint (green) |
| Crowdfund-ledger-row-crowdfund | oklch(0.96 0.03 25) | oklch(0.26 0.04 25) | Ledger crowdfund contribution row tint |
| Crowdfund-ledger-total | oklch(0.96 0.012 25) | oklch(0.26 0.03 25) | Ledger total row surface |
| Crowdfund-ledger-total-accent | oklch(0.55 0.22 25) | oklch(0.62 0.22 25) | Ledger total accent (deficit figure) |

### Layout Patterns (Crowdfund)
- **Deficit alert panel** (HospitalizationPage, full width above billing ledger): bg-crowdfund-deficit-alert, border-l-4 border-crowdfund-deficit, deficit-pulse heartbeat; headline "Billing deficit detected — KES X,XXX remaining" with mono amount; subtext explaining 3-term formula; "Start Crowdfunding Campaign" bg-crowdfund-cta crimson gradient button + "Add private insurance" outline button. Auto-triggers when deficit > 0 after SHA + insurance adjudication.
- **Deposit request modal** (triggered from deficit alert CTA): bg-crowdfund-deposit-modal, border-crowdfund-deposit-modal; tabulated 4-category line-item table — Category / Description / Amount (KES mono) / Status pill; categories: (1) Hospital services, (2) Pharmacy / consumables, (3) Diagnostics / imaging, (4) Accommodation / meals; rows bg-crowdfund-line-item alternating, active row bg-crowdfund-line-item-active + border-l-crowdfund-line-item-accent; total row bg-crowdfund-ledger-total with deficit figure in text-crowdfund-ledger-total-accent; "Submit deposit request" crimson button.
- **Stripe donation link card** (CrowdfundingPage, auto-populated from deficit): bg-crowdfund-stripe-card, border-l-4 border-l-crowdfund-stripe-accent; campaign title + beneficiary name; shareable donation URL field (Geist Mono, bg-crowdfund-stripe-link) + "Copy" button (bg-crowdfund-copy-btn → bg-crowdfund-copy-btn-active on click with toast); crowdfund-progress-bar with crowdfund-progress-bar-fill animating to raised/deficit %, complete state switches fill to green; "Contribute via card" crimson button → Stripe Checkout; raised + goal figures in Geist Mono.
- **Private insurance input field** (HospitalizationPage billing section): bg-crowdfund-insurance-input, border-crowdfund-insurance-input, focus ring border-crowdfund-insurance-accent; label "Private insurance approved amount (KES)"; manually entered numeric amount; on save, recalculates deficit via 3-term formula and re-renders deficit alert panel; soft tint bg-crowdfund-insurance-soft for the helper note.
- **Enhanced financial ledger** (HospitalizationPage billing ledger, extended): adds 3 new row types to the existing ledger — bg-crowdfund-ledger-row-deficit (deficit line, amber), bg-crowdfund-ledger-row-covered (SHA + insurance covered, green), bg-crowdfund-ledger-row-crowdfund (crowdfund contributions, crimson); total row bg-crowdfund-ledger-total with deficit figure in text-crowdfund-ledger-total-accent; columns: Date / Line item / Source (SHA / Insurance / Crowdfund / Out-of-pocket) / Amount (mono) / Status pill.

### Component Patterns (Crowdfund)
- Deficit alert panel: bg-crowdfund-deficit-alert, border-l-4 border-crowdfund-deficit, deficit-pulse; mono deficit amount, dual CTA (Start Campaign crimson + Add insurance outline).
- Deposit line-item row: bg-crowdfund-line-item alternating, active bg-crowdfund-line-item-active + left accent; Category / Description / Amount (mono) / Status pill.
- Stripe donation card: bg-crowdfund-stripe-card, crimson left accent, mono URL field, copy button with active state, progress bar.
- Crowdfund progress bar: .crowdfund-progress-bar track + .crowdfund-progress-bar-fill (crowdfund-progress-fill animation, complete → green fill).
- Insurance input: bg-crowdfund-insurance-input, focus ring crimson, numeric amount, recalculates deficit on save.
- Ledger row variants: deficit (amber tint), covered (green tint), crowdfund (crimson tint); total row with crimson deficit figure.

### Motion (Crowdfund)
- deficit-pulse: box-shadow 0→5px amber-crimson ring fade, 2.4s — deficit alert panel heartbeat (mirrors consent-pulse / allowance-pulse).
- crowdfund-progress-fill: width 0%→target%, 0.9s — donation progress bar fills on load and on each new contribution.
- fade-in-up (existing): alert panel, modal, Stripe card, ledger row entrances.

### Constraints (Crowdfund)
Stripe is the platform's supported payment path for live card contributions — Stripe Checkout / Payment Link only, no hand-rolled card capture. M-Pesa / Daraja shown as a "future enhancement" label only (not built this session — no STK push, no Daraba API). Private insurance cover is a manually entered approved amount on the hospitalization record (no insurer portal, no real-time verification, no rider portal — all excluded). Deficit formula is strictly 3-term: totalBilled − (shaCovered + privateInsuranceApproved). Deposit request is a tabulated 4-category breakdown (hospital services / pharmacy / diagnostics / accommodation) — no free-text line items. Crowdfund campaign auto-populates from the deficit figure; no manual goal editing. No campaign discovery feed, no social sharing beyond the copy-link button, no recurring donations, no donor leaderboard (all excluded). EN + Swahili for all crowdfund labels via existing i18n (3-place pattern).

## Doctor Workspace & 5-Module Navigation

### Overview
The Doctor Workspace is the clinical command surface for the Kenyan healthcare platform — a single dense screen combining patient triage, structured SOAP documentation, e-prescription, and real FHIR R4 claim bundle packaging. It is reached through a 5-module navigation rail that restructures the entire app around five clinical/financial domains, each with its own accent color drawn from the Clinical Crimson palette. The workspace preserves the red-and-white theme while letting each module own a distinct accent for wayfinding.

### 5-Module Navigation Rail
A persistent left rail (icon + label, active state fills the accent at low alpha and lifts the icon with a 2px accent bar). Per-module accent tokens:

| Module | Accent role | OKLCH | Surface token |
| --- | --- | --- | --- |
| Executive Dashboard | crimson (primary) | `oklch(0.55 0.22 25)` | `--nav-module-exec` |
| Clinical & Auxiliary Suite | teal | `oklch(0.6 0.13 200)` | `--nav-module-clinical` |
| Emergency & Telemedicine Sync | deep-crimson | `oklch(0.45 0.24 18)` | `--nav-module-emergency` |
| Insurance/Claims/MOU Financial Center | info-blue | `oklch(0.55 0.16 245)` | `--nav-module-financial` |
| Facility & Billing Settings | emerald | `oklch(0.6 0.14 155)` | `--nav-module-facility` |

Active module: `bg-nav-module` with the matching `--nav-module-*` accent at 0.10 alpha, 2px left accent bar, `text-foreground`. Inactive: `text-muted-foreground`, hover lifts to `bg-accent`. The Doctor Workspace lives under **Clinical & Auxiliary Suite** but pulls emergency/telemedicine patients into its queue via the Emergency & Telemedicine Sync module.

### Patient Queue (4 tabs)
Center-left panel, `bg-card` with `shadow-ws-card`. Four tabs across the top, each with a count badge:
- **Inpatient** — ward patients, status badges (stable / observation / critical), bed number, attending.
- **Telemedicine** — remote consults, connection state pill (queued / connected / dropped), county + facility origin.
- **Emergency** — triage color tag (red/orange/yellow/green), ETA for inbound, chief complaint.
- **Lab/Radiology Review** — results ready for sign-off, abnormal-flag chip, modality icon.

Patient cards use `ws-queue-enter` on mount (translateX −8px → 0, 0.4s). Status badges are pill-shaped with the accent at 0.15 alpha and matching foreground. Selecting a card loads that patient into the SOAP editor and FHIR preview.

### SOAP Notes Editor
Center panel, four labeled sections in a vertical stack, each a `bg-card` block with a section header in `font-display`:
- **Subjective** — free-text textarea, chief complaint auto-filled from queue selection.
- **Objective** — vitals grid (BP, HR, Temp, SpO₂, RR) in `font-mono`, exam findings textarea.
- **Assessment** — ICD-11 diagnosis chips (multi-select, crimson chip `bg-primary/15 text-primary`, removable via × ). Working diagnosis textarea below.
- **Plan** — SHA intervention code chips (selectable from the SHA code set, teal-accented chips `bg-nav-module-clinical/15`), orders textarea, follow-up date.

Each section collapses to its header when the patient has no data yet. Chips use the same pill shape as queue status badges for consistency.

### E-Prescription Form
Below the SOAP editor (or in a slide-over from the right). Fields: drug name (autocomplete from Kenyan essential medicines list), dose, route, frequency, duration, quantity, instructions (EN + SW bilingual placeholder). Each row is a `bg-muted` strip with `border-input`. "Add medication" secondary button; rows are removable. Prescriptions are packaged into the FHIR `MedicationRequest` resources on submit.

### FHIR JSON Preview Panel
Right panel, dark mono surface — `bg-zinc-900`-equivalent via `--ws-fhir-surface` token, `text-zinc-100`-equivalent foreground, `font-mono` at 13px, line numbers in `text-muted-foreground`. Renders the real HL7 FHIR R4 JSON bundle (ClaimBundle + Encounter + Condition (ICD-11) + MedicationRequest + Procedure (SHA intervention) + Practitioner signature). Each line enters with `ws-fhir-line` (translateY 2px → 0, 0.25s) for a typed-in feel. Syntax highlighting: keys in crimson, strings in teal, numbers in info-blue. A "Copy JSON" ghost button sits top-right; a "Download .json" link below.

### One-Click Submit & Signature
Below the FHIR preview, a single primary action: **Submit Claim Bundle** — crimson gradient (`from-primary to-[oklch(0.45 0.24 18)]`), white label, `shadow-ws-fhir`, and a continuous `ws-submit-pulse` heartbeat ring (box-shadow 0→8px crimson ring fade, 2s infinite) until the bundle is fully signed. Disabled (muted, no pulse) until all required signatures are present.

Digital signature badges render above the button as a row of pills, one per required signer (Attending Physician, Pharmacist, Facility Admin). Each badge: avatar circle (initials), name, role, and a status dot — pending (amber, `sig-pending-pulse`) or signed (green, `sig-signed-pulse`). The submit button only activates when every badge reads signed.

### Motion (Doctor Workspace)
- `ws-queue-enter`: opacity 0→1, translateX −8px→0, 0.4s — patient card entrance per tab.
- `ws-submit-pulse`: box-shadow 0→8px crimson ring fade, 2s infinite — submit button heartbeat (mirrors consent-pulse / deficit-pulse).
- `ws-fhir-line`: opacity 0→1, translateY 2px→0, 0.25s — FHIR JSON line-by-line reveal.

### Constraints (Doctor Workspace)
SOAP notes use a new structured type (not the free-text `TelemedicineCall.notes` field). ICD-11 codes are tagged, not free-text. SHA intervention codes are selected from the SHA code set, not authored. FHIR R4 bundle is built from the existing `lib/fhir.mo` builders (`buildClaimBundle`, `fhirBundleToJson`, `signClaim`, `isFullySigned`, `getSignatureStatus`) — no mock JSON. The doctor sees the FHIR preview before submit; submit is blocked until `isFullySigned` returns true. No duty roster UI for doctor shift scheduling (excluded). No pre-hospital telemetry handoff from ambulance to emergency (excluded) — emergency patients enter the queue as static triage records. EN + Swahili for all workspace labels via the existing i18n 3-place pattern.

## SHA & Pharmacy DHI Integration Dashboard
A distinct 6th top-level hospital module mounted in the sidebar (`--nav-dhi` slate-blue accent). Module-scoped slate-grey clinical theme — #F8FAFC background, white elevated cards, soft slate borders — distinct from the rest of the app which remains Clinical Crimson. Role-based tabs (Doctor / Pharmacist / Billing Manager) with admin/super-admin able to switch between all three. WCAG 2.1 AA, large touch targets.

### Color Palette (DHI)
| Token | Light | Dark | Usage |
|---|---|---|---|
| Dhi-background | oklch(0.98 0.005 250) | oklch(0.20 0.01 250) | Slate-grey module surface (#F8FAFC) |
| Dhi-card | oklch(1 0 0) | oklch(0.25 0.01 250) | White elevated cards |
| Dhi-surface-elevated | oklch(0.99 0.003 250) | oklch(0.27 0.012 250) | Elevated inner surface |
| Dhi-text-primary | oklch(0.20 0.02 250) | oklch(0.96 0.005 250) | Primary text |
| Dhi-text-secondary | oklch(0.45 0.02 250) | oklch(0.70 0.015 250) | Secondary text |
| Dhi-border | oklch(0.92 0.005 250) | oklch(0.34 0.01 250) | Soft slate dividers |
| Dhi-status-covered | oklch(0.70 0.15 160) | oklch(0.70 0.15 160) | Emerald — covered / approved |
| Dhi-status-pending | oklch(0.75 0.15 75) | oklch(0.78 0.15 75) | Amber — pending / partial |
| Dhi-status-preauth | oklch(0.60 0.20 290) | oklch(0.68 0.20 290) | Purple — pre-authorization |
| Dhi-status-rejected | oklch(0.62 0.22 25) | oklch(0.65 0.22 25) | Rose — rejected / flagged |
| Nav-dhi | oklch(0.55 0.08 250) | oklch(0.65 0.08 250) | 6th module sidebar accent (slate-blue) |
| Dhi-shadow | 0 1px 3px slate/0.08, 0 1px 2px slate/0.04 | (dark variant) | Card elevation |

### Typography (DHI)
- Display: Space Grotesk — module headings, role tab labels, System State Header title.
- Body: DM Sans — panel content, claim rows, ledger entries, form fields.
- Inter / Public Sans are NOT bundled — DHI uses the existing DM Sans / Space Grotesk stack scoped via `--dhi-font-display` / `--dhi-font-body` aliases.

### Layout Patterns (DHI)
- **System State Header** (full width, top of module): white elevated card on slate background; patient context block (name, member #, scheme) left; fund coverage badge row center (SHIF / ECCIF / PHCF covered = emerald, pending = amber); DHA + SHA connectivity dots right (emerald connected / amber degraded / rose down) with `dhi-pulse` on the active probe.
- **Role tab bar** (below header): Doctor / Pharmacist / Billing Manager segmented tabs; active tab slate-blue underline (`--nav-dhi`); admin/super-admin sees a 4th "All roles" switcher; large touch targets (min 44px).
- **3-panel role layout** (mirrors DoctorWorkspacePage `grid grid-cols-1 gap-6 lg:grid-cols-12`): left = role-specific queue/list, center = active work panel, right = FHIR Bundle Preview / Claims Ledger context panel.
- **Doctor panel**: SOAP summary + ICD-11 chips + pre-auth submission tracker (purple step active).
- **Pharmacist panel**: prescription queue + tariff lookup + dispense action; status pills emerald (covered) / amber (pending pre-auth) / rose (rejected).
- **Billing Manager panel**: claims ledger table (alternating slate-tinted rows, mono amounts, status pills) + adjudication summary cards.
- **Three core modules**: (1) Claims Ledger wired to ShaClaimsLib, (2) FHIR Bundle Preview wired to FhirLib + ShaClaimsLib.buildClaimFhirBundle, (3) Pre-Auth Tracker wired to PreAuthLib. Seed demo claims on first load — clearly distinguishable, never overwriting real claims.

### Component Patterns (DHI)
- Status pill: rounded-full, `bg-dhi-status-covered/-pending/-preauth/-rejected` with matching foreground; large min-height for touch.
- Coverage badge: pill in System State Header, emerald fill when covered, amber when pending, muted slate when N/A.
- Connectivity dot: 8px circle, emerald/amber/rose; `dhi-pulse` on the currently-probing endpoint.
- Claim ledger row: alternating `bg-dhi-surface` tint, Geist Mono amount, status pill, mono claim ID.
- FHIR preview panel: mono JSON surface (reuses `--ws-fhir-surface`), `ws-fhir-line` per-line reveal; "Copy JSON" ghost button.
- Role tab trigger: Radix TabsTrigger, active = `--nav-dhi` underline + bold; inactive = `text-dhi-secondary`.

### Motion (DHI)
- `dhi-pulse`: opacity 1→0.55→1, 2s infinite — connectivity probe heartbeat on active DHA/SHA dot.
- `dhi-fade`: opacity 0→1 + translateY 8px→0, 0.4s — panel + card entrances on tab switch.
- `fade-in-up` (existing): module page entrance.

### Constraints (DHI)
Module-scoped — the rest of the app remains Clinical Crimson; only this 6th module uses `--dhi-*` tokens. Fonts are DM Sans + Space Grotesk scoped via `--dhi-font-*` (Inter / Public Sans not bundled). WCAG 2.1 AA across all status colors on slate + white. Large touch targets (min 44px). FHIR Bundle Preview + Claims Ledger wire to real claims via ShaClaimsLib / FhirLib when live data is present; seed demo claims for first-load demonstration are clearly distinguishable and never overwrite real claims. Bilingual EN/SW preserved. No real-time adjudication push updates, no bulk claim export / CSV / PDF ledger download (excluded).

## Super Admin Developer Suite Header Redesign
The Developer Suite header was restructured for a professional superadmin look while preserving all existing dev-* tokens and functionality. Layout/hierarchy/spacing/visual polish only — no behavior changes.

### Header Layout
- **Header card** (`bg-dev-suite-card` / `border-dev-suite-card` / `shadow-dev-suite-card`, rounded-lg, p-4): full-width sticky header (`bg-background`, `sticky top-0 z-30`) inside a `max-w-[1600px]` container.
  - **Top-left**: page title (`developer.suite.title`, font-display text-xl bold) + gold-edged SUPER ADMIN pill (`bg-gradient-master` + `shadow-master`, reuses the 5-portal role switcher's master badge treatment to signal super-admin authority).
  - **Top-right (segmented pane control)**: outlined tool group containing the Developer Notes trigger (`text-dev-tool` / `bg-dev-tool-hover`) and Improvement Hub link (`text-dev-tool` / `bg-dev-tool-hover`), right-aligned via `ml-auto`.
- **Role-context dropdown card** (24px gap below header card, same `bg-dev-suite-card` treatment, p-4): a single `Select` dropdown (`developer.suite.viewContext`) replaces the previous six role buttons. The dropdown docks a view into the workspace pane 0; options come from the existing `VIEWS` array (icon + bilingual label).
- **Tab strip card** (24px gap below role-context card, same `bg-dev-suite-card` treatment, p-4): rendered at the top of `<main>` inside the single `<Tabs>` wrapper so the underline strip and the `TabsContent` panels share one `activeTab` value.

### Underline Tab Strip
- Flat underline design: `TabsList` is `bg-transparent` / `border-0` / `shadow-none` / `rounded-none` / `h-auto` / `w-full` / `justify-start` / `gap-6` / `p-0`, using the `bg-dev-tab-strip` token.
- Each `TabsTrigger` is `rounded-none` / `border-b-2` / `border-transparent` (inactive) with `data-[state=active]:border-dev-tab-active` + `data-[state=active]:text-dev-tab-active` (active), `bg-dev-tab-hover` on hover, `text-dev-tab` (inactive). Five tabs preserved unchanged: workspace / add-feature / integrations / cache / data-vault.
- All five `TabsContent` blocks (workspace `ResizablePanelGroup`, add-feature `AddFeaturePanel`, integrations `AiStatusRow` + `IntegrationsTab`, cache `CacheSettingsTab`, data-vault `DataVaultTab`) are preserved unchanged inside the single `<Tabs>` wrapper.

### Spacing System
- Standardized 16px / 24px spacing: header card `p-4` (16px), 24px gaps between the three stacked cards (`mt-6` on role-context card and tab strip card), `gap-4` within the header flex row, `gap-3` within the role-context row, `gap-6` between tab triggers, `p-4` on each `TabsContent`.

### Bordered Shadow Cards
- All three stacked cards (header, role-context, tab strip) use the same `bg-dev-suite-card` / `border-dev-suite-card` / `shadow-dev-suite-card` / `rounded-lg` / `border` / `p-4` treatment for a consistent subtle bordered shadow card aesthetic.

### Preserved Functionality & Tokens
- Existing `dev-*` tokens (dev-pane, dev-pane-header, dev-pane-border, dev-divider, dev-workspace, dev-tab, dev-tab-active, dev-tab-strip, dev-tool, dev-suite-card, etc.) are all preserved — no new tokens added.
- All existing functionality preserved: `ResizablePanelGroup` workspace, `Pane` headers with replace/remove dropdowns, `PaneBody` remount-on-replace, `DataVaultTab` form, `AiStatusRow`, Developer Notes drawer, pane-count switching, role view switching via the single dropdown, and secondary tools (Developer Notes + Improvement Hub).
- The hardcoded `AES-256 Enabled` string in the Data Vault encryption badge was replaced with `{t('dataVault.encryption.badge')}` (already bilingual in i18n: EN "AES-256 Enabled" / SW "AES-256 Imewashwa").
- Bilingual EN/SW labels preserved for all new/changed strings via the existing `developer.suite.*` and `dataVault.*` i18n keys.

## M-Pesa Admin & Member Payment Surfaces

### Direction
Clinical Crimson red-and-white payment surfaces for Daraja 2.0 — admin config dashboard with credential vault, member Ratiba subscription card, and member profile receipts. In-app receipts only; no email/SMS depictions, no admin bulk standing order management.

### Color Palette

| Token | OKLCH (light) | Usage |
| --- | --- | --- |
| `--mpesa-config-panel` | 0.98 0.005 25 | Admin config card surface |
| `--mpesa-vault` | 0.96 0.012 25 | Credential vault field bg |
| `--mpesa-env-sandbox` | 0.72 0.14 230 | Sandbox env indicator (blue) |
| `--mpesa-env-live` | 0.58 0.22 25 | Live env indicator (crimson) |
| `--mpesa-conn-testing` | 0.78 0.15 75 | Test connection amber |
| `--mpesa-conn-success` | 0.62 0.16 145 | Connection success green |
| `--mpesa-conn-failure` | 0.6 0.22 25 | Connection failure crimson |
| `--mpesa-ratiba-active` | 0.58 0.22 25 | Active Ratiba plan accent |
| `--mpesa-stk-pending` | 0.78 0.15 75 | STK push pending amber |
| `--mpesa-stk-success` | 0.62 0.16 145 | STK success green |
| `--mpesa-stk-failed` | 0.6 0.22 25 | STK failed crimson |
| `--mpesa-receipt` | 0.99 0.003 25 | Receipt paper surface |
| `--mpesa-subscription-badge` | 0.58 0.22 25 | Subscription active badge |
| `--mpesa-renewal` | 0.72 0.14 230 | Next renewal date text |

### Layout Patterns
- **Admin config**: single `bg-mpesa-config-panel` card with `border` + `shadow-mpesa-vault`; stacked sections — environment toggle, credential vault fields, webhook URL rows, test connection button. Sidebar-less, full-width within admin shell.
- **Ratiba card**: centered `bg-mpesa-ratiba-card` with `shadow-mpesa-ratiba` + `border-mpesa-ratiba-active` left rail; plan name, price, status badge, next renewal, STK push CTA.
- **Receipts**: vertical timeline with `bg-mpesa-timeline-rail` left rail + `bg-mpesa-timeline-node` dots; receipt cards `bg-mpesa-receipt` with `border-mpesa-receipt` dashed border.

### Component Patterns
- Environment toggle: segmented control with `bg-mpesa-env-sandbox` / `bg-mpesa-env-live` active states.
- Credential vault: monospace masked fields (`text-mpesa-vault-masked`) with show/hide eye toggle inside `bg-mpesa-vault`.
- Test connection: button cycling idle→testing (`mpesa-conn-testing` animation)→success/failure pill.
- Webhook URLs: copyable rows with `bg-mpesa-webhook-row:hover` and clipboard icon.
- STK push: pending state uses `bg-mpesa-stk-pending` + `mpesa-stk-pending-pulse` animation; success/failure swap to green/crimson pills.
- Transaction history: zebra rows via `bg-mpesa-txn-row:nth-child(even)` + `mpesa-txn-row-enter` entrance.
- Receipt: dashed-border paper card with M-Pesa ref, amount, date, status stamp.
- Subscription badge: `bg-mpesa-subscription-badge` pill on profile header.

### Motion
- `mpesa-conn-testing`: opacity pulse 1.4s while testing connection.
- `mpesa-stk-pending-pulse`: expanding amber ring 1.6s while awaiting STK confirmation.
- `mpesa-txn-row-enter`: 6px rise + fade 0.4s as transaction rows mount.
- `mpesa-stk-pulse`: subtle scale 1.8s on STK push button while pending.

### Constraints
- No email/SMS confirmation surfaces — in-app receipts only.
- No admin bulk standing order management dashboard.
- `--mpesa-*` namespace distinct from existing `--mkt-mpesa-*` Marketing Hub tokens.
- Clinical Crimson red-and-white preserved; sandbox/renewal use cool blue accents only for non-critical status differentiation.

### Signature Detail
Receipt paper card with dashed `border-mpesa-receipt` border on `bg-mpesa-receipt` warm-white surface — evokes a physical M-Pesa confirmation slip while staying digital, with crimson status stamp and monospace M-Pesa ref code.
