import type { Edge } from "@xyflow/react";
import type { AppNode } from "./types";
import { RANK } from "./constants";

export type LinkCheck = { ok: true } | { ok: false; reason: string };

export function checkLink(
  source: string | null,
  target: string | null,
  nodes: AppNode[],
  edges: Edge[],
): LinkCheck {
  if (!source || !target) return { ok: false, reason: "Thiếu nút nguồn hoặc đích" };
  if (source === target) return { ok: false, reason: "Không thể nối mục tiêu với chính nó" };

  const s = nodes.find((n) => n.id === source);
  const t = nodes.find((n) => n.id === target);
  if (!s || !t || s.type !== "objective" || t.type !== "objective") {
    return { ok: false, reason: "Chỉ nối giữa các mục tiêu" };
  }

  const diff = RANK[t.data.perspective] - RANK[s.data.perspective];
  if (diff <= 0) {
    return {
      ok: false,
      reason: "Nguyên tắc 03 & 04: Liên kết phải đi từ phương diện thấp lên phương diện cao hơn",
    };
  }
  if (diff > 2) {
    return {
      ok: false,
      reason: "Nguyên tắc 01: Không được nối vượt quá 2 bậc phương diện",
    };
  }
  if (edges.some((e) => e.source === source && e.target === target)) {
    return { ok: false, reason: "Liên kết này đã tồn tại" };
  }
  return { ok: true };
}
