
$filePath = "d:\Document\SOURCE\email-automator-candidate-flow\src\pages\ImprovedMasterDataManagement.tsx"
$content = Get-Content $filePath -Raw

# 1. Fix "Add New" button (Simpler replacement)
$oldHeader = '🏢 Company Information'
$newHeader = 'Thông tin công ty</h3>
                    <p className="text-sm text-muted-foreground">Quản lý thông tin doanh nghiệp cho email templates</p>
                  </div>
                  <div className="flex gap-2">
                    {can.addMasterData() && (
                      <Button onClick={handleCompanyInfoAdd} className="min-h-[40px]">
                        <Plus className="h-4 w-4 mr-2" />
                        Thêm mới
                      </Button>
                    )}
                  </div>
                </div>

                <Card className="border-none shadow-sm bg-white/50 backdrop-blur-sm">
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="text-center">
                        <h3 className="text-lg font-semibold mb-2">🏢 Thông tin công ty'

# I need to be careful with the context. Let's try to replace the whole text-center div.
$oldTextCenter = '(?s)<div className="text-center">\s+<h3 className="text-lg font-semibold mb-2">🏢 Company Information</h3>\s+<p className="text-muted-foreground mb-4">\s+Quản lý thông tin công ty cho email templates\s+</p>\s+</div>'
$newTextCenter = '<div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold">Thông tin công ty</h3>
                        <p className="text-sm text-muted-foreground">Quản lý thông tin doanh nghiệp cho email templates</p>
                      </div>
                      <div className="flex gap-2">
                        {can.addMasterData() && (
                          <Button onClick={handleCompanyInfoAdd} className="min-h-[40px]">
                            <Plus className="h-4 w-4 mr-2" />
                            Thêm mới
                          </Button>
                        )}
                      </div>
                    </div>'

$content = $content -replace $oldTextCenter, $newTextCenter

# 2. Remove duplicate logo field
# The duplicate is around line 4249.
$duplicateLogoField = '(?s)<div className="grid gap-2">\s+<Label htmlFor="company-logo">Logo URL</Label>.*?</div>'
# I'll only remove it if it's AFTER the one I added.
# Actually, I'll just replace the whole grid of website/logo with a clean version.

$oldGrid = '(?s)<div className="grid grid-cols-2 gap-4">.*?<div className="grid gap-2">\s+<Label htmlFor="company-email">Email</Label>.*?</div>\s+</div>'
# Wait, the grid at 4210 contains Email and then my new Website/Logo.
# I'll just remove the extra one at the end.

$content = $content -replace '(?s)<div className="grid gap-2">\s+<Label htmlFor="company-logo">Logo URL</Label>.*?</div>', ''

Set-Content $filePath $content -NoNewline
