# Project Guidance

## User Preferences

- Agent name must be 'phelp.ai health agent' across all surfaces
- Chat UX should borrow from ChatGPT/Claude/Caffeine AI conversational bubble pattern
- Red-and-white theme preserved

## Verified Commands

- **typecheck**: `mops check --fix`
- **build**: `mops build`

## Learnings

- The agent display name lives in FOUR places that must all stay in sync: (1) i18n.ts 'triage.conversation.ai' EN+SW keys (used by ChatTranscript + ConversationThread senderName); (2) TriagePage.tsx chat header title; (3) backend getDisclaimer lib/triage.mo:23-24 (shown as first AI bubble); (4) backend buildDisclaimer lib/triage.mo:790-791 (diagnosis attribution). A rename pass must update all four.
- Frontend fallback disclaimer strings in i18n.ts (EN ~221-222, SW ~436-437) render when the backend disclaimer fetch fails; keep them naming the agent for consistency.
- TriagePage.tsx is ~1800 lines; re-read exact source indentation before patching large files — the chat header title anchor uses 18-space indentation, not 16.
