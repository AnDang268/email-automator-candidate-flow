
$filePath = "d:\Document\SOURCE\email-automator-candidate-flow\src\pages\ImprovedMasterDataManagement.tsx"
$content = Get-Content $filePath -Raw

# 1. Update Tab Label
$content = $content -replace '<TabsTrigger value="company"([^>]+)>🏢 Company</TabsTrigger>', '<TabsTrigger value="company"$1>🏢 Công ty</TabsTrigger>'

# 2. Add "Add New" button to Company tab
$oldCompanyHeader = '<TabsContent value="company" className="mt-6">\s+<Card className="border-none shadow-sm bg-white/50 backdrop-blur-sm">\s+<CardHeader>\s+<CardTitle className="flex items-center gap-2">\s+<Building className="h-5 w-5 text-blue-600" />\s+Company Information\s+</CardTitle>\s+<CardDescription>Quản lý thông tin công ty cho email templates</CardDescription>\s+</CardHeader>\s+<CardContent>'
$newCompanyHeader = '<TabsContent value="company" className="mt-6">
              <div class="space-y-4">
                <div class="flex items-center justify-between">
                  <div>
                    <h3 class="text-lg font-semibold">Thông tin công ty</h3>
                    <p class="text-sm text-muted-foreground">Quản lý thông tin doanh nghiệp cho email templates</p>
                  </div>
                  <div class="flex gap-2">
                    {can.addMasterData() && (
                      <Button onClick={handleCompanyInfoAdd} className="min-h-[40px]">
                        <Plus className="h-4 w-4 mr-2" />
                        Thêm mới
                      </Button>
                    )}
                  </div>
                </div>

                <Card className="border-none shadow-sm bg-white/50 backdrop-blur-sm">
                  <CardContent className="pt-6">'

# Note: The regex above might be sensitive to whitespace. I'll use a simpler approach for the header if it fails.
# Let's try a more robust replacement for the header.
$content = $content -replace '(?s)<TabsContent value="company" className="mt-6">.*?<CardContent>', $newCompanyHeader

# 3. Add Logo Preview in Company Card
$oldCompanyCardStart = '(?s)<Card key=\{company\.id\} className="border-l-4 border-l-blue-500">.*?<CardContent className="p-6">.*?<div className="flex justify-between items-start mb-4">'
$newCompanyCardStart = '<Card key={company.id} className="border-l-4 border-l-blue-500">
                            <CardContent className="p-6">
                              <div className="flex flex-col md:flex-row gap-6 mb-6">
                                {company.logo_url && (
                                  <div className="w-24 h-24 rounded-lg border border-gray-100 flex items-center justify-center bg-white p-2 shrink-0 shadow-sm">
                                    <img 
                                      src={company.logo_url} 
                                      alt="Company Logo" 
                                      className="max-w-full max-h-full object-contain"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).src = "https://via.placeholder.com/150?text=No+Logo";
                                      }}
                                    />
                                  </div>
                                )}
                                <div className="flex-1 flex justify-between items-start">'

$content = $content -replace $oldCompanyCardStart, $newCompanyCardStart

# 4. Add Logo URL field to CompanyInfoDialog
$oldLogoField = '(?s)<div className="grid gap-2">\s+<Label htmlFor="company-website">Website</Label>.*?</div>'
$newLogoField = '<div className="grid gap-2">
              <Label htmlFor="company-website">Website</Label>
              <Input
                id="company-website"
                value={companyInfoFormData.website || ""}
                onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, website: e.target.value }))}
                placeholder="https://example.com"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="company-logo">Link Logo (URL)</Label>
              <Input
                id="company-logo"
                value={companyInfoFormData.logo_url || ""}
                onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, logo_url: e.target.value }))}
                placeholder="https://example.com/logo.png"
              />
              {companyInfoFormData.logo_url && (
                <div className="mt-2 p-2 border rounded-lg bg-gray-50 flex justify-center">
                  <img src={companyInfoFormData.logo_url} alt="Logo Preview" className="h-12 object-contain" />
                </div>
              )}
            </div>'

$content = $content -replace $oldLogoField, $newLogoField

# Fix closing tags if I messed them up in the header replacement
# The newCompanyHeader ends with CardContent opening, so I need to make sure the closing tags match.
# The original had </CardContent></Card></TabsContent>
# My new one has </div> (for space-y-4) </div> (for TabsContent) at the end.
# I need to find where the original Company tab ends and add the closing </div>.

$content = $content -replace '</Card>\s+</TabsContent>', '</Card>
              </div>
            </TabsContent>'

Set-Content $filePath $content -NoNewline
