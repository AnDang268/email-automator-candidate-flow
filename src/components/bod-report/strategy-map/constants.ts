import type { Perspective } from "./types";

export const LANE_ORDER: Perspective[] = ["financial", "customer", "process", "learning"];

export const RANK: Record<Perspective, number> = {
  learning: 0,
  process: 1,
  customer: 2,
  financial: 3,
};

export const LABEL: Record<Perspective, string> = {
  financial: "TÀI CHÍNH",
  customer: "KHÁCH HÀNG",
  process: "QUY TRÌNH",
  learning: "HỌC HỎI & PHÁT TRIỂN",
};

export const THEME: Record<Perspective, { lane: string; bg: string }> = {
  financial: { lane: "#FFBE2E", bg: "#FFF4DD" },
  customer: { lane: "#00A32E", bg: "#E5F8EB" },
  process: { lane: "#1067E8", bg: "#E4EEFD" },
  learning: { lane: "#F27F3D", bg: "#FDEBDD" },
};

export const EDGE_COLOR = "#7C5CF5";

export const LANE_W = 1120;
export const LABEL_W = 56;
export const NODE_W = 220;
export const NODE_H = 84;
export const GAP = 24;
export const PAD = 16;
export const LANE_GAP = 16;
export const LANE_MIN_H = 130;
