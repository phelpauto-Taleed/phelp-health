// Zustand store for the Developer Suite split-screen shell.
// Persists only the layout (paneCount + dockedViews) to localStorage so
// notes, drafts, and feedback stay in-memory and are owned by the backend
// via the React Query hooks in hooks/use-developer.ts.

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DeveloperViewKey =
  | "member"
  | "hospital"
  | "doctor"
  | "ambulance"
  | "healthAgent"
  | "crowdfund";

export interface DeveloperNote {
  id: string;
  title: string;
  category: string;
  affectedView: string;
  description: string;
  createdAt: string;
}

export interface FeatureDraft {
  id: string;
  freeText: string;
  createdAt: string;
}

export interface FeedbackSubmission {
  id: string;
  category: string;
  description: string;
  impactedWorkflow: string;
  pageUrl: string;
  status: string;
  dismissReason?: string;
  createdAt: string;
}

export interface DeveloperState {
  // Layout (persisted)
  paneCount: number;
  dockedViews: string[];
  // In-memory collections (not persisted)
  notes: DeveloperNote[];
  featureDrafts: FeatureDraft[];
  feedbackSubmissions: FeedbackSubmission[];
  myFeedback: FeedbackSubmission[];

  // Layout actions
  setPaneCount: (n: number) => void;
  setDockedView: (paneIndex: number, viewKey: string) => void;
  removePane: (paneIndex: number) => void;

  // Notes actions
  addNote: (note: DeveloperNote) => void;
  deleteNote: (id: string) => void;

  // Feature drafts actions
  addFeatureDraft: (draft: FeatureDraft) => void;
  deleteFeatureDraft: (id: string) => void;

  // Feedback actions
  setFeedbackSubmissions: (list: FeedbackSubmission[]) => void;
  setMyFeedback: (list: FeedbackSubmission[]) => void;
  updateFeedbackStatus: (
    id: string,
    status: string,
    dismissReason?: string,
  ) => void;
}

const DEFAULT_DOCKED_VIEWS: string[] = ["member", "doctor"];

export const useDeveloperStore = create<DeveloperState>()(
  persist(
    (set) => ({
      paneCount: 2,
      dockedViews: DEFAULT_DOCKED_VIEWS,
      notes: [],
      featureDrafts: [],
      feedbackSubmissions: [],
      myFeedback: [],

      setPaneCount: (n) =>
        set((state) => {
          const paneCount = Math.max(1, Math.min(4, Math.floor(n)));
          // Keep dockedViews length in sync with paneCount, padding with
          // the default view key when growing.
          const next = [...state.dockedViews];
          while (next.length < paneCount) {
            next.push(DEFAULT_DOCKED_VIEWS[next.length] ?? "member");
          }
          if (next.length > paneCount) {
            next.length = paneCount;
          }
          return { paneCount, dockedViews: next };
        }),

      setDockedView: (paneIndex, viewKey) =>
        set((state) => {
          if (paneIndex < 0 || paneIndex >= state.dockedViews.length)
            return state;
          const dockedViews = [...state.dockedViews];
          dockedViews[paneIndex] = viewKey;
          return { dockedViews };
        }),

      removePane: (paneIndex) =>
        set((state) => {
          if (state.dockedViews.length <= 1)
            return { paneCount: 1, dockedViews: [state.dockedViews[0]] };
          const dockedViews = state.dockedViews.filter(
            (_, i) => i !== paneIndex,
          );
          return { paneCount: dockedViews.length, dockedViews };
        }),

      addNote: (note) => set((state) => ({ notes: [note, ...state.notes] })),

      deleteNote: (id) =>
        set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),

      addFeatureDraft: (draft) =>
        set((state) => ({ featureDrafts: [draft, ...state.featureDrafts] })),

      deleteFeatureDraft: (id) =>
        set((state) => ({
          featureDrafts: state.featureDrafts.filter((d) => d.id !== id),
        })),

      setFeedbackSubmissions: (list) => set({ feedbackSubmissions: list }),

      setMyFeedback: (list) => set({ myFeedback: list }),

      updateFeedbackStatus: (id, status, dismissReason) =>
        set((state) => ({
          feedbackSubmissions: state.feedbackSubmissions.map((f) =>
            f.id === id ? { ...f, status, dismissReason } : f,
          ),
          myFeedback: state.myFeedback.map((f) =>
            f.id === id ? { ...f, status, dismissReason } : f,
          ),
        })),
    }),
    {
      name: "phelp-developer-layout",
      // Only persist the layout; notes, drafts, and feedback are backend-owned.
      partialize: (state) => ({
        paneCount: state.paneCount,
        dockedViews: state.dockedViews,
      }),
    },
  ),
);
