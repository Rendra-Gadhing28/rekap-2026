export type MonthId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type DeckPageId = MonthId | "ending";

export type NavigationDirection = "next" | "previous";

export type TransitionStatus =
  | "idle"
  | "preparing"
  | "animating"
  | "completing";

export type ContentGateStatus =
  | "content-active"
  | "content-in-progress"
  | "content-complete"
  | "flip-ready";

export type AutoplayStatus =
  | "idle"
  | "preparing"
  | "countdown"
  | "playing"
  | "paused"
  | "completed";

export type TemplateKind =
  | "wheel"
  | "parallax"
  | "stack"
  | "table"
  | "film"
  | "mosaic"
  | "ending";

export interface PhotoItem {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  date?: string;
  title?: string;
  caption?: string;
  note?: string;
  location?: string;
  focalPoint?: string;
  grayscaleByDefault?: boolean;
}

export type TemplateConfig =
  | {
      kind: "wheel";
      direction: "cw" | "ccw";
      align: "left" | "right";
    }
  | {
      kind: "parallax";
      rows: 2 | 3;
      stripsPerRow?: number;
    }
  | {
      kind: "stack";
      angled: boolean;
    }
  | {
      kind: "table";
      textured: boolean;
    }
  | {
      kind: "film";
      direction: "ltr" | "rtl";
    }
  | {
      kind: "mosaic";
      columnsMobile?: number;
      columnsDesktop?: number;
    }
  | {
      kind: "ending";
      closingNotePlaceholder: string;
    };

export interface MonthConfig {
  id: MonthId;
  name: string;
  shortName: string;
  route: string;
  title: string;
  subtitle: string;
  story: string;
  background: string;
  template: TemplateKind;
  templateConfig?: TemplateConfig;
  direction?: "cw" | "ccw" | "ltr" | "rtl";
  align?: "left" | "right";
  rows?: number;
  angled?: boolean;
  textured?: boolean;
  photos: PhotoItem[];
}

export interface EndingPageConfig {
  id: "ending";
  name: string;
  shortName: string;
  route: string;
  title: string;
  subtitle: string;
  story: string;
  background: string;
  template: "ending";
  photos: PhotoItem[];
}

export type DeckPageConfig = MonthConfig | EndingPageConfig;

export interface MonthNavItem {
  id: MonthId;
  shortName: string;
  name: string;
  route: string;
}
