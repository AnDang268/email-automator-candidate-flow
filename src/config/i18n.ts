import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Translation dictionaries
const resources = {
  en: {
    translation: {
      common: {
        backToDashboard: "Back to Dashboard",
        settings: "Settings",
        appearance: "Appearance",
        appearanceDesc: "Customize the display appearance of the application",
        darkMode: "Dark Mode",
        darkModeDesc: "Switch to dark theme to protect your eyes",
        notifications: "Notifications",
        notificationsDesc: "Manage how you receive notifications from the system",
        emailNotif: "Email Notifications",
        emailNotifDesc: "Receive email when there is new work or important updates",
        pushNotif: "Push Notifications",
        pushNotifDesc: "Receive notifications directly on your browser",
        security: "Security",
        securityDesc: "Protect your account and personal data",
        changePassword: "Change Password",
        changePasswordDesc: "Update password periodically to secure your account",
        twoFactor: "Two-Factor Authentication (2FA)",
        twoFactorDesc: "Enhance login security",
        comingSoon: "Coming Soon",
        systemVersion: "System Version v2.1.0",
        user: "User",
        account: "Account",
        profile: "My Profile",
        logout: "Sign Out",
        logoutSuccess: "Signed out successfully",
        logoutSuccessDesc: "You have been logged out of the system",
        logoutError: "Logout Error",
        logoutErrorDesc: "Could not sign out. Please try again.",
        loadingMenu: "Loading menu...",
        loading: "Loading...",
        language: "Language",
        languageDesc: "Choose system language (English / Vietnamese)"
      },
      sidebar: {
        groups: {
          "Ứng viên": "Candidates",
          "Voting": "Voting",
          "Tài sản": "Assets",
          "Tài liệu": "Documents",
          "Quản trị": "Administration",
          "Tiện ích": "Utilities"
        },
        menu: {
          "Dashboard": "Dashboard",
          "Ứng viên": "Candidates",
          "Danh sách ứng viên": "Candidate List",
          "Nguồn ứng viên": "Candidate Sources",
          "Danh mục": "Master Data",
          "Đổi mật khẩu": "Change Password",
          "Phiếu Kiểm Kê (Mobile)": "Inventory Sheet (Mobile)",
          "In Tem QR (Hàng loạt)": "Print QR Labels (Bulk)",
          "Báo cáo Kiểm Kho": "Warehouse Audit Report",
          "Báo cáo Tổng hợp IT": "IT Summary Report",
          "Credential Vault": "Credential Vault",
          "Yêu cầu Mua sắm": "Purchase Requests",
          "Ngân sách IT": "IT Budget",
          "Đơn đặt hàng bán": "Sales Orders",
          "Danh mục MISA": "MISA Catalog",
          "Báo cáo Quý (BOD)": "Quarterly Report (BOD)",
          "Hồ sơ cá nhân": "My Profile",
          "Cài đặt": "Settings",
          "Trang chủ": "Home"
        }
      },
      reports: {
        bodTitle: "Quarterly Report (BOD)",
        bodDesc: "Quarterly results reporting and goal management system for the Board of Directors and Department Heads.",
        overview: "Overview",
        manage: "Manage",
        history: "History",
        restrictedAccess: "Restricted Access",
        restrictedBODDesc: "You do not have permission to view the BOD consolidated dashboard.",
        restrictedManagerDesc: "This tab is only for Department Heads and Administrators.",
        reportHistory: "Report History",
        viewPastReports: "Review past quarterly reports",
        noHistoryData: "No historical data available",
        
        itTitle: "IT Summary Report",
        itDesc: "Overview of IT assets, equipment, software, and budgets",
        preparingReport: "Preparing report...",
        filterByYear: "Filter data by year",
        filterByYearDesc: "* Statistics and transaction list will change according to the selected year",
        hardwareDevices: "Hardware Devices",
        allocated: "Allocated",
        estimatedValue: "Estimated Value",
        softwareAccounts: "Accounts & Software",
        active: "Active",
        usageRate: "Usage Rate",
        purchaseRequests: "Purchase Requests",
        pendingApproval: "Pending Approval",
        estimatedBudget: "Estimated Budget",
        maintenanceCosts: "Maintenance Costs",
        year: "Year",
        viewDetailsBelow: "See details below",
        incurred: "Incurred",
        deviceStructure: "Device Structure (By Category)",
        allocationRate: "Asset Allocation Rate",
        quantity: "Quantity",
        value: "Value (VND)",
        status: "Status",
        yearSelected: "Selected Year",
        groupBy: "Group by",
        totalValueByYear: "Total Value (By Year)",
        assetCodeCount: "Fixed Asset Code Count",
        totalQty: "Total Qty",
        allocatedQty: "Allocated",
        percentUsage: "% Usage"
      }
    }
  },
  vi: {
    translation: {
      common: {
        backToDashboard: "Quay lại Dashboard",
        settings: "Cài đặt",
        appearance: "Giao diện",
        appearanceDesc: "Tùy chỉnh giao diện hiển thị của ứng dụng",
        darkMode: "Chế độ tối (Dark Mode)",
        darkModeDesc: "Chuyển sang giao diện nền tối giúp bảo vệ mắt",
        notifications: "Thông báo",
        notificationsDesc: "Quản lý cách nhận thông báo từ hệ thống",
        emailNotif: "Thông báo qua Email",
        emailNotifDesc: "Nhận email khi có công việc mới hoặc cập nhật quan trọng",
        pushNotif: "Thông báo đẩy (Push)",
        pushNotifDesc: "Nhận thông báo ngay trên trình duyệt",
        security: "Bảo mật",
        securityDesc: "Bảo vệ tài khoản và dữ liệu cá nhân",
        changePassword: "Đổi mật khẩu",
        changePasswordDesc: "Cập nhật mật khẩu định kỳ để bảo mật tài khoản",
        twoFactor: "Xác thực 2 lớp (2FA)",
        twoFactorDesc: "Tăng cường bảo mật đăng nhập",
        comingSoon: "Sắp ra mắt",
        systemVersion: "Phiên bản hệ thống v2.1.0",
        user: "Người dùng",
        account: "Tài khoản",
        profile: "Hồ sơ cá nhân",
        logout: "Đăng xuất",
        logoutSuccess: "Đăng xuất thành công",
        logoutSuccessDesc: "Bạn đã đăng xuất khỏi hệ thống",
        logoutError: "Lỗi đăng xuất",
        logoutErrorDesc: "Không thể đăng xuất. Vui lòng thử lại.",
        loadingMenu: "Đang tải menu...",
        loading: "Đang tải...",
        language: "Ngôn ngữ",
        languageDesc: "Chọn ngôn ngữ hiển thị hệ thống (Tiếng Việt / Tiếng Anh)"
      },
      sidebar: {
        groups: {
          "Ứng viên": "Ứng viên",
          "Voting": "Voting",
          "Tài sản": "Tài sản",
          "Tài liệu": "Tài liệu",
          "Quản trị": "Quản trị",
          "Tiện ích": "Tiện ích"
        },
        menu: {
          "Dashboard": "Dashboard",
          "Ứng viên": "Ứng viên",
          "Danh sách ứng viên": "Danh sách ứng viên",
          "Nguồn ứng viên": "Nguồn ứng viên",
          "Danh mục": "Danh mục",
          "Đổi mật khẩu": "Đổi mật khẩu",
          "Phiếu Kiểm Kê (Mobile)": "Phiếu Kiểm Kê (Mobile)",
          "In Tem QR (Hàng loạt)": "In Tem QR (Hàng loạt)",
          "Báo cáo Kiểm Kho": "Báo cáo Kiểm Kho",
          "Báo cáo Tổng hợp IT": "Báo cáo Tổng hợp IT",
          "Credential Vault": "Credential Vault",
          "Yêu cầu Mua sắm": "Yêu cầu Mua sắm",
          "Ngân sách IT": "Ngân sách IT",
          "Đơn đặt hàng bán": "Đơn đặt hàng bán",
          "Danh mục MISA": "Danh mục MISA",
          "Báo cáo Quý (BOD)": "Báo cáo Quý (BOD)",
          "Hồ sơ cá nhân": "Hồ sơ cá nhân",
          "Cài đặt": "Cài đặt",
          "Trang chủ": "Trang chủ"
        }
      },
      reports: {
        bodTitle: "Báo cáo Quý (BOD)",
        bodDesc: "Hệ thống báo cáo kết quả và quản lý mục tiêu hàng quý dành cho Ban Giám đốc và Trưởng bộ phận.",
        overview: "Tổng quan",
        manage: "Quản lý",
        history: "Lịch sử",
        restrictedAccess: "Quyền truy cập hạn chế",
        restrictedBODDesc: "Bạn không có quyền xem bảng điều khiển tổng hợp của BOD.",
        restrictedManagerDesc: "Tab này chỉ dành cho Trưởng bộ phận và Quản trị viên.",
        reportHistory: "Lịch sử báo cáo",
        viewPastReports: "Xem lại các báo cáo quý trong quá khứ",
        noHistoryData: "Chưa có dữ liệu lịch sử",
        
        itTitle: "Báo cáo Tổng hợp IT",
        itDesc: "Tổng quan tài sản, thiết bị, phần mềm và ngân sách IT",
        preparingReport: "Đang chuẩn bị báo cáo...",
        filterByYear: "Lọc dữ liệu theo năm",
        filterByYearDesc: "* Thống kê và danh sách giao dịch sẽ thay đổi theo năm đã chọn",
        hardwareDevices: "Thiết bị Hardware",
        allocated: "Đã cấp phát",
        estimatedValue: "Ước tính giá trị",
        softwareAccounts: "Tài khoản & Phần mềm",
        active: "Đang hoạt động",
        usageRate: "Tỉ lệ sử dụng",
        purchaseRequests: "Yêu cầu Mua sắm",
        pendingApproval: "Đang chờ duyệt",
        estimatedBudget: "Ngân sách dự kiến",
        maintenanceCosts: "Chi phí Bảo trì",
        year: "Năm",
        viewDetailsBelow: "Xem chi tiết bên dưới",
        incurred: "Phát sinh",
        deviceStructure: "Cơ cấu Thiết bị (Theo Danh mục)",
        allocationRate: "Tỉ lệ cấp phát nhóm tài sản",
        quantity: "Số lượng",
        value: "Giá trị (VND)",
        status: "Trạng thái",
        yearSelected: "Năm lựa chọn",
        groupBy: "Nhóm theo",
        totalValueByYear: "Tổng giá trị (Theo năm)",
        assetCodeCount: "Số Mã TSCĐ",
        totalQty: "TỔNG SL",
        allocatedQty: "ĐÃ CẤP",
        percentUsage: "% SỬ DỤNG"
      }
    }
  }
};

const savedLanguage = localStorage.getItem('app-language') || 'vi';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLanguage,
    fallbackLng: 'vi',
    interpolation: {
      escapeValue: false // react already safes from xss
    }
  });

export default i18n;
