import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Filter, X } from "lucide-react";

export type FilterOperator = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "ilike" | "is_empty" | "is_not_empty";

export interface FilterValue {
    value: string;
    operator: FilterOperator;
}

interface ColumnFilterProps {
    title: string;
    activeFilter?: FilterValue | null;
    onApply: (filter: FilterValue | null) => void;
    options?: { label: string; value: string }[]; // Optional preset options for select
    type?: "text" | "number" | "select";
}

export function ColumnFilter({
    title,
    activeFilter,
    onApply,
    options,
    type = "text",
}: ColumnFilterProps) {
    const [open, setOpen] = useState(false);
    const [operator, setOperator] = useState<FilterOperator>(
        activeFilter?.operator || (type === "text" ? "ilike" : "eq")
    );
    const [value, setValue] = useState(activeFilter?.value || "");

    const handleApply = () => {
        const isNullCheck = operator === 'is_empty' || operator === 'is_not_empty';
        if (!value && !isNullCheck) {
            // If value is empty and not a null-check operator, clear the filter
            onApply(null);
        } else {
            onApply({ value, operator });
        }
        setOpen(false);
    };

    const handleClear = () => {
        setValue("");
        setOperator(type === "text" ? "ilike" : "eq");
        onApply(null);
        setOpen(false);
    };

    const isActive = !!activeFilter;

    // Translation mapping for VN
    const operatorLabels: Record<string, string> = {
        eq: "Bằng (Equals)",
        neq: "Khác (Not Equals)",
        ilike: "Chứa (Contains)",
        gt: "Lớn hơn (>)",
        gte: "Lớn hơn hoặc bằng (>=)",
        lt: "Nhỏ hơn (<)",
        lte: "Nhỏ hơn hoặc bằng (<=)",
        is_empty: "Trống (Empty/Null)",
        is_not_empty: "Có dữ liệu (Not Empty)"
    };

    const validOperators: FilterOperator[] = type === 'number'
        ? ['eq', 'gt', 'lt', 'gte', 'lte', 'neq', 'is_empty', 'is_not_empty']
        : ['ilike', 'eq', 'neq', 'is_empty', 'is_not_empty'];

    const showInput = operator !== 'is_empty' && operator !== 'is_not_empty';

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <div className="flex items-center space-x-1 cursor-pointer hover:text-primary group">
                    <span>{title}</span>
                    <Button
                        variant="ghost"
                        size="icon"
                        className={`h-6 w-6 p-0 ${isActive ? "text-primary bg-primary/10" : "text-muted-foreground opacity-50 group-hover:opacity-100"}`}
                    >
                        <Filter className="h-3 w-3" />
                    </Button>
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4" align="start">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h4 className="font-medium leading-none">{title}</h4>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setOpen(false)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                    <div className="space-y-2">
                        <Label>Điều kiện (Condition)</Label>
                        <Select value={operator} onValueChange={(v) => setOperator(v as FilterOperator)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {validOperators.map(op => (
                                    <SelectItem key={op} value={op}>{operatorLabels[op]}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {showInput && (
                        <div className="space-y-2">
                            <Label>Giá trị (Value)</Label>
                            {type === 'select' && options ? (
                                <Select value={value} onValueChange={setValue}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Chọn giá trị" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.map(opt => (
                                            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <Input
                                    type={type === 'number' ? 'number' : 'text'}
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    placeholder="Nhập giá trị..."
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleApply();
                                    }}
                                />
                            )}
                        </div>
                    )}
                    <div className="flex justify-between pt-2">
                        <Button variant="outline" size="sm" onClick={handleClear}>
                            Bỏ lọc
                        </Button>
                        <Button size="sm" onClick={handleApply}>
                            Áp dụng
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
