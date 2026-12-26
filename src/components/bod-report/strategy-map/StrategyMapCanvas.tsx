import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Controls,
  Handle,
  MarkerType,
  NodeToolbar,
  Position,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Link2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { AppNode, LaneNode, ObjectiveData, ObjectiveNode } from "./types";
import { EDGE_COLOR, LABEL_W, NODE_H, NODE_W, THEME } from "./constants";
import { buildNodes } from "./layout";
import { checkLink, findOrphans } from "./rules";

interface MapActionsCtx {
  startLink: (nodeId: string) => void;
  askDelete: (nodeId: string) => void;
  linkFrom: string | null;
  readOnly?: boolean;
}

const ActionsContext = createContext<MapActionsCtx>({
  startLink: () => {},
  askDelete: () => {},
  linkFrom: null,
  readOnly: false,
});

function LaneNodeView({ data }: NodeProps<LaneNode>) {
  const t = THEME[data.perspective];
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#ffffff",
        borderRadius: 12,
        border: "1px solid #e2e8f0",
        boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: LABEL_W,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          writingMode: "vertical-rl",
          transform: "rotate(180deg)",
          fontWeight: 700,
          fontSize: 12,
          letterSpacing: "0.06em",
          color: t.lane,
          borderRight: "1px solid #f1f5f9",
        }}
      >
        {data.label}
      </div>
    </div>
  );
}

