const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'pages', 'MisaMasterData.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add imports
if (!content.includes('PaginationControls')) {
  content = content.replace(
    "import { MisaIntegrationService } from '@/services/misaIntegrationService';",
    "import { MisaIntegrationService } from '@/services/misaIntegrationService';\nimport { PaginationControls } from '@/components/ui/pagination-controls';\nimport { ErrorBoundaryWrapper } from '@/components/ErrorBoundaryWrapper';"
  );
}

// 2. Add pagination states at the top of the component
if (!content.includes('const ITEMS_PER_PAGE = 10;')) {
  // Find where searchTerm is declared
  const stateInjection = `
  const ITEMS_PER_PAGE = 10;
  const [custPage, setCustPage] = useState(1);
  const [prodPage, setProdPage] = useState(1);
  const [groupPage, setGroupPage] = useState(1);
  const [unitPage, setUnitPage] = useState(1);
  const [cusGroupPage, setCusGroupPage] = useState(1);
  const [whPage, setWhPage] = useState(1);

  // Reset pagination on search
  useEffect(() => {
    setCustPage(1); setProdPage(1); setGroupPage(1);
    setUnitPage(1); setCusGroupPage(1); setWhPage(1);
  }, [searchTerm]);
`;
  content = content.replace(
    "const [searchTerm, setSearchTerm] = useState('');",
    "const [searchTerm, setSearchTerm] = useState('');\n" + stateInjection
  );
}

// 3. Fix the overall layout wrapper
content = content.replace(
  '<div className="p-6 max-w-[1200px] mx-auto space-y-6">',
  '<ErrorBoundaryWrapper><div className="container mx-auto max-w-[1170px] p-6 space-y-6">'
);
content = content.replace(
  '</Tabs>\n    </div>',
  '</Tabs>\n    </div></ErrorBoundaryWrapper>'
);

