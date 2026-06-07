# API & Integration Reference

**Tài liệu Tham chiếu API, Express Services, Edge Functions và SQL RPCs**

---

## 📑 Table of Contents

1. [Local Express Email Server (Port 3001)](#1-local-express-email-server-port-3001)
2. [Local Express AI Proxy Server (Port 3002)](#2-local-express-ai-proxy-server-port-3002)
3. [Supabase Edge Functions](#3-supabase-edge-functions)
4. [Supabase SQL RPC Functions (Hàm SQL lưu trữ)](#4-supabase-sql-rpc-functions-hàm-sql-lưu-trữ)

---

## 1. Local Express Email Server (Port 3001)

Dịch vụ chạy ngầm được viết bằng Express.js sử dụng `nodemailer` để kết nối trực tiếp với cổng SMTP của Gmail.

*   **Host mặc định**: `http://localhost:3001`
*   **File nguồn**: `server/email-server.js`

### API 1.1: Gửi email trực tiếp (Direct SMTP)
*   **Endpoint**: `/api/send`
*   **Method**: `POST`
*   **Content-Type**: `application/json`
*   **Request Body**:
    ```json
    {
      "to": "candidate@email.com",
      "subject": "Thư mời phỏng vấn - KTT Corporation",
      "body": "<p>Chào Anh/Chị...</p>",
      "isHtml": true
    }
    ```
*   **Response (200 OK)**:
    ```json
    {
      "success": true,
      "message": "Email sent successfully",
      "info": {
        "messageId": "<xxxx-xxxx-xxxx@gmail.com>"
      }
    }
    ```
*   **Response (500 Error)**:
    ```json
    {
      "success": false,
      "message": "Failed to send email",
      "error": "Mật khẩu ứng dụng không hợp lệ..."
    }
    ```

### API 1.2: Kiểm tra trạng thái máy chủ
*   **Endpoint**: `/api/health`
*   **Method**: `GET`
*   **Response (200 OK)**:
      ```json
      {
        "status": "UP",
        "service": "KTT Email Server"
      }
      ```

---

## 2. Local Express AI Proxy Server (Port 3002)

Express server làm cổng trung gian bảo mật và định tuyến yêu cầu xử lý trí tuệ nhân tạo (Gemini API, OpenAI API, Anthropic API) từ Client.

*   **Host mặc định**: `http://localhost:3002`
*   **File nguồn**: `api/ai-proxy.js`

### API 2.1: Phân tích và trích xuất thông tin CV (Gemini CV Parser)
*   **Endpoint**: `/api/parse-cv`
*   **Method**: `POST`
*   **Content-Type**: `application/json`
*   **Request Body**:
    ```json
    {
      "cvTextContent": "Họ tên: Nguyễn Văn A. Kinh nghiệm: 3 năm vị trí React Developer..."
    }
    ```
*   **Response (200 OK)**:
    Trả về cấu trúc JSON chuẩn chứa 27 trường dữ liệu của ứng viên:
    ```json
    {
      "full_name": "Nguyễn Văn A",
      "phone": "0912345678",
      "email": "nguyenvana@email.com",
      "skills": "ReactJS, TypeScript, TailwindCSS",
      "experience_years": 3,
      "education": [
        {
          "school": "Đại học Bách Khoa",
          "major": "Công nghệ thông tin"
        }
      ]
    }
    ```

### API 2.2: Hỗ trợ soạn email cá nhân hóa (AI Email Generator)
*   **Endpoint**: `/api/generate`
*   **Method**: `POST`
*   **Content-Type**: `application/json`
*   **Request Body**:
    ```json
    {
      "prompt": "Hãy viết email mời phỏng vấn dựa trên CV ứng viên X cho vị trí React Developer...",
      "temperature": 0.7
    }
    ```
*   **Response (200 OK)**:
    ```json
    {
      "text": "<p>Chào Anh A, Cảm ơn anh đã nộp hồ sơ vào vị trí...</p>"
    }
    ```

---

## 3. Supabase Edge Functions

Các Edge Function chạy ngầm trên nền tảng Supabase được triển khai bằng Deno để xử lý webhook bất đồng bộ.

### Edge Fn 3.1: Gửi email tự động (process-email-automation)
*   **Trigger**: Kích hoạt khi có bản ghi mới được thêm vào bảng `webhook_queue`.
*   **Logic**:
    1.  Đọc thông tin trạng thái ứng tuyển thay đổi.
    2.  Gọi API SMTP nội bộ của KTT hoặc kích hoạt webhook của n8n để thực hiện gửi email cho ứng viên.
    3.  Cập nhật trạng thái gửi thành công hay thất bại vào bảng `email_logs`.

### Edge Fn 3.2: Tiền xử lý tài liệu tải lên (parse-cv)
*   **Trigger**: Kích hoạt khi có tệp tin CV mới tải lên bucket `cv-uploads`.
*   **Logic**: Đọc tệp tin dạng nhị phân, chuyển tiếp nội dung thô (raw text) sau khi chạy PDF parsing hoặc OCR sang dịch vụ AI.

---

## 4. Supabase SQL RPC Functions (Hàm SQL lưu trữ)

Các hàm lưu trữ được gọi thông qua Supabase RPC từ Client để thực hiện các nghiệp vụ bảo mật hoặc nghiệp vụ liên quan nhiều bảng:

### RPC 4.1: Truy vấn cây phân quyền của nhân viên
*   **Tên hàm SQL**: `get_permission_structure`
*   **Tham số**: `p_user_id UUID`
*   **Cách gọi (Javascript)**:
    ```typescript
    const { data, error } = await supabase
      .rpc('get_permission_structure', { p_user_id: userId });
    ```
*   **Dữ liệu trả về**: Mảng JSON chứa cấu trúc các vai trò (`roles`) và quyền (`permissions`) được phép thực hiện trên từng trang.

### RPC 4.2: Phát sóng bài viết Wiki mới
*   **Tên hàm SQL**: `broadcast_wiki_post`
*   **Tham số**: `p_wiki_post_id UUID`
*   **Logic**: Tự động chèn bản ghi thông báo chưa đọc vào bảng `wiki_notification_reads` cho toàn bộ các tài khoản nhân viên đang hoạt động trong hệ thống.

### RPC 4.3: Truy vấn toàn bộ danh sách quyền hệ thống
*   **Tên hàm SQL**: `get_all_permissions_list`
*   **Tham số**: Không có.
*   **Logic**: Trả về danh sách tất cả các mã quyền có sẵn trong bảng `permissions` phân nhóm theo mô-đun cấp cha phục vụ cho giao diện quản trị ma trận quyền (Permission Matrix).

---

**Last Updated**: 2026-06-07  
**API Documentation version**: 3.0