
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
    ArrowUp, ArrowDown, ArrowUpDown
} from "lucide-react";
import { Product } from "@/types/printing";
import { FilterValue } from "@/components/ui/column-filter";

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
    pageSize: number;
    setPageSize: (s: number) => void;
    selectedItems: Map<string, Product>;
    setSelectedItems: React.Dispatch<React.SetStateAction<Map<string, Product>>>;
    updateQty: (id: string, qty: number) => void;
    handlePrint: () => void;
    handleDownloadPdf: () => void;
    handleExportExcel: () => void;
    handlePreviewExcel: () => void;
    handleDeleteAll: () => void;
    handleDeleteSelected: () => void;
    handleDeleteOne: (id: string) => void;
    activeTab: string;
    handleEditProduct: (p: Product) => void;
    canDelete: boolean;
    columnFilters: Record<string, FilterValue | null>;
    setColumnFilters: React.Dispatch<React.SetStateAction<Record<string, FilterValue | null>>>;
    sortColumn: keyof Product;
    sortDirection: 'asc' | 'desc';
    onSort: (col: keyof Product) => void;
}

export const PrintingTable: React.FC<PrintingTableProps> = ({
    products,
    loading,
    totalCount,
    page,
    setPage,
    pageSize,
    setPageSize,
    selectedItems,
    setSelectedItems,
    updateQty,
    handlePrint,
    handleDownloadPdf,
    handleExportExcel,
    handlePreviewExcel,
    handleDeleteAll,
    handleDeleteSelected,
    handleDeleteOne,
    handleEditProduct,
    canDelete,
    columnFilters,
    setColumnFilters,
    sortColumn,
    sortDirection,
    onSort
}) => {
    const isAllSelected = products.length > 0 && products.every(p => selectedItems.has(p.id));

    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            const newMap = new Map(selectedItems);
            products.forEach(p => newMap.set(p.id, p));
            setSelectedItems(newMap);
        } else {
            const newMap = new Map(selectedItems);
            products.forEach(p => newMap.delete(p.id));
            setSelectedItems(newMap);
        }
    };

    const toggleSelectOne = (product: Product) => {
        const newMap = new Map(selectedItems);
        if (newMap.has(product.id)) {
            newMap.delete(product.id);
        } else {
            newMap.set(product.id, product);
        }
        setSelectedItems(newMap);
    };

    const renderHeader = (label: string, colKey: keyof Product, sortable = true, filterable = true) => (
        <TableHead>
            <div className="flex flex-col gap-1.5 cursor-pointer group" onClick={() => sortable && onSort(colKey)}>
                <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 flex items-center gap-1">
                        {label}
                        {sortable && sortColumn === colKey && (
                            sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-600" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        {sortable && sortColumn !== colKey && <ArrowUpDown className="w-3 h-3 text-gray-300 opacity-0 group-hover:opacity-100" />}
                    </span>
                </div>
                {filterable && (
                    <div onClick={e => e.stopPropagation()}>
                        <ColumnFilter
                            title={label}
                            activeFilter={columnFilters[colKey as string]}
                            onApply={(val) => setColumnFilters(prev => ({ ...prev, [colKey]: val }))}
                        />
                    </div>
                )}
            </div>
        </TableHead>
    );

    return (
        <div className="space-y-4">
            {/* Action Bar */}
            <div className="flex flex-wrap justify-between items-center bg-white p-2 rounded border shadow-sm sticky top-0 z-10 gap-2">
                <div className="flex items-center gap-2">
                    <Badge variant="outline">{selectedItems.size} selected</Badge>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <Button onClick={handlePrint} size="sm" className="bg-blue-600 hover:bg-blue-700">
                        <Printer className="w-4 h-4 mr-2" /> Print Labels ({selectedItems.size})
                    </Button>
                    <Button onClick={handleDownloadPdf} variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50">
                        <FileDown className="w-4 h-4 mr-2" /> Download PDF
                    </Button>
                    <Button onClick={handleExportExcel} variant="outline" size="sm" className="text-green-600 border-green-200 hover:bg-green-50">
                        <FileSpreadsheet className="w-4 h-4 mr-2" /> Export Data
                    </Button>
                    <Button onClick={handlePreviewExcel} variant="outline" size="sm">
                        Preview Layout
                    </Button>
                    {canDelete && (
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleDeleteSelected}
                            disabled={selectedItems.size === 0}
                            className={selectedItems.size === 0 ? "hidden" : ""}
                        >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete Selected ({selectedItems.size})
                        </Button>
                    )}
                    {products.length > 0 && canDelete && (
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleDeleteAll}
                            className="bg-red-700 hover:bg-red-800"
                        >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete All
                        </Button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="rounded-md border bg-white overflow-hidden relative">
                <Table>
                    <TableHeader className="bg-gray-50">
                        <TableRow>
                            <TableHead className="w-[40px]">
                                <Checkbox
                                    checked={isAllSelected}
                                    onCheckedChange={toggleSelectAll}
                                />
                            </TableHead>
                            <TableHead className="w-[50px]">No.</TableHead>
                            {renderHeader("SKU", "sku")}
                            {renderHeader("Product Name", "product_name")}
                            {renderHeader("Group", "product_group")}
                            {renderHeader("Lot No", "lot_no")}
                            {renderHeader("Warehouse", "warehouse")}
                            {renderHeader("Note", "note")}
                            {renderHeader("Stock", "stock_qty")}
                            {renderHeader("Print Qty", "print_qty", true, true)}
                            <TableHead className="w-[100px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={11} className="h-24 text-center">
                                    Loading...
                                </TableCell>
                            </TableRow>
                        ) : products.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={11} className="h-24 text-center">
                                    No products found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            products.map((product, index) => (
                                <TableRow key={product.id} className={selectedItems.has(product.id) ? "bg-blue-50" : ""}>
                                    <TableCell>
                                        <Checkbox
                                            checked={selectedItems.has(product.id)}
                                            onCheckedChange={() => toggleSelectOne(product)}
                                        />
                                    </TableCell>
                                    <TableCell>{(page - 1) * pageSize + index + 1}</TableCell>
                                    <TableCell className="font-medium">{product.sku}</TableCell>
                                    <TableCell>{product.product_name}</TableCell>
                                    <TableCell>{product.product_group}</TableCell>
                                    <TableCell>{product.lot_no}</TableCell>
                                    <TableCell>{product.warehouse}</TableCell>
                                    <TableCell>{product.note}</TableCell>
                                    <TableCell>{product.stock_qty ?? 0}</TableCell>
                                    <TableCell>
                                        <Input
                                            type="number"
                                            min="0"
                                            className="w-20 h-8"
                                            value={product.print_qty ?? 0}
                                            onChange={(e) => updateQty(product.id, parseInt(e.target.value) || 0)}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleEditProduct(product)}>
                                                <Pencil className="w-4 h-4 text-gray-500" />
                                            </Button>
                                            {canDelete && (
                                                <Button variant="ghost" size="icon" onClick={() => handleDeleteOne(product.id)}>
                                                    <Trash2 className="w-4 h-4 text-red-500" />
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex justify-center mt-4">
                <PaginationControls
                    currentPage={page}
                    totalCount={totalCount}
                    pageSize={pageSize}
                    totalPages={Math.ceil(totalCount / pageSize)}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                    pageSizeOptions={[10, 20, 50, 100, 200, 500]}
                />
            </div>
        </div>
    );
};
