"use client";

import { create } from "zustand";
import type {
  ContentGateStatus,
  DeckPageId,
  MonthId,
  NavigationDirection,
  TransitionStatus,
} from "@/types/memory";

export function isValidMonthId(id: number): id is MonthId {
  return Number.isInteger(id) && id >= 1 && id <= 12;
}

interface AppState {
  activeMonth: MonthId;
  activeDeckId: DeckPageId;
  previousMonth: MonthId | null;
  targetMonth: MonthId | null;
  direction: NavigationDirection | null;
  transitionStatus: TransitionStatus;
  contentGateStatus: ContentGateStatus;
  isTransitioning: boolean;
  isProgrammaticJump: boolean;
  isPendantLight: boolean;

  setActiveMonth: (month: number) => void;
  setActiveDeckId: (deckId: DeckPageId) => void;
  setContentGateStatus: (status: ContentGateStatus) => void;
  setIsProgrammaticJump: (value: boolean) => void;
  goToMonth: (monthId: number) => boolean;
  goToNextMonth: () => boolean;
  goToPreviousMonth: () => boolean;
  beginTransition: () => void;
  completeTransition: () => void;
  cancelTransition: () => void;
  setIsTransitioning: (value: boolean) => void;
  setIsPendantLight: (value: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  activeMonth: 1,
  activeDeckId: 1,
  previousMonth: null,
  targetMonth: null,
  direction: null,
  transitionStatus: "idle",
  contentGateStatus: "content-active",
  isTransitioning: false,
  isProgrammaticJump: false,
  isPendantLight: false,

  setActiveMonth: (month) => {
    if (!isValidMonthId(month)) return;
    set((state) => {
      if (state.activeMonth === month && state.activeDeckId === month) {
        return state;
      }
      return {
        previousMonth:
          state.activeMonth !== month ? state.activeMonth : state.previousMonth,
        activeMonth: month,
        activeDeckId: month,
      };
    });
  },

  setActiveDeckId: (deckId) => {
    if (deckId === "ending") {
      set((state) => {
        if (state.activeDeckId === "ending") return state;
        return { activeDeckId: "ending" };
      });
      return;
    }
    if (!isValidMonthId(deckId)) return;
    set((state) => {
      if (state.activeMonth === deckId && state.activeDeckId === deckId) {
        return state;
      }
      return {
        previousMonth:
          state.activeMonth !== deckId ? state.activeMonth : state.previousMonth,
        activeMonth: deckId,
        activeDeckId: deckId,
      };
    });
  },

  setContentGateStatus: (status) =>
    set((state) =>
      state.contentGateStatus === status ? state : { contentGateStatus: status }
    ),

  goToMonth: (monthId) => {
    const { activeMonth, transitionStatus } = get();
    if (transitionStatus !== "idle") return false;
    if (!isValidMonthId(monthId)) return false;
    if (monthId === activeMonth) return false;

    const direction: NavigationDirection =
      monthId > activeMonth ? "next" : "previous";

    set({
      targetMonth: monthId,
      direction,
      transitionStatus: "preparing",
      isTransitioning: true,
    });
    return true;
  },

  goToNextMonth: () => {
    const { activeMonth, goToMonth } = get();
    if (activeMonth >= 12) return false;
    return goToMonth(activeMonth + 1);
  },

  goToPreviousMonth: () => {
    const { activeMonth, goToMonth } = get();
    if (activeMonth <= 1) return false;
    return goToMonth(activeMonth - 1);
  },

  beginTransition: () => {
    const { transitionStatus } = get();
    if (transitionStatus !== "preparing") return;
    set({ transitionStatus: "animating" });
  },

  completeTransition: () => {
    const { activeMonth, targetMonth, transitionStatus } = get();
    if (transitionStatus === "idle") return;

    set({ transitionStatus: "completing" });
    set({
      previousMonth: targetMonth && targetMonth !== activeMonth ? activeMonth : get().previousMonth,
      activeMonth: targetMonth ?? activeMonth,
      targetMonth: null,
      direction: null,
      transitionStatus: "idle",
      isTransitioning: false,
    });
  },

  cancelTransition: () => {
    set({
      targetMonth: null,
      direction: null,
      transitionStatus: "idle",
      isTransitioning: false,
    });
  },

  setIsTransitioning: (value) =>
    set((state) => {
      const nextStatus: TransitionStatus = value ? "animating" : "idle";
      if (
        state.isTransitioning === value &&
        state.transitionStatus === nextStatus
      ) {
        return state;
      }
      return {
        isTransitioning: value,
        transitionStatus: nextStatus,
      };
    }),

  setIsProgrammaticJump: (value) =>
    set((state) =>
      state.isProgrammaticJump === value ? state : { isProgrammaticJump: value }
    ),

  setIsPendantLight: (value) =>
    set((state) =>
      state.isPendantLight === value ? state : { isPendantLight: value }
    ),
}));
