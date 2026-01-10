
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
    PAGE_SIZE: number;
    selectedItems: Map<string, Product>;
    setSelectedItems: (items: Map<string, Product>) => void;
    updateQty: (id: string, qty: number) => void;
    handlePrint: () => void;
    handleDownloadPdf: () => void;
    handleExportExcel: () => void;
    handlePreviewExcel: () => void;
    handleMoveToPending: () => void;
    handleDeleteAll: () => void;
    handleDeleteSelected: () => void;
    activeTab: string;
    handleEditProduct: (p: Product) => void;
    canDelete: boolean;
    columnFilters: Record<string, FilterValue | null>;
    setColumnFilters: React.Dispatch<React.SetStateAction<Record<string, FilterValue | null>>>;
    sortColumn: keyof Product;
    sortDirection: 'asc' | 'desc';
    onSort: (column: keyof Product) => void;
}

export const PrintingTable: React.FC<PrintingTableProps> = ({
    products,
    loading,
    totalCount,
    page,
    setPage,
    PAGE_SIZE,
    selectedItems,
    setSelectedItems,
    updateQty,
    handlePrint,
    handleDownloadPdf,
    handleExportExcel,
    handlePreviewExcel,
    handleMoveToPending,
    handleDeleteAll,
    handleDeleteSelected,
    activeTab,
    handleEditProduct,
    canDelete,
    columnFilters,
    setColumnFilters,
    sortColumn,
    sortDirection,
    onSort
}) => {

    // Helpers used inside renderTable logic
    const toggleSelectAll = (checked: boolean) => {
        const newSelected = new Map(selectedItems);
        if (checked) {
            // Select all currently filtered products (Add to existing selection)
            products.forEach(p => newSelected.set(p.id, p));
        } else {
            // Deselect only the currently filtered products
            products.forEach(p => newSelected.delete(p.id));
        }
        setSelectedItems(newSelected);
    };

    const toggleSelectRow = (product: Product, checked: boolean) => {
        const newSelected = new Map(selectedItems);
        if (checked) {
            newSelected.set(product.id, product);
        } else {
            newSelected.delete(product.id);
        }
        setSelectedItems(newSelected);
    };

    // Determine if all CURRENT products are selected
    const allSelected = products.length > 0 && products.every(p => selectedItems.has(p.id));

    // Calculate totals for footer
    const totalSelectedStock = Array.from(selectedItems.values()).reduce((sum, p) => sum + (p.stock_qty || 0), 0);
    const totalSelectedPrint = Array.from(selectedItems.values()).reduce((sum, p) => sum + (p.print_qty || 0), 0);

    const renderSortIcon = (col: string) => {
        if (sortColumn !== col) return <ArrowUpDown className="ml-2 h-4 w-4 text-gray-400" />;
        return sortDirection === 'asc'
            ? <ArrowUp className="ml-2 h-4 w-4 text-black" />
            : <ArrowDown className="ml-2 h-4 w-4 text-black" />;
    };

    const renderHeader = (label: string, colKey: string) => (
        <div className="flex items-center cursor-pointer hover:bg-slate-100 p-1 rounded transition-colors" onClick={() => onSort(colKey as any)}>
            <ColumnFilter
                title={label}
                activeFilter={columnFilters[colKey]}
                onApply={(val) => setColumnFilters(prev => ({ ...prev, [colKey]: val }))}
            />
            {renderSortIcon(colKey)}
        </div>
    );

    return (
        <div className="space-y-4">
            {/* Bulk Action Bar */}
            <div className="flex flex-wrap justify-between items-center gap-2 bg-white p-2 rounded border shadow-sm sticky top-0 z-10">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <span className="font-semibold">{selectedItems.size}</span> selected
                    {selectedItems.size > 0 && (
                        <span className="text-xs bg-slate-100 px-2 py-1 rounded">
                            (Stock: {totalSelectedStock} | Print: {totalSelectedPrint})
                        </span>
                    )}
                </div>
                <div className="flex flex-wrap gap-2">
                    {activeTab === 'printed' && (
                        <Button variant="outline" size="sm" onClick={handleMoveToPending} disabled={selectedItems.size === 0} className="text-orange-600 border-orange-200 hover:bg-orange-50">
                            <RefreshCcw className="w-4 h-4 mr-2" /> Re-Print (Move to Pending)
                        </Button>
                    )}
                    {canDelete && (
                        <>
                            <Button variant="destructive" size="sm" onClick={handleDeleteSelected} disabled={selectedItems.size === 0}>
                                <Trash2 className="w-4 h-4 mr-2" /> Delete Selected
                            </Button>
                            <Button variant="destructive" size="sm" onClick={handleDeleteAll} className="bg-red-700 hover:bg-red-800">
                                <Trash2 className="w-4 h-4 mr-2" /> Delete Database (Caution!)
                            </Button>
                        </>
                    )}
                    <div className="h-6 w-px bg-gray-300 mx-2" />
                    <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
                        <Printer className="w-4 h-4 mr-2" /> Print Labels ({selectedItems.size})
                    </Button>
                    <Button variant="outline" onClick={handleDownloadPdf}>
                        <FileDown className="w-4 h-4 mr-2" /> Download PDF
                    </Button>
                    <Button variant="outline" onClick={handleExportExcel} title="Download raw data list">
                        <FileDown className="w-4 h-4 mr-2" /> Export Data
                    </Button>
                    <Button variant="outline" onClick={handlePreviewExcel} title="Download print layout preview">
                        <FileSpreadsheet className="w-4 h-4 mr-2" /> Preview Layout Check
                    </Button>
                </div>
            </div>

            <div className="rounded-md border bg-white shadow-sm overflow-hidden">
                <div className="rounded-md border bg-white shadow-sm overflow-hidden">
                    <Table>
                        <TableHeader className="bg-slate-100 sticky top-0 z-20 shadow-sm">
                            <TableRow>
                                <TableHead className="w-[50px] text-center">
                                    <Checkbox checked={allSelected} onCheckedChange={(c) => toggleSelectAll(!!c)} />
                                </TableHead>
                                <TableHead className="w-[80px]" onClick={() => onSort('import_idx')}>
                                    <div className="flex items-center cursor-pointer hover:bg-slate-200 p-1 rounded font-semibold text-gray-700">
                                        No. {renderSortIcon('import_idx')}
                                    </div>
                                </TableHead>
                                <TableHead className="w-[150px]">{renderHeader("SKU", "sku")}</TableHead>
                                <TableHead className="min-w-[250px]">{renderHeader("Product Name", "product_name")}</TableHead>
                                <TableHead className="w-[120px]">{renderHeader("Group", "product_group")}</TableHead>
                                <TableHead className="w-[100px]">{renderHeader("Lot No", "lot_no")}</TableHead>
                                <TableHead className="w-[100px]">{renderHeader("Warehouse", "warehouse")}</TableHead>
                                <TableHead className="w-[100px]">{renderHeader("Note", "note")}</TableHead>
                                <TableHead className="w-[100px] text-right">{renderHeader("Stock", "stock_qty")}</TableHead>
                                <TableHead className="w-[120px] text-right font-bold text-blue-700">{renderHeader("Print Qty", "print_qty")}</TableHead>
                                {activeTab === 'printed' && (
                                    <TableHead className="w-[150px]">{renderHeader("Printed At", "printed_at")}</TableHead>
                                )}
                                <TableHead className="w-[80px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={activeTab === 'printed' ? 12 : 11} className="h-24 text-center text-gray-500">
                                        {loading ? "Loading..." : "No products found."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.map((product, index) => (
                                    <TableRow key={product.id} data-state={selectedItems.has(product.id) && "selected"} className="hover:bg-slate-50">
                                        <TableCell className="text-center">
                                            <Checkbox
                                                checked={selectedItems.has(product.id)}
                                                onCheckedChange={(checked) => toggleSelectRow(product, checked as boolean)}
                                            />
                                        </TableCell>
                                        <TableCell className="text-gray-500 text-sm" title={`Page: ${page}, Idx: ${index}, ID: ${product.id}`}>
                                            {(page - 1) * PAGE_SIZE + index + 1}
                                            <span className='text-[10px] text-gray-300 ml-1'>({index})</span>
                                        </TableCell>
                                        <TableCell className="font-medium text-sm">{product.sku}</TableCell>
                                        <TableCell>
                                            <div className="font-medium text-sm" title={product.product_name ?? undefined}>{product.product_name}</div>
                                            <div className="text-xs text-gray-500 mt-1 flex gap-2">
                                                {product.unit && <Badge variant="secondary" className="text-[10px] h-5 px-1 font-normal bg-gray-100 text-gray-600">{product.unit}</Badge>}
                                                {product.expiry_date && <span title="Expiry">Exp: {product.expiry_date}</span>}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm">{product.product_group}</TableCell>
                                        <TableCell className="text-sm">{product.lot_no}</TableCell>
                                        <TableCell className="text-sm">{product.warehouse}</TableCell>
                                        <TableCell className="text-sm">
                                            <div className="flex items-center gap-1">
                                                <span title={product.note ?? undefined} className="truncate max-w-[80px]">{product.note}</span>
                                                {product.note === 'Mobile Scan' && (
                                                    <Badge variant="outline" className="text-[9px] h-4 px-1 bg-blue-50 text-blue-600 border-blue-200 whitespace-nowrap">
                                                        Scanned
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right text-sm font-medium">{product.stock_qty ?? '-'}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Input
                                                    type="number"
                                                    className="h-8 w-20 text-right text-sm"
                                                    value={product.print_qty ?? ''}
                                                    onChange={(e) => updateQty(product.id, parseInt(e.target.value) || 0)}
                                                    min={0}
                                                    onFocus={(e) => e.target.select()}
                                                />
                                            </div>
                                        </TableCell>
                                        {activeTab === 'printed' && (
                                            <TableCell className="text-sm text-gray-500">
                                                {product.printed_at ? new Date(product.printed_at).toLocaleString('vi-VN') : '-'}
                                            </TableCell>
                                        )}
                                        <TableCell>
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-slate-200" onClick={() => handleEditProduct(product)}>
                                                    <Pencil className="h-4 w-4 text-blue-600" />
                                                </Button>
                                                {canDelete && (
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-100" onClick={() => handleDeleteSelected()}>
                                                        <Trash2 className="h-4 w-4 text-red-600" />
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
                        pageSize={PAGE_SIZE}
                        totalPages={Math.ceil(totalCount / PAGE_SIZE)}
                        onPageChange={setPage}
                        onPageSizeChange={() => { }}
                    />
                </div>
            </div>
            );
};
