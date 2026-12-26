import type { Node } from "@xyflow/react";

export type Perspective = "financial" | "customer" | "process" | "learning";

export interface ObjectiveData extends Record<string, unknown> {
  objectiveId: string;
  order: number;
  title: string;
  perspective: Perspective;
}

export interface LaneData extends Record<string, unknown> {
  perspective: Perspective;
  label: string;
}

export type ObjectiveNode = Node<ObjectiveData, "objective">;
export type LaneNode = Node<LaneData, "lane">;
export type AppNode = ObjectiveNode | LaneNode;

export function toPerspectiveKey(p: string): Perspective {
  if (p.includes("Tài chính")) return "financial";
  if (p.includes("Khách hàng")) return "customer";
  if (p.includes("Quy trình")) return "process";
  return "learning";
}
