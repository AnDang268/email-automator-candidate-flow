<#
==============================================================================
 Check-All-Legacy.ps1
 Muc dich : Gop kiem tra BAN QUYEN Windows/Office + LAY CAU HINH MAY trong 1
            script duy nhat, xuat ra 1 dong CSV.
 Tuong thich: Windows 7 SP1 / Server 2008 R2 (PowerShell 2.0) tro len,
            toi Windows 11 / Server 2022. CHI dung WMI co dien (Get-WmiObject)
            va schtasks.exe, KHONG dung Get-CimInstance / Get-ScheduledTask
            (2 lenh nay chi co tu PowerShell 3.0 / Windows 8 tro len).
 Cach dung: Mo Command Prompt hoac PowerShell VOI QUYEN ADMINISTRATOR, chay:
            powershell -ExecutionPolicy Bypass -File .\Check-All-Legacy.ps1
 Ket qua  : In ra man hinh + xuat file CSV cung thu muc: FullCheck_<hostname>_<ngay>.csv
 Luu y    : Script CHI DOC thong tin he thong, KHONG cai/xoa/kich hoat gi ca.
==============================================================================
#>

$ErrorActionPreference = "SilentlyContinue"
$hostname = $env:COMPUTERNAME
$today = Get-Date -Format "yyyy-MM-dd"

# Tu dong lay thu muc chua file script de xuat ket qua ve dung do
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition -ErrorAction SilentlyContinue
if (-not $scriptDir) { $scriptDir = $PSScriptRoot }
if (-not $scriptDir) { $scriptDir = "." }

# --- Kiem tra quyen Admin (cach tuong thich PS2.0) ---
$currentUser = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
$isAdmin = $currentUser.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "!!! CANH BAO: Chua chay voi quyen Administrator - mot so thong tin (Product Key, Task Scheduler) co the khong doc duoc day du." -ForegroundColor Red
}

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host " KIEM TRA BAN QUYEN + CAU HINH MAY - $hostname - $today" -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan

# ==================================================================
# PHAN A: CAU HINH MAY (WMI co dien - chay duoc tren Win7/PS2.0)
# ==================================================================
$cs   = Get-WmiObject Win32_ComputerSystem
$bios = Get-WmiObject Win32_BIOS
$enc  = Get-WmiObject Win32_SystemEnclosure
$cpu  = Get-WmiObject Win32_Processor
$ram  = Get-WmiObject Win32_PhysicalMemory
$disks = Get-WmiObject Win32_DiskDrive
$gpus  = Get-WmiObject Win32_VideoController
$mb    = Get-WmiObject Win32_BaseBoard
$os    = Get-WmiObject Win32_OperatingSystem

# Loai thiet bi: 8,9,10,11,14,30,31 = laptop/portable (theo chuan SMBIOS ChassisTypes)
$laptopChassis = @(8,9,10,11,14,30,31)
$deviceType = "PC"
if ($enc -and $enc.ChassisTypes) {
    foreach ($ct in $enc.ChassisTypes) {
        if ($laptopChassis -contains $ct) { $deviceType = "Laptop" }
    }
}

$totalRamGB = 0
if ($ram) { $totalRamGB = [math]::Round((($ram | Measure-Object -Property Capacity -Sum).Sum) / 1GB, 1) }

$diskInfo = @()
foreach ($d in $disks) { $diskInfo += "$($d.Model) ($([math]::Round($d.Size/1GB,0))GB)" }

$gpuInfo = @()
foreach ($g in $gpus) { $gpuInfo += $g.Name }

Write-Host "`n--- A. Cau hinh may ---" -ForegroundColor Yellow
Write-Host "Model         : $($cs.Manufacturer) $($cs.Model)"
Write-Host "Serial Number : $($bios.SerialNumber)"
Write-Host "Loai thiet bi : $deviceType"
Write-Host "CPU           : $($cpu[0].Name)"
Write-Host "RAM           : $totalRamGB GB"
Write-Host "O dia         : $($diskInfo -join '; ')"
Write-Host "GPU           : $($gpuInfo -join '; ')"
Write-Host "Mainboard     : $($mb.Manufacturer) $($mb.Product)"

# ==================================================================
# PHAN B: BAN QUYEN WINDOWS (slmgr.vbs - co san tu Windows Vista/7 tro len)
# ==================================================================
Write-Host "`n--- B. Ban quyen Windows ---" -ForegroundColor Yellow

