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
# 17,23 = May chu (Main Server Chassis / Rack Mount Chassis) theo chuan SMBIOS
$laptopChassis = @(8,9,10,11,14,30,31)
$serverChassis = @(17,23)
$deviceType = "PC"
if ($enc -and $enc.ChassisTypes) {
    foreach ($ct in $enc.ChassisTypes) {
        if ($laptopChassis -contains $ct) { $deviceType = "Laptop" }
        if ($serverChassis -contains $ct) { $deviceType = "Server" }
    }
}
# Uu tien xac dinh theo He dieu hanh: neu cai Windows Server thi luon la "Server", bat ke
# chassis bao gi (nhieu server ao hoa/mini-PC lam server khong bao dung chassis chuan)
if ($os -and $os.Caption -match "Server") { $deviceType = "Server" }

$totalRamGB = 0
if ($ram) { $totalRamGB = [math]::Round((($ram | Measure-Object -Property Capacity -Sum).Sum) / 1GB, 1) }

$diskInfo = @()
foreach ($d in $disks) { $diskInfo += "$($d.Model) ($([math]::Round($d.Size/1GB,0))GB)" }

$gpuInfo = @()
foreach ($g in $gpus) { $gpuInfo += $g.Name }

Write-Host "`n--- A. Cau hinh may ---" -ForegroundColor Yellow
Write-Host "Model         : $($cs.Manufacturer) $($cs.Model)"
Write-Host "Serial Number : $($bios.SerialNumber)"
$mfg = "$($cs.Manufacturer)".ToLower()
$sn = "$($bios.SerialNumber)".Trim()
if ($sn -and $sn -ne "System Serial Number") {
    if ($mfg -like "*dell*") {
        Write-Host "Link check specs hang  : https://www.dell.com/support/home/product-support/servicetag/$sn/overview" -ForegroundColor Cyan
    } elseif ($mfg -like "*hp*") {
        Write-Host "Link check specs hang  : https://support.hp.com/us-en/drivers/selfservice/identify?q=$sn" -ForegroundColor Cyan
    } elseif ($mfg -like "*lenovo*") {
        Write-Host "Link check specs hang  : https://pcsupport.lenovo.com/us/en/products/search?query=$sn" -ForegroundColor Cyan
    }
}
Write-Host "Loai thiet bi : $deviceType"
Write-Host "CPU           : $($cpu[0].Name)"
Write-Host "RAM           : $totalRamGB GB"
Write-Host "O dia         : $($diskInfo -join '; ')"
Write-Host "GPU           : $($gpuInfo -join '; ')"
Write-Host "Mainboard     : $($mb.Manufacturer) $($mb.Product)"

# ==================================================================
# PHAN B0: DANH SACH KMS SERVER - dung chung cho ca kiem tra Windows va Office
# ==================================================================
# << CHINH SUA O DAY: dien ten/IP cua KMS Host NOI BO cong ty (neu co) vao day.
#    May nao tro ve dung server trong danh sach nay se KHONG bi nghi crack du kenh la KMS.
$companyKmsServers = @(
    # "kms.congtyban.com.vn"
    # "192.168.1.10"
)

# Danh sach KMS server CONG KHAI (public/free) pho bien nhat dung de crack ban quyen
# Windows/Office qua Internet - KHONG phai ha tang noi bo cua bat ky cong ty nao, ai
# cung dung chung duoc. May nao dang tro ve 1 trong cac dia chi nay la BANG CHUNG CUNG
# (khong con la "co the KMS noi bo hop phap") vi khong cong ty nao so huu cac server nay.
# Danh sach nay chi de SO SANH/PHAT HIEN (IOC - Indicator of Compromise), KHONG phai
# huong dan su dung.
$publicKmsServers = @(
    "kms9.msguides.com","kms8.msguides.com","kms7.msguides.com","msguides.com",
    "kms.digiboy.ir","kms.03k.org","kms.luns.host","kms.cangming.tech",
    "kms.lotro.cc","kdms.cc","kms.rmxi.dev","kms.moe","kms.02016.icu"
)

function Get-KmsServerCandidates {
    # slmgr /dlv va ospp.vbs /dstatus dung NHIEU nhan khac nhau tuy truong hop de chi ra
    # KMS server dang duoc dung, KHONG chi 1 dang co dinh:
    #  - "Registered KMS machine name" : may da lien he thanh cong toi KMS nay (slmgr)
    #  - "KMS machine registry override defined" : gia tri BI GHI DE THU CONG vao registry -
    #    day CHINH LA cach cac tool crack (KMSAuto, KMSpico...) hay dung de tro Office/Windows
    #    ve KMS server cong khai qua Internet, khac voi may dung AD tu dong do KMS noi bo.
    #  - "KMS machine name" : bien the ngan gon hon xuat hien tren mot so ban Windows/Office.
    # Lay TAT CA cac dang tim thay, uu tien kiem tra public KMS tren moi candidate.
    param([string]$Text)
    $candidates = @()
    if ($Text -match "KMS machine registry override defined\s*:\s*(\S+)") { $candidates += $matches[1] }
    if ($Text -match "Registered KMS machine name\s*:\s*(\S+)") { $candidates += $matches[1] }
    if ($Text -match "KMS machine name\s*:\s*(\S+)") { $candidates += $matches[1] }
    return ($candidates | Select-Object -Unique)
}

function Test-PublicKmsServer {
    param([string]$ServerRaw)
    if (-not $ServerRaw) { return $false }
    # Bo port (vd ":1688") va khoang trang thua truoc khi so sanh
    $srv = ($ServerRaw -replace ':\d+$','').Trim().ToLower()
    if (-not $srv) { return $false }
    # Neu trung/la subdomain cua whitelist noi bo cong ty -> KHONG phai public/crack
    foreach ($w in $companyKmsServers) {
        $wl = $w.Trim().ToLower()
        if ($wl -and ($srv -eq $wl -or $srv.EndsWith(".$wl"))) { return $false }
    }
    foreach ($p in $publicKmsServers) {
        $pl = $p.Trim().ToLower()
        if ($pl -and ($srv -eq $pl -or $srv.EndsWith(".$pl"))) { return $true }
    }
    return $false
}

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
$winKmsServer = ""
$winKmsIsPublic = $false

if (Test-Path $slmgrPath) {
    $xprLines = cscript //nologo $slmgrPath /xpr 2>$null
    $dliLines = cscript //nologo $slmgrPath /dli 2>$null
    # /dlv (verbose) can them de lay dong "Registered KMS machine name" - /dli KHONG co dong nay
    $dlvLines = cscript //nologo $slmgrPath /dlv 2>$null
    $xpr = $xprLines -join "`n"
    $dli = $dliLines -join "`n"
    $dlv = $dlvLines -join "`n"

    Write-Host $xpr
    Write-Host $dli
    Write-Host $dlv

    if ($dli -match "OEM") { $winChannel = "OEM" }
    elseif ($dli -match "RETAIL") { $winChannel = "RETAIL" }
    elseif ($dli -match "VOLUME_MAK|MAK channel") { $winChannel = "VOLUME_MAK (Volume License - MAK)" }
    elseif ($dli -match "VOLUME_KMSCLIENT|KMS") { $winChannel = "VOLUME_KMSCLIENT (KMS)" }

    if ($xpr -match "permanently activated") { $winPermanent = $true }
    if ($xpr -match "will expire on") { $winKmsExpiry = $true }

    # Lay ten/dia chi KMS server ma may nay dang tro ve (co the co nhieu dang nhan khac
    # nhau - xem ham Get-KmsServerCandidates). Uu tien candidate nao trung public KMS.
    $winKmsCandidates = Get-KmsServerCandidates -Text $dlv
    foreach ($cand in $winKmsCandidates) {
        if (Test-PublicKmsServer -ServerRaw $cand) { $winKmsServer = $cand; $winKmsIsPublic = $true; break }
    }
    if (-not $winKmsIsPublic -and $winKmsCandidates.Count -gt 0) { $winKmsServer = $winKmsCandidates[0] }

    if ($winKmsServer) {
        if ($winKmsIsPublic) {
            Write-Host "!!! KMS machine name '$winKmsServer' TRUNG DANH SACH KMS SERVER CONG KHAI (public/free) - day la BANG CHUNG CUNG cho thay Windows duoc kich hoat CRACK qua Internet, khong phai KMS noi bo cong ty." -ForegroundColor Red
        } else {
            Write-Host "KMS machine name: $winKmsServer (khong trung danh sach public KMS da biet - can doi chieu co phai KMS Host noi bo cong ty khong)" -ForegroundColor DarkYellow
        }
    }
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
            # QUAN TRONG: OEM key co trong firmware NHUNG kenh kich hoat hien tai KHONG phai OEM
            # co THE la 2 truong hop hoan toan khac nhau, KHONG the ket luan la crack ngay:
            #  (a) HOP LE: nguoi dung da MUA nang cap edition chinh hang (vd Home -> Pro qua
            #      Microsoft Store hoac nhap key Pro that mua rieng) - khi do he thong se
            #      kich hoat qua kenh RETAIL, khong con la OEM nua, du hoan toan hop phap.
            #  (b) KHONG HOP LE: cai lai edition khac va dung KMS/crack de kich hoat.
            # -> Khong the phan biet 2 truong hop nay chi bang phan mem, PHAI co nguoi kiem tra
            #    lai (hoa don mua Pro Upgrade, lich su mua hang Microsoft Store cua tai khoan).
            $reinstallFlag = "CAN KIEM TRA THEM: May co OEM key goc trong firmware nhung Windows hien tai kich hoat qua kenh '$winChannel' (khong phai OEM). Co the la (a) da MUA nang cap edition hop le (Home->Pro qua Microsoft Store/key rieng) - HOP LE, hoac (b) cai lai edition khac va dung KMS/crack - KHONG HOP LE. Can doi chieu hoa don/lich su mua hang truoc khi ket luan, KHONG tu dong quy la vi pham."
        }
    } elseif ($winChannel -match "RETAIL") {
        # Retail (mua rieng, tu cai) KHONG BAO GIO co OA3x key gan firmware - day la BINH THUONG,
        # khong phai dau hieu bat thuong. OA3x key CHI ap dung cho may OEM co san Windows.
        $reinstallFlag = "BINH THUONG - May kich hoat bang Retail key (mua rieng/tu lap rap), khong co OEM key gan firmware la dieu hien nhien, KHONG phai dau hieu bat thuong."
    } elseif ($winChannel -match "KMS|MAK") {
        # Volume/KMS/MAK client (vd domain cong ty co KMS host rieng, hoac may chu Server dung
        # Volume License pho bien) cung khong nhat thiet co OA3x key
        $reinstallFlag = "BINH THUONG - May kich hoat qua Volume License (KMS/MAK - co the la KMS server noi bo cong ty hoac Volume License cua Server), khong co OEM key gan firmware la dieu binh thuong doi voi may dung Volume License."
    } else {
        $reinstallFlag = "CAN KIEM TRA THEM: May dang chay '$winCaption', khong xac dinh duoc kenh kich hoat VA khong co OEM key trong firmware - can kiem tra thu cong (co the la may tu lap rap dung ban chua kich hoat, hoac loi doc du lieu)."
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
$officeKmsServer = ""
$officeKmsIsPublic = $false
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
    elseif ($dstatus -match "VOLUME_MAK|MAK channel") { $officeChannel = "VOLUME_MAK (Volume License - MAK)" }
    elseif ($dstatus -match "VOLUME_KMSCLIENT|KMS") { $officeChannel = "VOLUME_KMSCLIENT (KMS)" }

    # Lay ten KMS server ma Office dang tro ve - dung ham chung ho tro nhieu dang nhan
    # (bao gom ca "KMS machine registry override defined" - dang thuong thay khi bi crack
    # ghi de registry de tro thang ve KMS cong khai, như case kms.digiboy.ir da gap thuc te)
    $officeKmsCandidates = Get-KmsServerCandidates -Text $dstatus
    foreach ($cand in $officeKmsCandidates) {
        if (Test-PublicKmsServer -ServerRaw $cand) { $officeKmsServer = $cand; $officeKmsIsPublic = $true; break }
    }
    if (-not $officeKmsIsPublic -and $officeKmsCandidates.Count -gt 0) { $officeKmsServer = $officeKmsCandidates[0] }
    if ($officeKmsServer -and $officeKmsIsPublic) {
        Write-Host "!!! Office KMS machine name '$officeKmsServer' TRUNG DANH SACH KMS SERVER CONG KHAI (public/free) - BANG CHUNG CUNG cho thay Office duoc kich hoat CRACK qua Internet." -ForegroundColor Red
    }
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

# Cac chu ky NGAN/chung chung (de trung nham voi ten file binh thuong) can regex \b (word boundary)
# thay vi wildcard don thuan. Vd "AAct" wildcard se khop nham "MyAactivityLog.docx" (chua "Aact"
# lien tuc trong "Aactivity") - dung \bAAct\b se KHONG khop vi sau "AAct" van la chu ("ivity"),
# khong co ranh gioi tu. Cac ten dai/dac trung (KMSAuto, Ratiborus...) giu wildcard binh thuong
# vi it rui ro trung ten hon nhieu.
$shortSignatures = @("AAct")

$scanFolders = @("$env:ProgramFiles", "${env:ProgramFiles(x86)}",
                  "$env:USERPROFILE\Downloads", "$env:USERPROFILE\Desktop", "C:\ProgramData")

$foundTools = @()
foreach ($folder in $scanFolders) {
    if ($folder -and (Test-Path $folder)) {
        foreach ($sig in $crackSignatures) {
            if ($shortSignatures -contains $sig) {
                # Signature ngan: lay toan bo ten file/thu muc trong pham vi gioi han roi loc bang regex \b
                $candidates = Get-ChildItem -Path $folder -Recurse -ErrorAction SilentlyContinue |
                                Select-Object -First 3000
                $hits = $candidates | Where-Object { $_.Name -match "\b$sig\b" } | Select-Object -First 5
            } else {
                $hits = Get-ChildItem -Path $folder -Filter "*$sig*" -Recurse -ErrorAction SilentlyContinue |
                         Select-Object -First 5
            }
            foreach ($h in $hits) { $foundTools += $h.FullName }
        }
    }
}
$foundTools = $foundTools | Select-Object -Unique

if ($foundTools.Count -gt 0) {
    Write-Host "!!! PHAT HIEN file/thu muc nghi ngo cong cu crack (CAN KIEM TRA THU CONG TRUOC KHI KET LUAN - co the la file/tai lieu THAM KHAO ve cong cu nay, khong phai ban than cong cu):" -ForegroundColor Red
    $foundTools | ForEach-Object { Write-Host "   - $_" -ForegroundColor Red }
} else {
    Write-Host "Khong phat hien ten file/thu muc trung voi danh sach cong cu crack pho bien." -ForegroundColor Green
}

# --- Ham parse CSV thu cong, dung khi ConvertFrom-Csv KHONG ton tai (PowerShell 2.0 -
#     mac dinh tren Windows Server 2008 R2 nguyen ban chua cai them WMF 5.1). ConvertFrom-Csv
#     CHI co tu PowerShell 3.0 tro len - thieu ham nay se lam mat toan bo phan quet
#     Scheduled Task tren cac Server doi 2008 R2 chua nang cap PowerShell. ---
function ConvertFrom-CsvManual {
    param([string[]]$Lines)
    $result = @()
    if ($Lines.Count -lt 2) { return $result }
    $header = ($Lines[0].Trim('"')) -split '","'
    for ($i = 1; $i -lt $Lines.Count; $i++) {
        if ([string]::IsNullOrWhiteSpace($Lines[$i])) { continue }
        $fields = ($Lines[$i].Trim('"')) -split '","'
        $obj = New-Object PSObject
        for ($j = 0; $j -lt $header.Count; $j++) {
            $val = if ($j -lt $fields.Count) { $fields[$j] } else { "" }
            $obj | Add-Member NoteProperty $header[$j] $val
        }
        $result += $obj
    }
    return $result
}

# schtasks.exe co san tren MOI phien ban Windows (kem ca Win7/2008), khong can module rieng
$taskRaw = schtasks /query /fo CSV /v 2>$null
$namedCrackTasks = @()      # Bang chung CUNG: task neu dich danh ten cong cu crack
$genericKmsTasks = @()      # Bang chung MEM: chi goi slmgr/ospp /act,/ato chung chung -
                             # RAT NHIEU CONG TY co KMS server noi bo hop phap cung dung
                             # scheduled task nhu the nay de tu dong gia han kich hoat -
                             # KHONG the coi day la bang chung crack chac chan.
if ($taskRaw) {
    if (Get-Command ConvertFrom-Csv -ErrorAction SilentlyContinue) {
        $taskCsv = $taskRaw | ConvertFrom-Csv
    } else {
        Write-Host "(PowerShell 2.0 phat hien - dung ham parse CSV du phong cho ConvertFrom-Csv)" -ForegroundColor DarkGray
        $taskCsv = ConvertFrom-CsvManual -Lines $taskRaw
    }
    $namedCrackTasks = $taskCsv | Where-Object {
        $cmd = $_."Task To Run"
        $name = $_.TaskName
        ($cmd -match "KMSAuto|KMSpico|KMS_VL_ALL|HEU_KMS|Re-?Loader|Microsoft ?Toolkit|Ratiborus|AAct|CODYQX4") -or
        ($name -match "KMSAuto|KMSpico|KMS_VL_ALL|HEU_KMS|Re-?Loader|Ratiborus|AAct(?!ive)|CODYQX4")
    } | Select-Object -Unique -Property TaskName

    $genericKmsTasks = $taskCsv | Where-Object {
        $cmd = $_."Task To Run"
        (($cmd -match "slmgr\.vbs.*\/act") -or ($cmd -match "ospp\.vbs.*\/act") -or ($cmd -match "\/skms\b|\/ato\b")) -and
        -not ($cmd -match "KMSAuto|KMSpico|KMS_VL_ALL|HEU_KMS|Re-?Loader|Microsoft ?Toolkit|Ratiborus|AAct|CODYQX4")
    } | Select-Object -Unique -Property TaskName

    # Giu bien $suspiciousTasks (ten cu) tro toi tat ca de tuong thich cac cho khac trong script con dung
    $suspiciousTasks = $namedCrackTasks + $genericKmsTasks
}

if ($namedCrackTasks.Count -gt 0) {
    Write-Host "!!! PHAT HIEN Scheduled Task NEU DICH DANH cong cu crack:" -ForegroundColor Red
    $namedCrackTasks | ForEach-Object { Write-Host "   - $($_.TaskName)" -ForegroundColor Red }
}
if ($genericKmsTasks.Count -gt 0) {
    Write-Host "Co Scheduled Task goi slmgr/ospp de kich hoat (CHUA CHAC la crack - co the la KMS server noi bo cong ty hop phap, can doi chieu):" -ForegroundColor DarkYellow
    $genericKmsTasks | ForEach-Object { Write-Host "   - $($_.TaskName)" -ForegroundColor DarkYellow }
}
if ($namedCrackTasks.Count -eq 0 -and $genericKmsTasks.Count -eq 0) {
    Write-Host "Khong phat hien Scheduled Task lien quan KMS/kich hoat bat thuong." -ForegroundColor Green
}

# ==================================================================
# PHAN E: KET LUAN DUT KHOAT
# ==================================================================
# Bang chung CUNG dung chung (may lien quan ca 2): tim thay CU THE ten cong cu crack
# (file hoac task dich danh) - ap dung cho ca Windows lan Office vi cung 1 may.
$hasHardEvidenceCommon = ($foundTools.Count -gt 0) -or ($namedCrackTasks.Count -gt 0)

# Bang chung CUNG RIENG cho tung san pham: trỏ ve KMS server CONG KHAI (public/free)
# - vi day la ha tang crack qua Internet, KHONG thể la KMS noi bo hop phap cua bat ky
# cong ty nao. Tach rieng Windows/Office de KHONG ket toi oan san pham con lai neu
# chi 1 trong 2 (vd chi Office) dang tro ve public KMS con san pham kia van hop le.
$hasHardEvidence = $hasHardEvidenceCommon -or $winKmsIsPublic -or $officeKmsIsPublic   # giu bien cu de tuong thich cho khac trong script con dung
$winHasHardEvidence = $hasHardEvidenceCommon -or $winKmsIsPublic
$officeHasHardEvidence = $hasHardEvidenceCommon -or $officeKmsIsPublic

# Bang chung MEM: dang nghi van nhung KHONG du de ket luan chac chan, can nguoi kiem tra lai
$hasSoftEvidence = ($genericKmsTasks.Count -gt 0) -or ($reinstallFlag -match "CAN KIEM TRA THEM")

if ($winPermanent -and $winChannel -in @("OEM","RETAIL") -and -not $winHasHardEvidence -and -not $hasSoftEvidence) {
    $winVerdict = "CHINH HANG (Genuine)"
} elseif ($winHasHardEvidence) {
    $winVerdict = if ($winKmsIsPublic) { "VI PHAM - DUNG CRACK (kich hoat qua KMS server cong khai/public: $winKmsServer)" } else { "VI PHAM - DUNG CRACK" }
} elseif ($hasSoftEvidence) {
    $winVerdict = "CAN KIEM TRA THU CONG (co dau hieu can doi chieu them - xem cot Ghi chu)"
} elseif (-not $winPermanent -and $winChannel -notmatch "KMS|MAK") {
    $winVerdict = "CHUA KICH HOAT"
} elseif ($winChannel -match "KMS|MAK") {
    $winVerdict = "CAN KIEM TRA THU CONG (kenh Volume License KMS/MAK, chua co bang chung crack cu the - doi chieu voi KMS server/danh sach MAK noi bo cong ty neu co)"
} else {
    $winVerdict = "CAN KIEM TRA THU CONG"
}

if ($officeStatus -eq "LICENSED" -and ($officeChannel -in @("OEM","RETAIL") -or $officeChannel -match "SUBSCRIPTION") -and -not $officeHasHardEvidence) {
    $officeVerdict = "CHINH HANG (Genuine)"
} elseif ($officeHasHardEvidence -and $osppPath) {
    $officeVerdict = if ($officeKmsIsPublic) { "VI PHAM - DUNG CRACK (kich hoat qua KMS server cong khai/public: $officeKmsServer)" } else { "VI PHAM - DUNG CRACK" }
} elseif (-not $osppPath) {
    $officeVerdict = "KHONG CAI OFFICE"
} elseif ($officeStatus -ne "LICENSED" -and $officeChannel -notmatch "KMS|MAK") {
    $officeVerdict = "CHUA KICH HOAT"
} elseif ($officeChannel -match "KMS|MAK") {
    $officeVerdict = "CAN KIEM TRA THU CONG (kenh Volume License KMS/MAK, chua co bang chung crack cu the - doi chieu voi KMS server/danh sach MAK noi bo cong ty neu co)"
} else {
    $officeVerdict = "CAN KIEM TRA THU CONG"
}

Write-Host "`n=================== KET LUAN DUT KHOAT ===================" -ForegroundColor Cyan
Write-Host "Windows : $winVerdict  (Channel: $winChannel, Build: $winBuild)"
Write-Host "Office  : $officeVerdict  (Channel: $officeChannel)"

if ($deviceType -eq "Server") {
    Write-Host "`n!!! LUU Y RIENG CHO WINDOWS SERVER !!!" -ForegroundColor Yellow
    Write-Host "Ket luan tren CHI xac nhan ban than he dieu hanh Windows Server da duoc kich hoat." -ForegroundColor Yellow
    Write-Host "Script NAY KHONG THE kiem tra CAL (Client Access License) - so luong user/device" -ForegroundColor Yellow
    Write-Host "duoc phep ket noi vao server nay co du giay phep hay khong. Day la loai giay phep" -ForegroundColor Yellow
    Write-Host "RIENG, mua rieng, khong the doc duoc qua slmgr/ospp. Ban can doi chieu thu cong" -ForegroundColor Yellow
    Write-Host "voi hoa don CAL va so nguoi/thiet bi thuc te dang ket noi (RDS, File Server, AD...)." -ForegroundColor Yellow
    Write-Host "Ngoai ra: neu server nay la host ao hoa (Hyper-V) chay nhieu may ao, ban Standard" -ForegroundColor Yellow
    Write-Host "chi cho phep 2 VM/host, ban Datacenter moi khong gioi han - script khong dem duoc" -ForegroundColor Yellow
    Write-Host "so luong VM dang chay, can ban tu kiem tra rieng." -ForegroundColor Yellow
}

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
if ($foundTools.Count -gt 0) { $ghiChuList += "Phat hien $($foundTools.Count) file/thu muc TRUNG TEN cong cu crack (can mo xem tan noi truoc khi ket luan, co the la tai lieu tham khao): $($foundTools -join ', ')" }
if ($namedCrackTasks.Count -gt 0) { $ghiChuList += "Co Scheduled Task NEU DICH DANH cong cu crack: $(($namedCrackTasks | ForEach-Object {$_.TaskName}) -join ', ')" }
if ($genericKmsTasks.Count -gt 0) { $ghiChuList += "Co Scheduled Task tu dong kich hoat qua slmgr/ospp (CHUA CHAC crack - doi chieu KMS server noi bo cong ty): $(($genericKmsTasks | ForEach-Object {$_.TaskName}) -join ', ')" }
if ($reinstallFlag -match "CAN KIEM TRA THEM") { $ghiChuList += $reinstallFlag }
if ($winVerdict -match "kenh KMS" -or $officeVerdict -match "kenh KMS") { $ghiChuList += "Kenh KMS - can doi chieu voi danh sach KMS server noi bo hop phap cua cong ty (neu co) truoc khi ket luan" }
if ($winKmsIsPublic) { $ghiChuList += "Windows dang kich hoat qua KMS server CONG KHAI '$winKmsServer' - day la dich vu crack qua Internet, KHONG phai KMS noi bo cong ty" }
if ($officeKmsIsPublic) { $ghiChuList += "Office dang kich hoat qua KMS server CONG KHAI '$officeKmsServer' - day la dich vu crack qua Internet, KHONG phai KMS noi bo cong ty" }
if ($deviceType -eq "Server") { $ghiChuList += "LUU Y: Day la Windows Server - ket luan chi xac nhan OS da kich hoat, CHUA kiem tra CAL (Client Access License) va so luong VM neu la host ao hoa - can doi chieu thu cong" }
if ($ghiChuList.Count -eq 0) { $ghiChuList += "Khong phat hien dau hieu bat thuong" }
$ghiChu = $ghiChuList -join " | "

# ------------------------------------------------------------------
# COT RIENG: CAN KIEM TRA LAI? - tach bach voi Ghi chu chung, de loc nhanh
# trong Excel/he thong import nhung dong con nghi van/chua chac chan,
# KHONG lien quan gi den "Co" hay "Khong" cua Trang thai ban quyen.
# ------------------------------------------------------------------
$canKiemTraLai = if ($winVerdict -match "CAN KIEM TRA THU CONG" -or $officeVerdict -match "CAN KIEM TRA THU CONG") {"Co"} else {"Khong"}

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
$importRow | Add-Member NoteProperty "Cần kiểm tra lại?" $canKiemTraLai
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
$techRow | Add-Member NoteProperty "Windows KMS machine name" $(if($winKmsServer){"$winKmsServer $(if($winKmsIsPublic){'(CONG KHAI/PUBLIC - nghi crack)'}else{''})"}else{""})
$techRow | Add-Member NoteProperty "Office Channel" $officeChannel
$techRow | Add-Member NoteProperty "Office KMS machine name" $(if($officeKmsServer){"$officeKmsServer $(if($officeKmsIsPublic){'(CONG KHAI/PUBLIC - nghi crack)'}else{''})"}else{""})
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
