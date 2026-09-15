export interface LicenseRecord {
  stt: number | null;
  hostname: string;
  deviceType: string;
  user: string;
  department: string;
  windows: string;
  winVersion: string;
  winStatus: string;
  winKey: string;
  officeInstalled: string;
  officeVersion: string;
  officeStatus: string;
  officeKey: string;
  checkDate: string;
  checker: string;
  needsPurchase: string;
  estimatedCost: number;
  notes: string;
  ram?: string;
  cpu?: string;
  gpu?: string;
  disk?: string;
  serialNumber?: string;
  model?: string;
  windowsChannel?: string;
  officeChannel?: string;
  crackTools?: string;
  suspiciousTasks?: string;
  oemKeyInFirmware?: string;
  reinstallVerification?: string;
  assetId?: string;
  employeeId?: string;
}

export const initialLicenseData: LicenseRecord[] = [
  {
    "stt": 1,
    "hostname": "KTT-PHUONGDUNG",
    "deviceType": "PC",
    "user": "Diệp Phương Dung",
    "department": "Finance Department",
    "windows": "Microsoft Windows 10 Pro",
    "winVersion": "22H2",
    "winStatus": "Cần kiểm tra thêm (Windows báo Retail nhưng Office trên cùng máy đã xác nhận crack - nghi vấn crack chéo/KMS lậu)",
    "winKey": "RETAIL (*****-*****-*****-*****-3V66T)",
    "officeInstalled": "Co",
    "officeVersion": "Office 19, Office19ProPlus2019VL_KMS_Client",
    "officeStatus": "Vi phạm (Crack)",
    "officeKey": "KMS (*****-*****-*****-*****-H82GY)",
    "checkDate": "2026-08-22",
    "checker": "Admin",
    "needsPurchase": "Co",
    "estimatedCost": 0,
    "notes": "Office đang kích hoạt qua KMS server CONG KHAI 'kms.03k.org:1688' - đây là dịch vụ crack qua Internet. Windows báo Retail/Genuine nhưng Office cùng máy đã xác nhận crack, nghi vấn dùng tool crack chung (MAS) kích hoạt HWID ảo, cần kiểm tra hóa đơn mua key lẻ Windows.",
    "model": "Gigabyte Technology Co., Ltd. H410M H",
    "serialNumber": "Default string",
    "cpu": "Intel(R) Core(TM) i3-10100 CPU @ 3.60GHz",
    "ram": "16 GB",
    "disk": "WD Green 240GB (223GB)",
    "gpu": "Intel(R) UHD Graphics 630",
    "windowsChannel": "RETAIL",
    "officeChannel": "VOLUME_KMSCLIENT",
    "oemKeyInFirmware": "Khong/Khong ap dung",
    "reinstallVerification": "BINH THUONG - May kich hoat bang Retail key (mua rieng/tu lap rap), khong co OEM key gan firmware la dieu hien nhien, KHONG phai dau hieu bat thuong.",
    "crackTools": "",
    "suspiciousTasks": "KMSAuto"
  },
  {
    "stt": 2,
    "hostname": "KTT-HOAITHU",
    "deviceType": "PC",
    "user": "Lê Thị Hoài Thu",
    "department": "Finance Department",
    "windows": "Microsoft Windows 10 Pro",
    "winVersion": "22H2",
    "winStatus": "Cần kiểm tra thêm (Windows báo Retail nhưng Office trên cùng máy đã xác nhận crack - nghi vấn crack chéo/KMS lậu)",
    "winKey": "RETAIL (*****-*****-*****-*****-3V66T)",
    "officeInstalled": "Co",
    "officeVersion": "Office 19, Office19VisioPro2019VL_KMS_Client_AE edition",
    "officeStatus": "Vi phạm (Crack)",
    "officeKey": "KMS (*****-*****-*****-*****-7VCBB)",
    "checkDate": "2026-08-22",
    "checker": "Admin",
    "needsPurchase": "Co",
    "estimatedCost": 0,
    "notes": "Office đang kích hoạt qua KMS server CONG KHAI 'kms.digiboy.ir:1688' - đây là dịch vụ crack qua Internet. Windows báo Retail/Genuine nhưng Office cùng máy đã xác nhận crack, nghi vấn dùng tool crack chung (MAS) kích hoạt HWID ảo, cần kiểm tra hóa đơn mua key lẻ Windows.",
    "model": "Micro-Star International Co., Ltd. MS-7C85",
    "serialNumber": "Default string",
    "cpu": "Intel(R) Core(TM) i5-10400 CPU @ 2.90GHz",
    "ram": "16 GB",
    "disk": "GIGABYTE GP-GSTFS31240GNTD (224GB)",
    "gpu": "Intel(R) UHD Graphics 630",
    "windowsChannel": "RETAIL",
    "officeChannel": "SUBSCRIPTION",
    "oemKeyInFirmware": "Khong/Khong ap dung",
    "reinstallVerification": "BINH THUONG - May kich hoat bang Retail key (mua rieng/tu lap rap), khong co OEM key gan firmware la dieu hien nhien, KHONG phai dau hieu bat thuong.",
    "crackTools": "",
    "suspiciousTasks": ""
  },
  {
    "stt": 3,
    "hostname": "KTT-HOANGVU",
    "deviceType": "PC",
    "user": "Phan Hoàng Vũ",
    "department": "Finance Department",
    "windows": "Microsoft Windows 10 Pro",
    "winVersion": "22H2",
    "winStatus": "Cần kiểm tra thêm (Windows báo Retail nhưng Office trên cùng máy đã xác nhận crack - nghi vấn crack chéo/KMS lậu)",
    "winKey": "RETAIL (*****-*****-*****-*****-3V66T)",
    "officeInstalled": "Co",
    "officeVersion": "Office 16, Office16ProPlusVL_KMS_Client",
    "officeStatus": "Vi phạm (Crack)",
    "officeKey": "KMS (*****-*****-*****-*****-WFG99)",
    "checkDate": "2026-08-22",
    "checker": "Admin",
    "needsPurchase": "Co",
    "estimatedCost": 0,
    "notes": "Office đang kích hoạt qua KMS server CONG KHAI 'kms.luns.host:1688' - đây là dịch vụ crack qua Internet. Windows báo Retail/Genuine nhưng Office cùng máy đã xác nhận crack, nghi vấn dùng tool crack chung (MAS) kích hoạt HWID ảo, cần kiểm tra hóa đơn mua key lẻ Windows.",
    "model": "ASUSTeK COMPUTER INC. PRIME H510M-K",
    "serialNumber": "Default string",
    "cpu": "Intel(R) Core(TM) i3-10105 CPU @ 3.70GHz",
    "ram": "16 GB",
    "disk": "Kingston A400 240GB (223GB)",
    "gpu": "Intel(R) UHD Graphics 630",
    "windowsChannel": "RETAIL",
    "officeChannel": "VOLUME_KMSCLIENT",
    "oemKeyInFirmware": "Khong/Khong ap dung",
    "reinstallVerification": "BINH THUONG - May kich hoat bang Retail key (mua rieng/tu lap rap), khong co OEM key gan firmware la dieu hien nhien, KHONG phai dau hieu bat thuong.",
    "crackTools": "",
    "suspiciousTasks": ""
  }
];