$winCaption = $os.Caption
$winBuild = $os.BuildNumber

$slmgrPath = "$env:WINDIR\System32\slmgr.vbs"
$winChannel = "Khong xac dinh"
$winPermanent = $false
$winKmsExpiry = $false
$oa3Key = ""

if (Test-Path $slmgrPath) {
    $xprLines = cscript //nologo $slmgrPath /xpr 2>$null
    $dliLines = cscript //nologo $slmgrPath /dli 2>$null
    $xpr = $xprLines -join "`n"
    $dli = $dliLines -join "`n"

    Write-Host $xpr
    Write-Host $dli

    if ($dli -match "OEM") { $winChannel = "OEM" }
    elseif ($dli -match "RETAIL") { $winChannel = "RETAIL" }
    elseif ($dli -match "VOLUME_KMSCLIENT|KMS") { $winChannel = "VOLUME_KMSCLIENT (KMS)" }

    if ($xpr -match "permanently activated") { $winPermanent = $true }
    if ($xpr -match "will expire on") { $winKmsExpiry = $true }
} else {
    Write-Host "Khong tim thay slmgr.vbs (he dieu hanh qua cu, truoc Windows Vista)."
}

# Product key rut gon (5 ky tu cuoi) tu slmgr - dung cho cot "Product Key Windows" trong Excel
$winPartialKey = ""
if ($dli -match "Partial Product Key:\s*(\S+)") { $winPartialKey = $matches[1] }

