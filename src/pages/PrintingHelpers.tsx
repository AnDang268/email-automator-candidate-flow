
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ColumnFilter } from "@/components/ui/column-filter";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
    Printer, Trash2, FileDown, RefreshCcw, Pencil, FileSpreadsheet,
    LayoutList, History, ArrowUp, ArrowDown, ArrowUpDown
} from "lucide-react";
import { Product, ColumnFilterState } from "@/types/printing";
import { FilterValue } from "@/components/ui/column-filter";

// Re-export helper types if needed locally, or just use from @/types/printing

interface PrintingFiltersProps {
    productGroups: string[];
    selectedGroup: string;
    setSelectedGroup: (val: string) => void;
    lotNos: string[];
    selectedLot: string;
    setSelectedLot: (val: string) => void;
    warehouses: string[];
    selectedWarehouse: string;
    setSelectedWarehouse: (val: string) => void;
    searchTerm: string;
    setSearchTerm: (val: string) => void;
    handleApplyFilter: () => void;
    fromDate?: string;
    setFromDate?: (date: string) => void;
    toDate?: string;
    setToDate?: (date: string) => void;
    notes: string[];
    selectedNote: string;
    setSelectedNote: (val: string) => void;
    stockFilter?: string;
    setStockFilter?: (val: string) => void;
    onClear: () => void;
}

export const PrintingFilters: React.FC<PrintingFiltersProps> = ({
    productGroups,
    selectedGroup,
    setSelectedGroup,
    lotNos,
    selectedLot,
    setSelectedLot,
    warehouses,
    selectedWarehouse,
    setSelectedWarehouse,
    searchTerm,
    setSearchTerm,
    handleApplyFilter,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    notes,
    selectedNote,
    setSelectedNote,
    stockFilter,
    setStockFilter,
    onClear
}) => {
    return (
        <div className="bg-white p-4 rounded border shadow-sm mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
                {/* Search */}
                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Search</label>
                    <div className="relative">
                        <Input
                            placeholder="SKU, Product Name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    handleApplyFilter();
                                }
                            }}
                        />
                    </div>
                </div>

                {/* Filters */}
                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Product Group</label>
                    <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                        <SelectTrigger className="bg-white">
                            <SelectValue placeholder="All Groups" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Groups</SelectItem>
                            {productGroups.filter(x => x && x.trim() !== "").map(g => (
                                <SelectItem key={g} value={g}>{g}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Warehouse</label>
                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                        <SelectTrigger className="bg-white">
                            <SelectValue placeholder="All Warehouses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Warehouses</SelectItem>
                            {warehouses.filter(x => x && x.trim() !== "").map(w => (
                                <SelectItem key={w} value={w}>{w}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Lot No</label>
                    <Select value={selectedLot} onValueChange={setSelectedLot}>
                        <SelectTrigger className="bg-white">
                            <SelectValue placeholder="All Lots" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Lots</SelectItem>
                            {lotNos.filter(x => x && x.trim() !== "").map(l => (
                                <SelectItem key={l} value={l}>{l}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Note (Sheet)</label>
                    <Select value={selectedNote} onValueChange={setSelectedNote}>
                        <SelectTrigger className="bg-white">
                            <SelectValue placeholder="All Notes" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Notes</SelectItem>
                            {notes.filter(x => x && x.trim() !== "").map(n => (
                                <SelectItem key={n} value={n}>{n}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Stock Filter - Only show if props provided */}
                {stockFilter && setStockFilter && (
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">Stock Status</label>
                        <Select value={stockFilter} onValueChange={setStockFilter}>
                            <SelectTrigger className="bg-white">
                                <SelectValue placeholder="All Stock" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Stock Levels</SelectItem>
                                <SelectItem value="in_stock">In Stock ({'>'} 0)</SelectItem>
                                <SelectItem value="out_of_stock">Out of Stock (0)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}

                {/* Action Button */}
                <div className="flex justify-end gap-2 lg:col-start-6">
                    <Button
                        onClick={onClear}
                        variant="outline"
                        className="w-full text-red-600 border-red-200 hover:bg-red-50"
                        title="Reset all search and filter conditions"
                    >
                        <RefreshCcw className="w-4 h-4 mr-2" /> Clear
                    </Button>
                    <Button onClick={handleApplyFilter} variant="default" className="bg-blue-600 hover:bg-blue-700 w-full">
                        Apply Filters
                    </Button>
                </div>
            </div>
        </div>
    );
};

interface PrintingTableProps {
    products: Product[];
    loading: boolean;
    totalCount: number;
    page: number;
    setPage: (p: number) => void;
    setPage: (p: number) => void;
    pageSize: number;
    setPageSize: (s: number) => void;
    selectedItems: Map<string, Product>;
    // ... (start of component)
    export const PrintingTable: React.FC<PrintingTableProps> = ({
    products,
    loading,
    totalCount,
    page,
    setPage,
    pageSize,
    setPageSize,
// ... (in return)
                <PaginationControls
                    currentPage = { page }
totalCount = { totalCount }
pageSize = { pageSize }
totalPages = { Math.ceil(totalCount / pageSize) }
onPageChange = { setPage }
onPageSizeChange = { setPageSize }
pageSizeOptions = { [10, 20, 50, 100, 200, 500]}
    />
