import { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface TreeItem {
  group_id: string;
  group_name: string;
  misa_code?: string;
  inactive?: boolean;
  parent_id?: string | null;
  children?: TreeItem[];
  level?: number;
}

interface MasterDataTreeViewProps {
  data: TreeItem[];
  onEdit?: (item: TreeItem) => void;
  onDelete?: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  renderExtra?: (item: TreeItem) => React.ReactNode;
}

const TreeRow = ({
  item,
  level = 0,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
  renderExtra,
}: {
  item: TreeItem;
  level: number;
  onEdit?: (item: TreeItem) => void;
  onDelete?: (id: string) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  renderExtra?: (item: TreeItem) => React.ReactNode;
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasChildren = item.children && item.children.length > 0;

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          "group flex items-center py-2 px-4 hover:bg-slate-50 border-b border-slate-100 transition-all duration-200",
          item.inactive && "opacity-60 bg-slate-50/50",
        )}
      >
        {/* Indent Lines */}
        {Array.from({ length: level }).map((_, i) => (
          <div
            key={i}
            className="w-8 flex-shrink-0 flex justify-center h-full relative"
          >
            <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-200" />
          </div>
        ))}

        {/* Toggle Button */}
        <div className="w-8 flex-shrink-0 flex items-center justify-center">
          {hasChildren ? (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-slate-200 rounded-md transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-500" />
              )}
            </button>
          ) : (
            <div className="w-4 h-4 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
            </div>
          )}
        </div>

        {/* Icon */}
        <div className="mr-3 text-slate-400">
          {hasChildren ? (
            isExpanded ? (
              <FolderOpen className="h-4 w-4 text-amber-500/80" />
            ) : (
              <Folder className="h-4 w-4 text-amber-500/80" />
            )
          ) : (
            <Tag className="h-4 w-4 text-slate-400" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 flex items-center justify-between min-w-0">
          <div className="flex flex-col min-w-0 pr-4">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="font-semibold text-slate-800 truncate">
                {item.group_name}
              </span>
              {item.misa_code && (
                <code className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-mono">
                  {item.misa_code}
                </code>
              )}
              {item.inactive && (
                <Badge
                  variant="outline"
                  className="text-[9px] py-0 px-1.5 bg-slate-50 text-slate-400 border-slate-200"
                >
                  Ngừng dùng
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {renderExtra && renderExtra(item)}
            {canEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-emerald-600 hover:bg-emerald-50"
                onClick={() => onEdit?.(item)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
            {canDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-500 hover:bg-red-50"
                onClick={() => onDelete?.(item.group_id)}
              >
                <Tag className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="flex flex-col">
          {item.children!.map((child) => (
            <TreeRow
              key={child.group_id}
              item={child}
              level={level + 1}
              onEdit={onEdit}
              onDelete={onDelete}
              canEdit={canEdit}
              canDelete={canDelete}
              renderExtra={renderExtra}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const MasterDataTreeView = ({
  data,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = true,
  renderExtra,
}: MasterDataTreeViewProps) => {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
        <Folder className="h-10 w-10 text-slate-200 mx-auto mb-3" />
        <p className="text-slate-400 text-sm italic">
          Không có dữ liệu hiển thị
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col border rounded-xl overflow-hidden bg-white shadow-sm">
      <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Cấu trúc phân cấp
        </span>
        <div className="flex items-center gap-4 text-[10px] text-slate-400 font-medium">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-amber-500/80" />
            <span>Nhóm cha/con</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-slate-300" />
            <span>Mục chi tiết</span>
          </div>
        </div>
      </div>
      <div className="divide-y divide-slate-100">
        {data.map((item) => (
          <TreeRow
            key={item.group_id}
            item={item}
            level={0}
            onEdit={onEdit}
            onDelete={onDelete}
            canEdit={canEdit}
            canDelete={canDelete}
            renderExtra={renderExtra}
          />
        ))}
      </div>
    </div>
  );
};