// Helper function to inject pagination into a tab section
function injectPagination(content, entityName, arrayName, pageVarName, emptyCols) {
  // 1. Pagination slice
  const sliceLogic = `
  const total${entityName}Pages = Math.ceil(${arrayName}.length / ITEMS_PER_PAGE) || 1;
  const paginated${entityName} = ${arrayName}.slice((${pageVarName} - 1) * ITEMS_PER_PAGE, ${pageVarName} * ITEMS_PER_PAGE);
`;

  // Inject slice logic right before the map
  // E.g., looking for: filteredCustomers.map
  const mapRegex = new RegExp(`${arrayName}\\.map\\(`, 'g');
  content = content.replace(mapRegex, `paginated${entityName}.map(`);

  // We need to inject the variables somewhere safe. Let's put them near the Card rendering of that tab
  // Example: <TabsContent value="customers">
  let tabValue = '';
  if (entityName === 'Cust') tabValue = 'customers';
  if (entityName === 'Prod') tabValue = 'products';
  if (entityName === 'Group') tabValue = 'groups';
  if (entityName === 'Unit') tabValue = 'units';
  if (entityName === 'CusGroup') tabValue = 'cus-groups';
  if (entityName === 'Wh') tabValue = 'warehouses';

  const tabContentStr = \`<TabsContent value="\${tabValue}">\`;
  content = content.replace(
    tabContentStr,
    \`\${tabContentStr}
          {(() => {
            \${sliceLogic}
            return (\n              <>\`
  );

  // Replace Table wrapper
  content = content.replace(
    new RegExp(\`<div className="border rounded-lg overflow-auto">\\s*<Table>\`, 'g'),
    \`<div className="border rounded-lg overflow-x-auto min-w-full">\\n              <Table className="min-w-[800px]">\`
  );

  // Add Pagination Controls after </Card> of that tab
  // But wait, </Card> might be duplicated. We can match </Card> \\n <EditDialog...
  const pattern = new RegExp(\`(</Card>)\\s*(<EditDialog [^>]* title={[^{]+'${entityName === 'Cust' ? 'Khách hàng' : entityName === 'Prod' ? 'Vật tư' : entityName === 'Group' ? 'Nhóm V/T' : entityName === 'Unit' ? 'Đơn vị tính' : entityName === 'CusGroup' ? 'Nhóm KH' : 'Kho'}'})\`);
  
  const paginationUI = `
            {total${entityName}Pages > 1 && (
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-4 mb-2">
                <div className="text-sm text-muted-foreground w-full sm:w-auto text-center sm:text-left">
                  Hiển thị {((${pageVarName} - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(${pageVarName} * ITEMS_PER_PAGE, ${arrayName}.length)} / {${arrayName}.length}
                </div>
                <div className="w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
                  <PaginationControls currentPage={${pageVarName}} totalPages={total${entityName}Pages} onPageChange={${pageVarName === 'custPage' ? 'setCustPage' : pageVarName === 'prodPage' ? 'setProdPage' : pageVarName === 'groupPage' ? 'setGroupPage' : pageVarName === 'unitPage' ? 'setUnitPage' : pageVarName === 'cusGroupPage' ? 'setCusGroupPage' : 'setWhPage'}} />
                </div>
              </div>
            )}
`;
  
  // Inject the pagination UI inside the Card, right before </Card>
  // Wait, the structural layout is: <TabsContent> <Card> <Table/> </Card> <EditDialog/> </TabsContent>
  // Let's modify the regex to inject before </Card> in that specific tab.
  // Actually, since we wrapped <TabsContent> with {(() => { return (<> it's easier to find </Card> <EditDialog that has the specific title.
  
  content = content.replace(
    pattern,
    paginationUI + '\n          $1\n          $2'
  );

  // Close the IIFE we opened at <TabsContent>
  // We opened it with: <TabsContent> {(() => { return (<>
  // So we need to close it at the end of <TabsContent>: </TabsContent>
  // But since there are 6 TabsContents, we have to find the matching one.
  const endPattern = new RegExp(\`(<DeleteConfirm [^>]+/>)\\s*(</TabsContent>)\`, 'g');
  // Wait, we need to make sure we only replace one specific to this entity?
  // Let's just do it directly with string ops.
}

content = injectPagination2(content, 'Cust', 'filteredCustomers', 'custPage', 6, 'Khách hàng', 'customers');
content = injectPagination2(content, 'Prod', 'filteredProducts', 'prodPage', 6, 'Vật tư', 'products');
content = injectPagination2(content, 'Group', 'filteredGroups', 'groupPage', 4, 'Nhóm V/T', 'groups');
content = injectPagination2(content, 'Unit', 'filteredUnits', 'unitPage', 4, 'Đơn vị tính', 'units');
content = injectPagination2(content, 'CusGroup', 'filteredCusGroups', 'cusGroupPage', 4, 'Nhóm KH', 'cus-groups');
content = injectPagination2(content, 'Wh', 'filteredWarehouses', 'whPage', 5, 'Kho', 'warehouses');

function injectPagination2(source, entityName, arrayName, pageVarName, emptyCols, titleExt, tabValue) {
  // New approach for safety:
  let parts = source.split(\`<TabsContent value="\${tabValue}">\`);
  if (parts.length < 2) return source;

  let endParts = parts[1].split('</TabsContent>');
  let tabSection = endParts[0];

  // 1. Table wrapper rename
  tabSection = tabSection.replace(
    /<div className="border rounded-lg overflow-auto">/,
    '<div className="border rounded-lg overflow-x-auto min-w-full">'
  );
  tabSection = tabSection.replace(
    /<Table>/,
    '<Table className="min-w-[800px]">'
  );

  // 2. Map rename
  tabSection = tabSection.replace(new RegExp(\`${arrayName}\\.map\\(\`, 'g'), \`paginated${entityName}.map(\`);

  // 3. Pagination UI injection before </Card>
  const paginationUI = \`
            {total\${entityName}Pages > 1 && (
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-4 pt-2 border-t">
                <div className="text-sm text-muted-foreground w-full sm:w-auto text-center sm:text-left">
                  Hiển thị {((\${pageVarName} - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(\${pageVarName} * ITEMS_PER_PAGE, \${arrayName}.length)} trong tổng số {\${arrayName}.length}
                </div>
                <div className="w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
                  <PaginationControls currentPage={\${pageVarName}} totalPages={total\${entityName}Pages} onPageChange={set\${entityName}Page} />
                </div>
              </div>
            )}
\`;
  tabSection = tabSection.replace('</Card>', paginationUI + '          </Card>');

  // 4. Wrap the whole inner body of TabsContent in an IIFE
  const sliceLogic = \`
          {(() => {
            const total\${entityName}Pages = Math.ceil(\${arrayName}.length / ITEMS_PER_PAGE) || 1;
            const paginated\${entityName} = \${arrayName}.slice((\${pageVarName} - 1) * ITEMS_PER_PAGE, \${pageVarName} * ITEMS_PER_PAGE);
            return (
              <>\`;
  
  tabSection = sliceLogic + tabSection + \`
              </>
            );
          })()}\`;

  return parts[0] + \`<TabsContent value="\${tabValue}">\` + tabSection + '</TabsContent>' + endParts.slice(1).join('</TabsContent>');
}

// FIX PRODUCT GROUPS SCHEMA BUG
content = content.replace(
  "await supabase.from('dim_product_groups').insert({ group_name: form.group_name, group_code: form.group_code, inactive: false });",
  "await supabase.from('dim_product_groups').insert({ group_name: form.group_name, inactive: false });"
);
content = content.replace(
  "{!groupDialog.item && <div className=\"space-y-1\"><Label>Mã Nhóm</Label><Input value={groupForm.group_code || ''} onChange={e => setGroupForm({ ...groupForm, group_code: e.target.value })} /></div>}",
  ""
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Refactoring complete!');
