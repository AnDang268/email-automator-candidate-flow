import type { AppNode, ObjectiveData } from "./types";
import {
  GAP,
  LABEL,
  LABEL_W,
  LANE_GAP,
  LANE_MIN_H,
  LANE_ORDER,
  LANE_W,
  NODE_H,
  NODE_W,
  PAD,
} from "./constants";

export interface SavedPos {
  id: string;
  objectiveId: string;
  x: number;
  y: number;
}

export function buildNodes(objs: ObjectiveData[], saved: SavedPos[] = []): AppNode[] {
  const out: AppNode[] = [];
  const savedBy = new Map(saved.map((s) => [s.objectiveId, s]));
  const innerW = LANE_W - LABEL_W - PAD * 2;
  const perRow = Math.max(1, Math.floor((innerW + GAP) / (NODE_W + GAP)));
  let y = 0;

  for (const p of LANE_ORDER) {
    const list = objs.filter((o) => o.perspective === p).sort((a, b) => a.order - b.order);
    const rows = Math.max(1, Math.ceil(list.length / perRow));
    const h = Math.max(LANE_MIN_H, PAD * 2 + rows * NODE_H + (rows - 1) * GAP);
    const laneId = `lane-${p}`;

    out.push({
      id: laneId,
      type: "lane",
      position: { x: 0, y },
      data: { perspective: p, label: LABEL[p] },
      style: { width: LANE_W, height: h },
      draggable: false,
      selectable: false,
      connectable: false,
    });

    list.forEach((o, i) => {
      const s = savedBy.get(o.objectiveId);
      out.push({
        id: s?.id ?? o.objectiveId,
        type: "objective",
        parentId: laneId,
        extent: "parent",
        position: s
          ? { x: s.x, y: s.y }
          : {
              x: LABEL_W + PAD + (i % perRow) * (NODE_W + GAP),
              y: PAD + Math.floor(i / perRow) * (NODE_H + GAP),
            },
        data: o,
      });
    });

    y += h + LANE_GAP;
  }
  return out;
}
