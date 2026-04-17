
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
import React, { memo, useCallback } from "react";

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

interface PrintingTableRowProps {
    product: Product;
    index: number;
    page: number;
    pageSize: number;
    isSelected: boolean;
    onToggle: (p: Product) => void;
    onUpdateQty: (id: string, qty: number) => void;
    onEdit: (p: Product) => void;
    onDelete: (id: string) => void;
    canDelete: boolean;
}

const PrintingTableRow = memo(({ 
    product, index, page, pageSize, isSelected, onToggle, onUpdateQty, onEdit, onDelete, canDelete 
}: PrintingTableRowProps) => {
    return (
        <TableRow className={isSelected ? "bg-blue-50/50" : "hover:bg-slate-50 transition-colors"}>
            <TableCell>
                <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggle(product)}
                />
            </TableCell>
            <TableCell className="text-slate-400 font-medium text-xs">{(page - 1) * pageSize + index + 1}</TableCell>
            <TableCell className="font-bold text-blue-700">{product.sku}</TableCell>
            <TableCell className="font-semibold text-slate-700">{product.product_name}</TableCell>
            <TableCell className="text-xs text-slate-500">{product.product_group}</TableCell>
            <TableCell className="text-xs font-medium text-slate-600 italic bg-amber-50/30 px-2 py-0.5 rounded border border-amber-100/50">{product.lot_no}</TableCell>
            <TableCell className="text-xs text-slate-500">{product.warehouse}</TableCell>
            <TableCell className="text-xs text-slate-500">{product.weight || "-"}</TableCell>
            <TableCell className="text-xs text-slate-400 font-bold">{product.unit || "-"}</TableCell>
            <TableCell className="text-[10px] text-slate-400 truncate max-w-[100px]">{product.note}</TableCell>
            <TableCell className="text-xs font-bold text-slate-600">{product.stock_qty ?? 0}</TableCell>
            <TableCell>
                <Input
                    type="number"
                    min="0"
                    className="w-16 h-8 text-xs font-black border-slate-200 focus:ring-1 focus:ring-blue-500"
                    value={product.print_qty ?? 0}
                    onChange={(e) => onUpdateQty(product.id, parseInt(e.target.value) || 0)}
                />
            </TableCell>
            <TableCell>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-blue-50 hover:text-blue-600" onClick={() => onEdit(product)}>
                        <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    {canDelete && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={() => onDelete(product.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                    )}
                </div>
            </TableCell>
        </TableRow>
    );
});

export const PrintingTable: React.FC<PrintingTableProps> = ({
    products,
    loading,
    totalCount,
    page,
    setPage,
    pageSize,
    selectedItems,
    setSelectedItems,
    updateQty,
    handlePrint,
    handleDownloadPdf,
    handleExportExcel,
    handleDeleteAll,
    handleDeleteSelected,
    handleDeleteOne,
    activeTab,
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

    const toggleSelectOne = useCallback((product: Product) => {
        setSelectedItems(prev => {
            const newMap = new Map(prev);
            if (newMap.has(product.id)) {
                newMap.delete(product.id);
            } else {
                newMap.set(product.id, product);
            }
            return newMap;
        });
    }, [setSelectedItems]);

    const renderHeader = (label: string, colKey: keyof Product, sortable = true, filterable = true) => (
        <TableHead className="bg-slate-50 border-b border-slate-100">
            <div className="flex flex-col gap-1.5 cursor-pointer group" onClick={() => sortable && onSort(colKey)}>
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                        {label}
                        {sortable && sortColumn === colKey && (
                            sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />
                        )}
                        {sortable && sortColumn !== colKey && <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />}
                    </span>
                </div>
                {filterable && (
                    <div onClick={e => e.stopPropagation()} className="mt-1">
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
            <div className="flex flex-wrap justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm gap-3">
                <div className="flex items-center gap-3">
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-100 font-black uppercase text-[10px] tracking-wider px-3">{selectedItems.size} items selected</Badge>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <Button onClick={handlePrint} size="sm" className="bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-200 font-bold uppercase text-[10px] tracking-widest px-4">
                        <Printer className="w-4 h-4 mr-2" /> Print Labels
                    </Button>
                    <Button onClick={handleDownloadPdf} variant="outline" size="sm" className="text-red-600 border-red-100 hover:bg-red-50 font-bold uppercase text-[10px] tracking-widest px-4">
                        <FileDown className="w-4 h-4 mr-2" /> Download PDF
                    </Button>
                    <Button onClick={handleExportExcel} variant="outline" size="sm" className="text-emerald-600 border-emerald-100 hover:bg-emerald-50 font-bold uppercase text-[10px] tracking-widest px-4">
                        <FileSpreadsheet className="w-4 h-4 mr-2" /> Export
                    </Button>
                    {canDelete && selectedItems.size > 0 && (
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleDeleteSelected}
                            className="bg-red-500 hover:bg-red-600 font-bold uppercase text-[10px] tracking-widest px-4"
                        >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete Selected
                        </Button>
                    )}
                    {products.length > 0 && canDelete && (
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleDeleteAll}
                            className="bg-red-800 hover:bg-red-900 font-bold uppercase text-[10px] tracking-widest px-4"
                        >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete All Filtered
                        </Button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="rounded-[1.5rem] border border-slate-100 bg-white overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.03)] relative">
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent border-b-2 border-slate-50">
                            <TableHead className="w-[45px] pl-5">
                                <Checkbox
                                    checked={isAllSelected}
                                    onCheckedChange={toggleSelectAll}
                                    className="border-slate-300"
                                />
                            </TableHead>
                            <TableHead className="w-[50px] text-[10px] font-black text-slate-400 uppercase tracking-widest">No.</TableHead>
                            {renderHeader("SKU", "sku")}
                            {renderHeader("Product Name", "product_name")}
                            {renderHeader("Group", "product_group")}
                            {renderHeader("Lot No", "lot_no")}
                            {renderHeader("Warehouse", "warehouse")}
                            {renderHeader("Weight", "weight")}
                            {renderHeader("Unit", "unit")}
                            {renderHeader("Note", "note")}
                            {renderHeader("Stock", "stock_qty")}
                            {renderHeader("Print Qty", "print_qty", true, true)}
                            <TableHead className="w-[100px] text-[10px] font-black text-slate-400 uppercase tracking-widest">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={13} className="h-48 text-center bg-slate-50/20">
                                    <div className="flex flex-col items-center gap-3">
                                        <RefreshCcw className="w-8 h-8 text-blue-500 animate-spin" />
                                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading records...</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : products.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={13} className="h-48 text-center bg-slate-50/20">
                                    <div className="flex flex-col items-center gap-3 opacity-30">
                                        <Trash2 className="w-12 h-12 text-slate-200" />
                                        <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">No products found.</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            products.map((product, index) => (
                                <PrintingTableRow 
                                    key={product.id}
                                    product={product}
                                    index={index}
                                    page={page}
                                    pageSize={pageSize}
                                    isSelected={selectedItems.has(product.id)}
                                    onToggle={toggleSelectOne}
                                    onUpdateQty={updateQty}
                                    onEdit={handleEditProduct}
                                    onDelete={handleDeleteOne}
                                    canDelete={canDelete}
                                />
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex justify-center mt-6">
                <PaginationControls
                    currentPage={page}
                    totalItems={totalCount}
                    itemsPerPage={pageSize}
                    totalPages={Math.ceil(totalCount / pageSize)}
                    onPageChange={setPage}
                    label={activeTab === 'pending' ? 'sản phẩm đang chờ' : 'sản phẩm đã in'}
                />
            </div>
        </div>
    );
};