function ObjectiveNodeView({ id, data, selected }: NodeProps<ObjectiveNode>) {
  const t = THEME[data.perspective];
  const a = useContext(ActionsContext);
  const [hover, setHover] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const isSource = a.linkFrom === id;

  const enter = () => {
    window.clearTimeout(timer.current);
    setHover(true);
  };
  const leave = () => {
    timer.current = window.setTimeout(() => setHover(false), 150);
  };

  return (
    <div
      onMouseEnter={enter}
      onMouseLeave={leave}
      title={data.title}
      style={{
        width: NODE_W,
        minHeight: NODE_H,
        background: t.bg,
        borderRadius: 10,
        padding: "10px 12px",
        border: `1px solid ${isSource || selected ? t.lane : "rgba(15,23,42,0.08)"}`,
        boxShadow: isSource
          ? `0 0 0 3px ${t.lane}55`
          : selected
            ? `0 0 0 2px ${t.lane}`
            : "0 1px 2px rgba(15,23,42,0.06)",
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
      }}
    >
      <span
        style={{
          background: t.lane,
          color: "#fff",
          borderRadius: 999,
          minWidth: 22,
          height: 22,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 11,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {data.order}
      </span>
      <span
        style={{
          fontSize: 12,
          lineHeight: "16px",
          fontWeight: 500,
          color: "#0f172a",
          display: "-webkit-box",
          WebkitLineClamp: 3,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {data.title}
      </span>

      {/* source ở mép trên, target ở mép dưới: nguyên nhân nối lên kết quả */}
      <Handle
        id="out"
        type="source"
        position={Position.Top}
        style={{ width: 9, height: 9, background: EDGE_COLOR, border: "2px solid #fff" }}
      />
      <Handle
        id="in"
        type="target"
        position={Position.Bottom}
        style={{ width: 9, height: 9, background: EDGE_COLOR, border: "2px solid #fff" }}
      />

      {!a.readOnly && (
        <NodeToolbar
          isVisible={hover || selected}
          position={Position.Right}
          align="start"
          onMouseEnter={enter}
          onMouseLeave={leave}
        >
          <div className="flex flex-col gap-1 bg-background border border-border rounded-lg p-1 shadow-md">
            <button
              type="button"
              title="Nối liên kết Nhân – Quả"
              onClick={(e) => {
                e.stopPropagation();
                a.startLink(id);
              }}
              className="p-1.5 rounded hover:bg-muted text-foreground"
            >
              <Link2 className="h-3.5 w-3.5 text-violet-600" />
            </button>
            <button
              type="button"
              title="Xóa mục tiêu"
              onClick={(e) => {
                e.stopPropagation();
                a.askDelete(id);
              }}
              className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </NodeToolbar>
      )}
    </div>
  );
}

const nodeTypes = { lane: LaneNodeView, objective: ObjectiveNodeView };

const defaultEdgeOptions = {
  type: "default",
  zIndex: 2,
  markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR },
  style: { stroke: EDGE_COLOR, strokeWidth: 1.75, strokeDasharray: "6 4" },
};

export interface StrategyMapCanvasProps {
  objectives: ObjectiveData[];
  savedEdges: Edge[];
  onEdgesSync?: (edges: Edge[]) => void;
  onSelectObjective?: (objectiveId: string) => void;
  onDeleteObjective?: (objectiveId: string) => void;
  readOnly?: boolean;
}

function CanvasInner({
  objectives,
  savedEdges,
  onEdgesSync,
  onSelectObjective,
  onDeleteObjective,
  readOnly,
}: StrategyMapCanvasProps) {
  const initialNodes = useMemo(() => buildNodes(objectives), [objectives]);
  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(savedEdges);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const rf = useReactFlow<AppNode, Edge>();
  const orphanList = useMemo(() => findOrphans(nodes, edges), [nodes, edges]);

  const handleExportPng = async () => {
    if (!canvasWrapRef.current) return;
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(canvasWrapRef.current, { backgroundColor: "#f5f6fa", scale: 2 });
      const link = document.createElement("a");
      link.download = `ban-do-chien-luoc-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast.success("Đã xuất ảnh PNG Bản đồ Chiến lược.");
    } catch {
      toast.error("Không thể xuất ảnh PNG.");
    }
  };

  useEffect(() => {
    setNodes(buildNodes(objectives));
  }, [objectives, setNodes]);

  useEffect(() => {
    setEdges(savedEdges);
  }, [savedEdges, setEdges]);

  const syncEdges = useCallback(
    (next: Edge[]) => {
      onEdgesSync?.(next);
    },
    [onEdgesSync],
  );

  const isValidConnection = useCallback(
    (c: Connection | Edge) => checkLink(c.source, c.target, rf.getNodes(), rf.getEdges()).ok,
    [rf],
  );

  const onConnect = useCallback(
    (c: Connection) => {
      const check = checkLink(c.source, c.target, rf.getNodes(), rf.getEdges());
      if (!check.ok) {
        toast.warning(check.reason);
        return;
      }
      setEdges((es) => {
        const next = addEdge({ ...c, id: `edge-${Date.now()}` }, es);
        syncEdges(next);
        return next;
      });
      toast.success("Đã tạo liên kết Nhân – Quả.");
    },
    [rf, setEdges, syncEdges],
  );

  const onNodeClick = useCallback(
    (_: unknown, node: AppNode) => {
      if (node.type !== "objective") return;
      if (!linkFrom) {
        onSelectObjective?.(node.id);
        return;
      }
      const r = checkLink(linkFrom, node.id, rf.getNodes(), rf.getEdges());
      if (r.ok) {
        setEdges((es) => {
          const next = addEdge(
            { id: `edge-${Date.now()}`, source: linkFrom, target: node.id },
            es,
          );
          syncEdges(next);
          return next;
        });
        toast.success("Đã tạo liên kết Nhân – Quả.");
      } else {
        toast.warning(r.reason);
      }
      setLinkFrom(null);
    },
    [linkFrom, onSelectObjective, rf, setEdges, syncEdges],
  );

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLinkFrom(null);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => rf.fitView({ padding: 0.08 }));
    return () => cancelAnimationFrame(id);
  }, [rf, initialNodes]);

  const actionsValue = useMemo<MapActionsCtx>(
    () => ({
      startLink: (nodeId: string) => {
        setLinkFrom(nodeId);
        toast.info("Chọn mục tiêu ở tầng cao hơn để nối liên kết (bấm Esc để hủy).");
      },
      askDelete: (nodeId: string) => {
        const relatedCount = edges.filter(
          (e) => e.source === nodeId || e.target === nodeId,
        ).length;
        if (
          relatedCount > 0 &&
          !window.confirm(`Xóa mục tiêu này sẽ xóa kèm ${relatedCount} liên kết. Tiếp tục?`)
        ) {
          return;
        }
        onDeleteObjective?.(nodeId);
        setEdges((es) => {
          const next = es.filter((e) => e.source !== nodeId && e.target !== nodeId);
          syncEdges(next);
          return next;
        });
      },
      linkFrom,
      readOnly,
    }),
    [edges, linkFrom, onDeleteObjective, readOnly, setEdges, syncEdges],
  );

  return (
    <ActionsContext.Provider value={actionsValue}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            {linkFrom
              ? "Đang ở chế độ nối: bấm vào mục tiêu tầng cao hơn để tạo liên kết (Esc để hủy)."
              : "Kéo từ chấm tím trên thẻ lên thẻ tầng trên, hoặc rê chuột vào thẻ → bấm biểu tượng 🔗 để nối. Chọn cạnh + Delete để xóa."}
          </span>
          <div className="flex items-center gap-2">
            {orphanList.length > 0 && (
              <span
                className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-medium"
                title={orphanList.map((o) => `${o.title}: ${o.reason}`).join("\n")}
              >
                ⚠ {orphanList.length} mục tiêu thiếu liên kết (NT2)
              </span>
            )}
            <button
              type="button"
              onClick={handleExportPng}
              className="px-2 py-0.5 rounded border border-border bg-background text-foreground hover:bg-muted"
            >
              Xuất PNG
            </button>
            {linkFrom && (
              <button
                type="button"
                onClick={() => setLinkFrom(null)}
                className="px-2 py-0.5 rounded border border-border bg-background text-foreground hover:bg-muted"
              >
                Hủy nối (Esc)
              </button>
            )}
          </div>
        </div>
        <div ref={canvasWrapRef} style={{ height: "68vh", minHeight: 540, background: "#f5f6fa", borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={(changes) => {
              onEdgesChange(changes);
              if (changes.some((c) => c.type === "remove")) {
                setTimeout(() => syncEdges(rf.getEdges()), 0);
              }
            }}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            nodesDraggable={!readOnly}
            nodesConnectable={!readOnly}
            elementsSelectable={!readOnly}
            deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
            minZoom={0.2}
            maxZoom={2}
            fitView
          >
            <Controls showInteractive={false} position="top-right" orientation="horizontal" />
          </ReactFlow>
        </div>
      </div>
    </ActionsContext.Provider>
  );
}

export function StrategyMapCanvas(props: StrategyMapCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