# Phien ban Windows dang "22H2/23H2..." - lay tu registry (dung cho moi ban Win10/11), fallback ReleaseId cho ban cu hon
$winVersionDisplay = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" -ErrorAction SilentlyContinue).DisplayVersion
if (-not $winVersionDisplay) { $winVersionDisplay = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" -ErrorAction SilentlyContinue).ReleaseId }
if (-not $winVersionDisplay) { $winVersionDisplay = "Build $winBuild" }

# OA3xOriginalProductKey chi co tu Windows 8 tro len - tren Win7 se rong, khong phai loi
$sls = Get-WmiObject -Class SoftwareLicensingService -ErrorAction SilentlyContinue
if ($sls -and $sls.OA3xOriginalProductKey) { $oa3Key = $sls.OA3xOriginalProductKey }
Write-Host "OA3x Product Key (BIOS, chi co tu Win8+): $(if($oa3Key){$oa3Key}else{'(khong co / khong ap dung tren OS nay)'})"

# ------------------------------------------------------------------
# B2. SO SANH: OEM KEY GOC (di kem may) vs KENH KICH HOAT HIEN TAI
#     -> Phat hien may bi cai lai ban Windows KHAC voi ban quyen goc
# ------------------------------------------------------------------
Write-Host "`n--- B2. Doi chieu OEM key goc voi Windows dang chay ---" -ForegroundColor Yellow

$reinstallFlag = "Khong xac dinh (OS qua cu / khong co du lieu de doi chieu)"

$winBuildNum = 0
if ($winBuild) { $winBuildNum = [int]$winBuild }

if ($winBuildNum -ge 9200) {
    # Windows 8 (build 9200) tro len - co ho tro MSDM/OA3x key
    if ($oa3Key -ne "") {
        if ($winChannel -match "OEM") {
            $reinstallFlag = "KHOP - dang kich hoat dung kenh OEM goc di kem may"
        } else {
            $reinstallFlag = "!!! NGHI VAN CAI LAI BAN KHAC: May co OEM key goc trong firmware nhung Windows hien tai kich hoat qua kenh '$winChannel' (khong phai OEM) -> co the da cai lai edition/ban khac va dung key rieng (KMS/crack/retail) de kich hoat, KHONG phai license goc di kem may."
        }
    } else {
        $reinstallFlag = "!!! BAT THUONG: May chay Windows 8+ nhung KHONG co OEM key trong firmware -> co the la may tu lap rap (khong OEM chinh hang) hoac firmware da bi can thiep."
    }
} else {
    $reinstallFlag = "OS qua cu (truoc Windows 8) - firmware KHONG luu key day du, phai kiem tra tem COA (Certificate of Authenticity) dan tren than may/day laptop bang mat, khong the doi chieu qua phan mem."
}

Write-Host $reinstallFlag

# ==================================================================
# PHAN C: BAN QUYEN OFFICE (ospp.vbs - do them Office12/14/15/16)
# ==================================================================
Write-Host "`n--- C. Ban quyen Office ---" -ForegroundColor Yellow

$officeVersions = @("Office16","Office15","Office14","Office12")
$officePaths = @()
foreach ($v in $officeVersions) {
    $officePaths += "C:\Program Files\Microsoft Office\$v"
    $officePaths += "C:\Program Files (x86)\Microsoft Office\$v"
    # QUAN TRONG: Office 365/Microsoft 365 va Office 2016+ ban Retail moi (Click-to-Run)
    # cai vao thu muc con "root", khac voi ban MSI truyen thong o tren. Thieu 2 dong nay
    # se bao nham "khong cai Office" cho toan bo may dang dung Microsoft 365.
    $officePaths += "C:\Program Files\Microsoft Office\root\$v"
    $officePaths += "C:\Program Files (x86)\Microsoft Office\root\$v"
}

$osppPath = $null
foreach ($p in $officePaths) {
    if (Test-Path (Join-Path $p "ospp.vbs")) { $osppPath = $p; break }
}

# Fallback: neu van khong thay o cac duong dan chuan, quet de quy toan bo thu muc
# Microsoft Office de bat cac truong hop cai dat khac thuong (vd duong dan tuy chinh)
if (-not $osppPath) {
    $fallbackRoots = @("C:\Program Files\Microsoft Office", "C:\Program Files (x86)\Microsoft Office")
    foreach ($root in $fallbackRoots) {
        if (Test-Path $root) {
            $found = Get-ChildItem -Path $root -Filter "ospp.vbs" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($found) { $osppPath = $found.DirectoryName; break }
        }
    }
}

$officeStatus = "Khong tim thay Office / khong tim thay ospp.vbs"
$officeChannel = ""
if ($osppPath) {
    Push-Location $osppPath
    $dstatusLines = cscript //nologo ospp.vbs /dstatus 2>$null
    Pop-Location
    $dstatus = $dstatusLines -join "`n"
    Write-Host $dstatus

    if ($dstatus -match "LICENSE STATUS:\s*---LICENSED---") { $officeStatus = "LICENSED" }
    elseif ($dstatus -match "LICENSE STATUS") { $officeStatus = "KHONG LICENSED / LOI" }

    # Kiem tra kenh SUBSCRIPTION (Office 365/Microsoft 365) TRUOC, vi day la kenh hop le
    # rieng, khac voi OEM/Retail/Volume mua dut - neu bo qua se bi rot xuong nhanh KMS/khac
    if ($dstatus -match "SUBSCRIPTION") { $officeChannel = "SUBSCRIPTION (Office 365/Microsoft 365)" }
    elseif ($dstatus -match "OEM") { $officeChannel = "OEM" }
    elseif ($dstatus -match "RETAIL") { $officeChannel = "RETAIL" }
    elseif ($dstatus -match "VOLUME_KMSCLIENT|KMS") { $officeChannel = "VOLUME_KMSCLIENT (KMS)" }
} else {
    Write-Host "Khong tim thay Office 2007/2010/2013/2016/365 cai tren may nay."
}

# Ten phien ban Office (vd: "Office 21, OfficeProPlusVL_KMS_Client edition") - dung cho cot "Phien ban Office"
$officeVersionName = ""
if ($dstatus -and $dstatus -match "LICENSE NAME:\s*(.+)") { $officeVersionName = $matches[1].Trim() }

# Product key rut gon (5 ky tu cuoi) - dung cho cot "Product Key Office" trong Excel
$officePartialKey = ""
if ($dstatus -and $dstatus -match "Last 5 characters of installed product key:\s*(\S+)") { $officePartialKey = $matches[1] }

# ==================================================================
# PHAN D: QUET DAU HIEU CRACK (file/thu muc + Scheduled Task qua schtasks.exe)
# ==================================================================
Write-Host "`n--- D. Quet dau hieu crack ---" -ForegroundColor Yellow

$crackSignatures = @("KMSAuto","KMSpico","KMS_VL_ALL","HEU_KMS_Activator","Re-Loader","ReLoader",
                      "Microsoft Toolkit","MicrosoftToolkit","AAct","CODYQX4","Ratiborus")

$scanFolders = @("$env:ProgramFiles", "${env:ProgramFiles(x86)}",
                  "$env:USERPROFILE\Downloads", "$env:USERPROFILE\Desktop", "C:\ProgramData")

$foundTools = @()
foreach ($folder in $scanFolders) {
    if ($folder -and (Test-Path $folder)) {
        foreach ($sig in $crackSignatures) {
            $hits = Get-ChildItem -Path $folder -Filter "*$sig*" -Recurse -ErrorAction SilentlyContinue |
                     Select-Object -First 5
            foreach ($h in $hits) { $foundTools += $h.FullName }
        }
    }
}
$foundTools = $foundTools | Select-Object -Unique

if ($foundTools.Count -gt 0) {
    Write-Host "!!! PHAT HIEN file/thu muc nghi ngo cong cu crack:" -ForegroundColor Red
    $foundTools | ForEach-Object { Write-Host "   - $_" -ForegroundColor Red }
} else {
    Write-Host "Khong phat hien ten file/thu muc trung voi danh sach cong cu crack pho bien." -ForegroundColor Green
}

# schtasks.exe co san tren MOI phien ban Windows (kem ca Win7/2008), khong can module rieng
$taskRaw = schtasks /query /fo CSV /v 2>$null
$suspiciousTasks = @()
if ($taskRaw) {
    $taskCsv = $taskRaw | ConvertFrom-Csv
    # QUAN TRONG: CHI bat task khi "Task To Run" (lenh thuc thi) chua dau hieu KMS/crack
    # CU THE - khong con dung tu khoa rong nhu "activ" (tung bat nham "Active Directory
    # Rights Management Services", "ProactiveScan", "Interactive" la task Windows binh thuong).
    # Ten task KMSAuto/KMSpico that thuong tu dat ten task rat ro (vd "KMSAutoRun") nen van
    # kiem tra them TaskName voi tu khoa dac trung, khong dung tu chung chung.
    $suspiciousTasks = $taskCsv | Where-Object {
        $cmd = $_."Task To Run"
        $name = $_.TaskName
        ($cmd -match "slmgr\.vbs.*\/act") -or
        ($cmd -match "ospp\.vbs.*\/act") -or
        ($cmd -match "\/skms\b|\/ato\b") -or
        ($cmd -match "KMSAuto|KMSpico|KMS_VL_ALL|HEU_KMS|Re-?Loader|Microsoft ?Toolkit|Ratiborus|AAct|CODYQX4") -or
        ($name -match "KMSAuto|KMSpico|KMS_VL_ALL|HEU_KMS|Re-?Loader|Ratiborus|AAct(?!ive)|CODYQX4")
    } | Select-Object -Unique -Property TaskName
}

if ($suspiciousTasks.Count -gt 0) {
    Write-Host "!!! PHAT HIEN Scheduled Task lien quan kich hoat/KMS:" -ForegroundColor Red
    $suspiciousTasks | ForEach-Object { Write-Host "   - $($_.TaskName)" -ForegroundColor Red }
} else {
    Write-Host "Khong phat hien Scheduled Task liên quan KMS/kich hoat bat thuong." -ForegroundColor Green
}

# ==================================================================
# PHAN E: KET LUAN DUT KHOAT
# ==================================================================
# Bang chung CU THE cho thay dung crack (khong tinh rieng kenh KMS, vi KMS noi bo
# hop phap cua cong ty cung hien thi kenh nay - phai co bang chung kem theo)
$hasHardEvidence = ($foundTools.Count -gt 0) -or ($suspiciousTasks.Count -gt 0) -or ($reinstallFlag -match "NGHI VAN CAI LAI BAN KHAC")

if ($winPermanent -and $winChannel -in @("OEM","RETAIL") -and -not $hasHardEvidence) {
    $winVerdict = "CHINH HANG (Genuine)"
} elseif ($hasHardEvidence) {
    $winVerdict = "VI PHAM - DUNG CRACK"
} elseif (-not $winPermanent -and $winChannel -notmatch "KMS") {
    $winVerdict = "CHUA KICH HOAT"
} elseif ($winChannel -match "KMS") {
    $winVerdict = "CAN KIEM TRA THU CONG (kenh KMS, chua co bang chung crack cu the - doi chieu voi KMS server noi bo cong ty neu co)"
} else {
    $winVerdict = "CAN KIEM TRA THU CONG"
}

if ($officeStatus -eq "LICENSED" -and ($officeChannel -in @("OEM","RETAIL") -or $officeChannel -match "SUBSCRIPTION") -and -not $hasHardEvidence) {
    $officeVerdict = "CHINH HANG (Genuine)"
} elseif ($hasHardEvidence -and $osppPath) {
    $officeVerdict = "VI PHAM - DUNG CRACK"
} elseif (-not $osppPath) {
    $officeVerdict = "KHONG CAI OFFICE"
} elseif ($officeStatus -ne "LICENSED" -and $officeChannel -notmatch "KMS") {
    $officeVerdict = "CHUA KICH HOAT"
} elseif ($officeChannel -match "KMS") {
    $officeVerdict = "CAN KIEM TRA THU CONG (kenh KMS, chua co bang chung crack cu the - doi chieu voi KMS server noi bo cong ty neu co)"
} else {
    $officeVerdict = "CAN KIEM TRA THU CONG"
}

Write-Host "`n=================== KET LUAN DUT KHOAT ===================" -ForegroundColor Cyan
Write-Host "Windows : $winVerdict  (Channel: $winChannel, Build: $winBuild)"
Write-Host "Office  : $officeVerdict  (Channel: $officeChannel)"

# ==================================================================
# PHAN F: XUAT CSV IMPORT - dung DUNG 18 cot, DUNG TEN, DUNG THU TU
#         nhu sheet "Danh sach kiem tra" trong file Excel goc.
#         QUAN TRONG: dung Add-Member tuan tu (khong dung hashtable @{})
#         de dam bao thu tu cot luon co dinh moi lan chay, tren moi ban PowerShell.
# ==================================================================
$giaWindowsPro = 3000000   # << CHINH LAI SO NAY cho khop gia cong ty dang mua thuc te
$giaOffice     = 3000000   # << CHINH LAI SO NAY cho khop gia cong ty dang mua thuc te

$canMuaWindows = ($winVerdict -match "VI PHAM|CHUA KICH HOAT")
$canMuaOffice  = ($officeVerdict -match "VI PHAM|CHUA KICH HOAT")
$canMua = if ($canMuaWindows -or $canMuaOffice) {"Co"} else {"Khong"}

$chiPhi = 0
if ($canMuaWindows) { $chiPhi += $giaWindowsPro }
if ($canMuaOffice)  { $chiPhi += $giaOffice }

$ghiChuList = @()
if ($foundTools.Count -gt 0) { $ghiChuList += "Phat hien $($foundTools.Count) file/thu muc cong cu crack: $($foundTools -join ', ')" }
if ($suspiciousTasks.Count -gt 0) { $ghiChuList += "Co Scheduled Task nghi ngo KMS: $(($suspiciousTasks | ForEach-Object {$_.TaskName}) -join ', ')" }
if ($reinstallFlag -match "NGHI VAN CAI LAI BAN KHAC") { $ghiChuList += "OEM key firmware KHONG khop kenh kich hoat hien tai - da cai lai edition khac" }
if ($winVerdict -match "CAN KIEM TRA THU CONG" -or $officeVerdict -match "CAN KIEM TRA THU CONG") { $ghiChuList += "Kenh KMS - can doi chieu voi danh sach KMS server noi bo hop phap cua cong ty (neu co) truoc khi ket luan" }
if ($ghiChuList.Count -eq 0) { $ghiChuList += "Khong phat hien dau hieu bat thuong" }
$ghiChu = $ghiChuList -join " | "

$nguoiSuDung = $cs.UserName
$winKeyDisplay = if ($winPartialKey) {"*****-*****-*****-*****-$winPartialKey"} elseif ($oa3Key) {$oa3Key} else {""}
$officeKeyDisplay = if ($officePartialKey) {"*****-*****-*****-*****-$officePartialKey"} else {""}

# --- Tao dong du lieu theo dung thu tu 18 cot bang Add-Member (giu thu tu tuyet doi) ---
$importRow = New-Object PSObject
$importRow | Add-Member NoteProperty "STT" ""
$importRow | Add-Member NoteProperty "Tên máy (Hostname)" $hostname
$importRow | Add-Member NoteProperty "Loại thiết bị" $deviceType
$importRow | Add-Member NoteProperty "Người sử dụng" $nguoiSuDung
$importRow | Add-Member NoteProperty "Phòng ban" ""
$importRow | Add-Member NoteProperty "Hệ điều hành (Windows)" $winCaption
$importRow | Add-Member NoteProperty "Phiên bản Windows" $winVersionDisplay
$importRow | Add-Member NoteProperty "Trạng thái bản quyền Windows" $winVerdict
$importRow | Add-Member NoteProperty "Product Key Windows (nếu có)" $winKeyDisplay
$importRow | Add-Member NoteProperty "Office đã cài" $(if($osppPath){"Co"}else{"Khong"})
$importRow | Add-Member NoteProperty "Phiên bản Office" $officeVersionName
$importRow | Add-Member NoteProperty "Trạng thái bản quyền Office" $officeVerdict
$importRow | Add-Member NoteProperty "Product Key Office (nếu có)" $officeKeyDisplay
$importRow | Add-Member NoteProperty "Ngày kiểm tra" $today
$importRow | Add-Member NoteProperty "Người kiểm tra" $env:USERNAME
$importRow | Add-Member NoteProperty "Cần mua bản quyền?" $canMua
$importRow | Add-Member NoteProperty "Ước tính chi phí (VNĐ)" $chiPhi
$importRow | Add-Member NoteProperty "Ghi chú" $ghiChu

$importCsvPath = Join-Path $scriptDir "KetQua_BanQuyen_$hostname`_$today.csv"
$importRow | Export-Csv -Path $importCsvPath -NoTypeInformation -Encoding UTF8

Write-Host "`n>>> FILE IMPORT CHUAN (18 cot, dung thu tu): $importCsvPath" -ForegroundColor Green

# --- File CSV ky thuat rieng (bang chung chi tiet, KHONG dung de import, chi de doi chieu/luu tru) ---
$techRow = New-Object PSObject
$techRow | Add-Member NoteProperty "Hostname" $hostname
$techRow | Add-Member NoteProperty "Model" "$($cs.Manufacturer) $($cs.Model)"
$techRow | Add-Member NoteProperty "Serial Number" $bios.SerialNumber
$techRow | Add-Member NoteProperty "CPU" $cpu[0].Name
$techRow | Add-Member NoteProperty "RAM GB" $totalRamGB
$techRow | Add-Member NoteProperty "O dia" ($diskInfo -join "; ")
$techRow | Add-Member NoteProperty "GPU" ($gpuInfo -join "; ")
$techRow | Add-Member NoteProperty "Windows Build" $winBuild
$techRow | Add-Member NoteProperty "Windows Channel" $winChannel
$techRow | Add-Member NoteProperty "Office Channel" $officeChannel
$techRow | Add-Member NoteProperty "OEM Key co trong firmware" $(if($oa3Key -ne ""){"Co"}else{"Khong/Khong ap dung"})
$techRow | Add-Member NoteProperty "Doi chieu OEM key vs Windows dang chay" $reinstallFlag
$techRow | Add-Member NoteProperty "Cong cu crack phat hien (chi tiet)" ($foundTools -join "; ")
$techRow | Add-Member NoteProperty "Scheduled Task nghi ngo (chi tiet)" (($suspiciousTasks | ForEach-Object {$_.TaskName}) -join "; ")

$techCsvPath = Join-Path $scriptDir "ChiTietKyThuat_$hostname`_$today.csv"
$techRow | Export-Csv -Path $techCsvPath -NoTypeInformation -Encoding UTF8

Write-Host ">>> File bang chung ky thuat (luu tru noi bo): $techCsvPath" -ForegroundColor DarkGray

# ==================================================================
# PHAN G: COPY NHANH DONG DU LIEU VAO EXCEL (tuy chon, khong bat buoc
#         vi file CSV Phan F da co the import truc tiep)
# ==================================================================
$excelRow = ($importRow.PSObject.Properties | ForEach-Object { $_.Value }) -join "`t"

Write-Host "`n=================== DONG DU LIEU - COPY VAO EXCEL (tuy chon) ===================" -ForegroundColor Magenta
Write-Host $excelRow
Write-Host "===================================================================================" -ForegroundColor Magenta

$clipOk = $true
try {
    $excelRow | clip.exe 2>$null
    if ($LASTEXITCODE -ne 0) { $clipOk = $false }
} catch { $clipOk = $false }

if ($clipOk) {
    Write-Host "(Da copy vao Clipboard - co the Ctrl+V thang vao Excel neu khong dung file CSV import)" -ForegroundColor Green
} else {
    Write-Host "(Khong copy duoc Clipboard tren may nay - khong sao, dung truc tiep file $importCsvPath de import)" -ForegroundColor DarkYellow
}

Write-Host "`n==================================================================" -ForegroundColor Cyan
Write-Host " HOAN TAT. 2 file da tao:" -ForegroundColor Cyan
Write-Host "   1) $importCsvPath   <- IMPORT file nay vao he thong" -ForegroundColor Cyan
Write-Host "   2) $techCsvPath   <- luu tru noi bo, doi chieu khi can" -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan
