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

# ------------------------------------------------------------------
# GUARD: Neu WMI bi loi/bi tat (may nhiem malware pha WMI repository, hoac Group Policy
# chan WMI Provider Host) thi $cs/$bios se RONG, script van chay tiep AM THAM voi du lieu
# rong - de khien nguoi doc hieu nham la "khong co gi bat thuong" thay vi "khong doc duoc".
# Canh bao ngay tu dau de nguoi kiem tra biet ket qua khong dang tin cay tren may nay.
# ------------------------------------------------------------------
if (-not $cs -or -not $bios) {
    Write-Host "!!! CANH BAO NGHIEM TRONG: KHONG THE doc du lieu qua WMI (Win32_ComputerSystem/Win32_BIOS rong)." -ForegroundColor Red
    Write-Host "Nguyen nhan co the: dich vu WMI bi tat/loi, WMI repository bi hong, hoac bi malware/Group Policy chan." -ForegroundColor Red
    Write-Host "KET QUA TU SCRIPT NAY SE KHONG DAY DU VA KHONG DANG TIN CAY - can kiem tra thu cong truc tiep tren may (chay 'winmgmt /verifyrepository' de kiem tra WMI, hoac lien he IT de xu ly WMI truoc khi audit lai)." -ForegroundColor Red
}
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

# ------------------------------------------------------------------
# PHAT HIEN MAY AO (Virtual Machine) - cach ap dung ban quyen cho VM KHAC HAN may vat ly:
# neu host (may chu vat ly chay Hyper-V/VMware/ESXi) da co Windows Server DATACENTER,
# cac VM Windows Server con BEN TRONG co the KHONG CAN license rieng (Datacenter cho phep
# so luong VM khong gioi han tren cung 1 host). Neu khong phat hien duoc day la VM, co the
# hieu lam la "moi VM phai tu co license rieng" va tinh sai so tien can mua.
# ------------------------------------------------------------------
$isVirtualMachine = $false
$vmHypervisor = ""
if ($cs -and $cs.Model -match "Virtual Machine|VMware|VirtualBox|KVM|Xen|Bochs") {
    $isVirtualMachine = $true
    if ($cs.Model -match "Virtual Machine") { $vmHypervisor = "Hyper-V" }
    elseif ($cs.Model -match "VMware") { $vmHypervisor = "VMware" }
    elseif ($cs.Model -match "VirtualBox") { $vmHypervisor = "VirtualBox" }
    else { $vmHypervisor = $cs.Model }
}
if (-not $isVirtualMachine -and $bios -and $bios.SerialNumber -match "VMware|VBOX|Virtual") {
    $isVirtualMachine = $true
    $vmHypervisor = "Khong ro (phat hien qua BIOS Serial Number)"
}
if ($isVirtualMachine) {
    Write-Host "Phat hien: day la MAY AO (Virtual Machine), hypervisor: $vmHypervisor. Cach tinh ban quyen KHAC voi may vat ly - xem ghi chu." -ForegroundColor DarkCyan
}

# ------------------------------------------------------------------
# PHAT HIEN CHU DONG: PC TU LAP RAP (DIY/white-box), khong phai may thuong hieu OEM
# (Dell/HP/Lenovo/Asus lam nguyen bo). Nhan biet qua Manufacturer/Serial Number la gia
# tri MAC DINH cua hang mainboard roi de lai (KHONG duoc nguoi lap rap tuy chinh) -
# day la dau hieu chac chan, khong phai suy doan tu ten Model nhu truoc.
# Muc dich: bao cao RO RANG day la PC tu rap (thay vi nguoi doc phai tu suy ra), va
# de nhac an toan rieng ben duoi (§ canh bao HWID crack cho PC tu rap dung Retail).
# ------------------------------------------------------------------
$diyManufacturers = @("System manufacturer","To be filled by O.E.M","Micro-Star International",
                       "MSI","ASUSTeK COMPUTER INC.","Gigabyte Technology","ASRock",
                       "Default string","Standard","Not Applicable")
$diySerials = @("Default string","To be filled by O.E.M.","System Serial Number","Not Applicable","0")

$isSelfBuiltPC = $false
if ($cs -and $cs.Manufacturer) {
    foreach ($m in $diyManufacturers) { if ($cs.Manufacturer -match [regex]::Escape($m)) { $isSelfBuiltPC = $true; break } }
}
if (-not $isSelfBuiltPC -and $bios -and $bios.SerialNumber) {
    foreach ($s in $diySerials) { if ($bios.SerialNumber -match [regex]::Escape($s)) { $isSelfBuiltPC = $true; break } }
}
if ($isSelfBuiltPC) {
    Write-Host "Phat hien: day la PC TU LAP RAP (DIY/white-box) - Manufacturer/Serial Number la gia tri mac dinh cua hang mainboard, khong phai may thuong hieu OEM nguyen bo." -ForegroundColor DarkCyan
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
# NGUYEN NHAN PHO BIEN NHAT khien OA3x key doc ve RONG dù may la OEM CHINH HANG that:
# may dang chay o che do Legacy BIOS/CSM thay vi UEFI. Bang ACPI "MSDM" (noi luu OEM key)
# CHI doc duoc khi may boot bang UEFI - neu BIOS dat Legacy/CSM (rat hay gap tren may
# da qua tay nhieu nguoi dung, cai lai bang USB boot kieu cu, hoac laptop doanh nghiep
# cu duoc IT ha xuong Legacy de tuong thich phan mem cu), Windows KHONG THE doc duoc key
# nay dù no VAN TON TAI vat ly trong firmware. Day la NGUYEN NHAN CHINH gay ra cac case
# "check lai khong ra key" ma van la may that, KHONG phai bang chung thieu ban quyen.
# ------------------------------------------------------------------
$biosMode = "Khong xac dinh"
$secureBootEnabled = $null
try {
    $secureBootEnabled = Confirm-SecureBootUEFI -ErrorAction Stop
    $biosMode = "UEFI"
} catch {
    if ($_.Exception.Message -match "not supported|khong ho tro|Legacy") {
        $biosMode = "Legacy BIOS/CSM (KHONG phai UEFI)"
    } else {
        $biosMode = "Khong xac dinh (loi doc: $($_.Exception.Message))"
    }
}
Write-Host "Che do BIOS: $biosMode $(if($secureBootEnabled -ne $null){"| Secure Boot: $(if($secureBootEnabled){'Bat'}else{'TAT'})"})"
if ($biosMode -match "Legacy" -and $oa3Key -eq "" -and $winBuildNum -ge 9200) {
    Write-Host "!!! LUU Y: May dang chay Legacy BIOS/CSM - day la LY DO PHO BIEN NHAT khien khong doc duoc OEM key nhung trong firmware, KE CA KHI MAY LA OEM CHINH HANG THAT. Chuyen BIOS sang UEFI (neu phan cung ho tro) roi kiem tra lai truoc khi ket luan thieu ban quyen." -ForegroundColor DarkYellow
}
# Secure Boot TAT tren may UEFI (khac voi Legacy - may nay CO ho tro UEFI nhung nguoi dung/
# ai do da tat Secure Boot) la DIEU KIEN CAN cho mot so ky thuat crack cu chinh sua bootloader
# (vd Windows Loader gia lap bang SLIC). Day la BANG CHUNG BO TRO (khong tu no ket luan crack -
# nhieu nguoi tat Secure Boot vi ly do hop le nhu dual-boot Linux, driver cu...), chi nang muc
# do nghi ngo khi ket hop VOI dieu kien khac (channel OEM ma khong co OA3x key that).
if ($biosMode -eq "UEFI" -and $secureBootEnabled -eq $false -and $winChannel -match "OEM" -and $oa3Key -eq "") {
    Write-Host "!!! LUU Y BO TRO: May dang UEFI nhung Secure Boot dang TAT, kenh la OEM ma khong co OA3x key that - to hop nay khop voi dau hieu cua mot so cong cu crack cu (gia lap SLIC/bootloader). Khong ket luan chac chan, nhung nen uu tien kiem tra thu cong may nay som hon cac may khac." -ForegroundColor DarkYellow
}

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
    } elseif ($winChannel -match "OEM") {
        if ($biosMode -match "Legacy") {
            # Rat co the CHI la do doc thieu vi Legacy BIOS, KHONG phai crack gia lap SLIC
            $reinstallFlag = "CAN KIEM TRA THEM (kha nang cao la HOP LE): Kenh la OEM nhung khong doc duoc OEM key vi may dang chay Legacy BIOS/CSM - day KHONG phai bang chung crack, chi la GIOI HAN DOC vi MSDM table can UEFI. Neu co the, chuyen BIOS sang UEFI roi chay lai script de xac nhan chinh xac. Neu khong the chuyen (phan cung qua cu), xem Settings > Activation co bao 'Windows is activated with a digital license' khong - neu co, van la hop le."
        } else {
        # QUAN TRONG: kenh kich hoat DA xac dinh la OEM (khac voi nhanh else cuoi cung -
        # "khong xac dinh duoc kenh"), nhung KHONG tim thay OA3x key nhung trong firmware.
        # Day la diem BAT THUONG can luu y: may OEM Windows 8+ chinh hang (dac biet laptop/PC
        # doanh nghiep) THUONG PHAI co key nay de tu kich hoat. Mot so cong cu crack doi cu
        # (Windows Loader, RemoveWAT...) gia lap bang SLIC de he thong BAO kenh "OEM" ma
        # KHONG co key that - nen bao "OEM" KHONG dong nghia voi chac chan hop le.
        # Van la BANG CHUNG MEM (khong the ket luan chac chan chi bang phan mem), nhung can
        # nhan manh muc do nghi ngo cao hon "khong xac dinh kenh" thong thuong.
        $reinstallFlag = "CAN KIEM TRA THEM: Kenh kich hoat DA XAC DINH la OEM nhung KHONG tim thay OEM key nhung trong firmware (BIOS/UEFI dang o che do UEFI, khong phai do Legacy) - day la dieu BAT THUONG doi voi may OEM chinh hang tu Windows 8 tro len (thuong PHAI co key nay). Mot so cong cu crack doi cu co the gia lap kenh 'OEM' ma khong co key that. Can kiem tra: mo Settings > System > Activation xem co bao 'digital license' ro rang khong, va xac minh may nay mua moi hay mua lai/tan trang (neu mua lai, key goc firmware co the gan cho chu cu, khong hop le de dung theo EULA)."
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
        $reinstallFlag = "CAN KIEM TRA THEM: May chay Windows 8+, khong xac dinh duoc kenh kich hoat VA khong co OEM key trong firmware - can kiem tra thu cong (co the la may tu lap rap dung ban chua kich hoat, hoac loi doc du lieu)."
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
$officeProducts = @()   # QUAN TRONG: 1 may co the cai NHIEU san pham Office rieng biet
                        # (vd: bo Office chinh qua tai khoan Microsoft 365 share HOP LE,
                        # cong them Visio/Project cai rieng qua Volume License KMS CRACK).
                        # ospp.vbs /dstatus liet ke MOI san pham thanh 1 khoi rieng - neu
                        # chi doc khoi DAU TIEN (nhu ban cu) se gop lon ket luan, co the
                        # oan may hop le hoac bo sot san pham thuc su bi crack.
if ($osppPath) {
    Push-Location $osppPath
    $dstatusLines = cscript //nologo ospp.vbs /dstatus 2>$null
    Pop-Location
    $dstatus = $dstatusLines -join "`n"
    Write-Host $dstatus

    if ($dstatus -match "LICENSE STATUS:\s*---LICENSED---") { $officeStatus = "LICENSED" }
    elseif ($dstatus -match "LICENSE STATUS") { $officeStatus = "KHONG LICENSED / LOI" }

    # Tach dstatus thanh tung khoi rieng cho tung san pham (moi khoi cach nhau boi dong
    # gach ngang dai trong output cua ospp.vbs), chi xu ly khoi nao co "LICENSE NAME"
    $blocks = $dstatus -split "-{10,}"
    foreach ($block in $blocks) {
        if ($block -notmatch "LICENSE NAME:") { continue }
        $prodName = ""
        if ($block -match "LICENSE NAME:\s*(.+)") { $prodName = $matches[1].Trim() }
        $prodStatus = "KHONG XAC DINH"
        if ($block -match "LICENSE STATUS:\s*---LICENSED---") { $prodStatus = "LICENSED" }
        elseif ($block -match "LICENSE STATUS") { $prodStatus = "KHONG LICENSED" }
        $prodChannel = ""
        if ($block -match "SUBSCRIPTION") { $prodChannel = "SUBSCRIPTION" }
        elseif ($block -match "OEM") { $prodChannel = "OEM" }
        elseif ($block -match "RETAIL") { $prodChannel = "RETAIL" }
        elseif ($block -match "VOLUME_MAK|MAK channel") { $prodChannel = "VOLUME_MAK" }
        elseif ($block -match "VOLUME_KMSCLIENT|KMS") { $prodChannel = "VOLUME_KMSCLIENT (KMS)" }

        $prodKmsCandidates = Get-KmsServerCandidates -Text $block
        $prodKmsServer = ""
        $prodKmsIsPublic = $false
        foreach ($cand in $prodKmsCandidates) {
            if (Test-PublicKmsServer -ServerRaw $cand) { $prodKmsServer = $cand; $prodKmsIsPublic = $true; break }
        }
        if (-not $prodKmsIsPublic -and $prodKmsCandidates.Count -gt 0) { $prodKmsServer = $prodKmsCandidates[0] }

        $officeProducts += [PSCustomObject]@{
            Name = $prodName; Status = $prodStatus; Channel = $prodChannel
            KmsServer = $prodKmsServer; KmsIsPublic = $prodKmsIsPublic
        }
    }

    # Neu khong tach duoc khoi nao (dinh dang dstatus khac thuong tren may/OS cu), fallback
    # ve cach doc don gian nhu truoc de khong mat du lieu
    if ($officeProducts.Count -eq 0) {
        $fbName = ""; if ($dstatus -match "LICENSE NAME:\s*(.+)") { $fbName = $matches[1].Trim() }
        $fbChannel = ""
        if ($dstatus -match "SUBSCRIPTION") { $fbChannel = "SUBSCRIPTION" }
        elseif ($dstatus -match "OEM") { $fbChannel = "OEM" }
        elseif ($dstatus -match "RETAIL") { $fbChannel = "RETAIL" }
        elseif ($dstatus -match "VOLUME_MAK|MAK channel") { $fbChannel = "VOLUME_MAK" }
        elseif ($dstatus -match "VOLUME_KMSCLIENT|KMS") { $fbChannel = "VOLUME_KMSCLIENT (KMS)" }
        $fbKmsCandidates = Get-KmsServerCandidates -Text $dstatus
        $fbKmsServer = ""; $fbKmsIsPublic = $false
        foreach ($cand in $fbKmsCandidates) {
            if (Test-PublicKmsServer -ServerRaw $cand) { $fbKmsServer = $cand; $fbKmsIsPublic = $true; break }
        }
        $officeProducts += [PSCustomObject]@{ Name=$fbName; Status=$officeStatus; Channel=$fbChannel; KmsServer=$fbKmsServer; KmsIsPublic=$fbKmsIsPublic }
    }

    # Ket luan TONG THE (dung cho logic verdict hien co) = truong hop XAU NHAT trong cac
    # san pham tim duoc - neu BAT KY san pham nao (vd chi rieng Visio) dung KMS cong khai
    # thi van tinh la co bang chung crack, nhung Ghi chu se neu ro DUNG SAN PHAM nao.
    $officeChannel = ($officeProducts | Select-Object -First 1).Channel
    foreach ($p in $officeProducts) { if ($p.KmsIsPublic) { $officeChannel = $p.Channel; $officeKmsServer = $p.KmsServer; $officeKmsIsPublic = $true; break } }
    if (-not $officeKmsIsPublic) {
        $firstWithKms = $officeProducts | Where-Object { $_.KmsServer -ne "" } | Select-Object -First 1
        if ($firstWithKms) { $officeKmsServer = $firstWithKms.KmsServer }
    }
    if (($officeProducts | Where-Object { $_.Status -eq "LICENSED" }).Count -eq $officeProducts.Count) { $officeStatus = "LICENSED" }
} else {
    Write-Host "Khong tim thay Office 2007/2010/2013/2016/365 cai tren may nay."
}

# Bao cao chi tiet TUNG san pham Office rieng biet - dung cho Ghi chu, tranh gop lon
$officeProductsDetail = ($officeProducts | ForEach-Object {
    $tag = if ($_.KmsIsPublic) { "VI PHAM - KMS cong khai $($_.KmsServer)" } elseif ($_.Status -eq "LICENSED") { "OK ($($_.Channel))" } else { $_.Status }
    "$($_.Name): $tag"
}) -join " || "

# Ten phien ban Office - GOM DU TAT CA san pham tim duoc (khong chi 1), cach nhau bang " | "
$officeVersionName = ($officeProducts | ForEach-Object { $_.Name }) -join " | "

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
# - vi day la ha tang crack qua Internet, KHONG the la KMS noi bo hop phap cua bat ky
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

# ------------------------------------------------------------------
# LIEN HE CHEO BANG CHUNG GIUA WINDOWS VA OFFICE TREN CUNG 1 MAY:
# Cac bo cong cu crack pho bien (Microsoft Activation Scripts - MAS, KMS_VL_ALL...)
# THUONG xu ly dong thoi CA Windows LAN Office trong 1 lan chay. Voi Office, phuong
# thuc KMS de bi phat hien (Channel + ten server lau). Nhung voi Windows, cac bo nay
# hay dung phuong thuc HWID/Digital License - "dang ky" phan cung voi server Microsoft
# qua mot loi khai thac, khien Windows sau do bao "Retail", "permanently activated"
# Y HET nhu mua that 100% - slmgr KHONG THE phan biet duoc 2 truong hop nay.
# => Neu 1 trong 2 san pham TREN CUNG MAY da xac nhan VI PHAM, va san pham con lai chi
# duoc cham "CHINH HANG" nho kenh RETAIL (khong phai OEM co key nhung khop chac chan),
# thi HA xuong "CAN KIEM TRA THEM" thay vi tin tuong mu quang - vi day la dau hieu manh
# cho thay may nay CO THE da qua 1 bo cong cu crack toan dien, khong phai chi 1 san pham.
# KHONG ap dung ha bac neu "Chinh hang" den tu kenh OEM co OEM key nhung khop (bang chung
# doc lap manh hon nhieu, khong bi anh huong boi loi khai thac HWID cua Windows).
# ------------------------------------------------------------------
if ($winVerdict -match "CHINH HANG" -and $winChannel -eq "RETAIL" -and $officeVerdict -match "VI PHAM") {
    $winVerdict = "CAN KIEM TRA THEM (Windows bao Retail/Genuine nhung Office TREN CUNG MAY da xac nhan crack - cac bo cong cu crack pho bien thuong xu ly ca 2 cung luc, Windows bang phuong thuc HWID/Digital License gia mao ma slmgr KHONG THE phan biet duoc voi mua that. Can xac minh: co hoa don mua Windows key rieng khong, hoac kiem tra Microsoft Account da lien ket de xem lich su mua hang that.)"
}
if ($officeVerdict -match "CHINH HANG" -and $winVerdict -match "VI PHAM") {
    $officeVerdict = "CAN KIEM TRA THEM (Office bao Genuine nhung Windows TREN CUNG MAY da xac nhan crack - can xac minh Office co thuc su duoc mua rieng hay khong, vi cac bo cong cu crack thuong xu ly dong thoi ca 2 san pham trong 1 lan chay.)"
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
if ($officeProducts.Count -gt 1) { $ghiChuList += "May co NHIEU san pham Office rieng biet, chi tiet tung san pham: $officeProductsDetail" }
if ($isSelfBuiltPC -and $winChannel -eq "RETAIL" -and $winVerdict -match "CHINH HANG") { $ghiChuList += "LUU Y AN TOAN: Day la PC TU LAP RAP (Manufacturer/Serial la gia tri mac dinh mainboard), Windows kich hoat qua kenh Retail. Voi PC tu rap, KHONG CO OEM key nhung firmware de doi chieu (khac may thuong hieu OEM) - neu bi crack bang phuong phap HWID/Digital License (xem case lien he cheo Windows/Office), slmgr se KHONG THE phat hien duoc, bao 'Retail + Genuine' giong het mua that. Khuyen nghi: doi chieu hoa don mua Windows key rieng cho may nay (neu con luu) truoc khi xac nhan 100% hop le, dac biet neu may duoc lap boi ben thu ba/mua linh kien roi rac." }
if ($isVirtualMachine) { $ghiChuList += "LUU Y: Day la MAY AO (hypervisor: $vmHypervisor). Neu la Windows Server VM chay tren host cua chinh cong ty co san Windows Server DATACENTER, VM nay CO THE khong can license Windows Server rieng (Datacenter cho phep so luong VM khong gioi han tren 1 host) - KHONG tu dong tinh 'Can mua ban quyen' cho truong hop nay ma chua xac minh license cua HOST vat ly. Nguoc lai, neu host chi co ban Standard (gioi han 2 VM) hoac VM nay chay tren dich vu cloud thue ngoai, van can tinh license binh thuong nhu may vat ly." }
if ($biosMode -eq "UEFI" -and $secureBootEnabled -eq $false -and $winChannel -match "OEM" -and $oa3Key -eq "") { $ghiChuList += "Bang chung bo tro: Secure Boot dang TAT tren may UEFI, ket hop kenh OEM khong co OA3x key that - khop dau hieu cua ky thuat crack cu (gia lap SLIC/bootloader), can uu tien kiem tra thu cong." }
if ($deviceType -eq "Server") { $ghiChuList += "LUU Y: Day la Windows Server - ket luan chi xac nhan OS da kich hoat, CHUA kiem tra CAL (Client Access License) va so luong VM neu la host ao hoa - can doi chieu thu cong" }
if ($winCaption -match "IoT") { $ghiChuList += "LUU Y: Edition la '$winCaption' - day la ban Windows danh cho THIET BI CHUYEN DUNG/NHUNG (may dieu khien CNC, thiet bi tu dong hoa/do luong cong nghiep, kiosk, ATM...), thuong cap phep theo thoa thuan OEM Embedded rieng voi nha san xuat thiet bi, KHONG phai giay phep da nang. Du dang 'activated with a digital license' hop le ve ky thuat, viec dung may nay cho cong viec van phong thong thuong CO THE vuot pham vi cho phep trong dieu khoan license goc - can xac minh nguon goc may (co phai may dieu khien CNC/thiet bi chuyen dung cu duoc tai su dung khong) truoc khi ket luan." }
if ($ghiChuList.Count -eq 0) { $ghiChuList += "Khong phat hien dau hieu bat thuong" }
$ghiChu = $ghiChuList -join " | "

# ------------------------------------------------------------------
# COT RIENG: CAN KIEM TRA LAI? - tach bach voi Ghi chu chung, de loc nhanh
# trong Excel/he thong import nhung dong con nghi van/chua chac chan,
# KHONG lien quan gi den "Co" hay "Khong" cua Trang thai ban quyen.
# ------------------------------------------------------------------
$canKiemTraLai = if ($winVerdict -match "CAN KIEM TRA THU CONG|CAN KIEM TRA THEM" -or $officeVerdict -match "CAN KIEM TRA THU CONG|CAN KIEM TRA THEM" -or $winCaption -match "IoT" -or ($isSelfBuiltPC -and $winChannel -eq "RETAIL")) {"Co"} else {"Khong"}

$nguoiSuDung = $cs.UserName
$winKeyDisplay = if ($winPartialKey) {"*****-*****-*****-*****-$winPartialKey"} elseif ($oa3Key) {$oa3Key} else {""}
$officeKeyDisplay = if ($officePartialKey) {"*****-*****-*****-*****-$officePartialKey"} else {""}

# --- Tao dong du lieu theo dung thu tu 18 cot bang Add-Member (giu thu tu tuyet doi) ---
$importRow = New-Object PSObject
$importRow | Add-Member NoteProperty "STT" ""
$importRow | Add-Member NoteProperty "Tên máy (Hostname)" $hostname
$importRow | Add-Member NoteProperty "Loại thiết bị" $(
    if ($isVirtualMachine) { "$deviceType (May ao - $vmHypervisor)" }
    elseif ($isSelfBuiltPC) { "$deviceType (Tự lắp ráp)" }
    else { $deviceType }
)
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
$techRow | Add-Member NoteProperty "PC tu lap rap?" $(if($isSelfBuiltPC){"Co"}else{"Khong"})
$techRow | Add-Member NoteProperty "Serial Number" $bios.SerialNumber
$techRow | Add-Member NoteProperty "CPU" $cpu[0].Name
$techRow | Add-Member NoteProperty "RAM GB" $totalRamGB
$techRow | Add-Member NoteProperty "O dia" ($diskInfo -join "; ")
$techRow | Add-Member NoteProperty "GPU" ($gpuInfo -join "; ")
$techRow | Add-Member NoteProperty "Windows Build" $winBuild
$techRow | Add-Member NoteProperty "Windows Channel" $winChannel
$techRow | Add-Member NoteProperty "Windows KMS machine name" $(if($winKmsServer){"$winKmsServer $(if($winKmsIsPublic){'(CONG KHAI/PUBLIC - nghi crack)'}else{''})"}else{""})
$techRow | Add-Member NoteProperty "Office Channel" $officeChannel
$techRow | Add-Member NoteProperty "Office - chi tiet tung san pham" $officeProductsDetail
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
