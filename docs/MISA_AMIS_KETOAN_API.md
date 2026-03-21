Tai liệu hướng dẫn tich hợp

MISA AMIS kế toan

1\. Giới thiệu        3

1.1. Thong tin cần trước khi kết nối        3

1.2. Thong tin chi tiết để kết nối        3

1.3. Mo tả cấu truc API AMIS Kế toan        3

1.4. Hướng dẫn xử lý kết quả của API (Response)        4

1.5. Cac bước thực hiện        4

2\. API lấy ma kết nối        5

2.1. Mo tả về API        5

2.2. Ma lỗi thường gặp        5

3\. API lấy danh mục        6

3.1. Đối tượng        6

3.1.1. Mo tả về API        6

3.1.2. Mo tả đối tượng - account_object        6

3.1.3. Ma lỗi thường gặp        7

3.2. Vật tư        9

3.2.1. Mo tả về API        9

3.2.2. Mo tả đối tượng - inventory_item        9

3.2.3. Ma lỗi thường gặp        11

3.3. Kho        12

3.3.1. Mo tả về API        12

3.3.2. Mo tả đối tượng -  stock        12

3.3.3. Ma lỗi thường gặp        13

3.4. Đơn vị tinh        14

3.4.1. Mo tả về API        14

3.4.2. Mo tả đối tượng - unit        14

3.4.3. Ma lỗi thường gặp        15

3.5. Hệ thống tai khoản        16

3.5.1. Mo tả về API        16

3.5.2. Mo tả đối tượng - account        16

3.5.3. Ma lỗi thường gặp        17

3.6. Cơ cấu tổ chức        18

3.6.1. Mo tả về API        18

3.6.2. Mo tả đối tượng - organization_unit        18

3.6.3. Ma lỗi thường gặp        19

3.7. Danh mục Tai khoản ngan hang        20

3.7.1. Mo tả về API        20

3.7.2. Mo tả đối tượng - bank        20

3.7.3. Ma lỗi thường gặp        20

3.8. Nhom vật tư hang hoa        22

3.8.1. Mo tả về API        22

3.8.2. Mo tả đối tượng - inventory_category        22

3.8.3. Ma lỗi thường gặp        23

3.9. Khoản mục chi phi        24

3.9.1. Mo tả về API        24

3.9.2. Mo tả đối tượng - expense_item        24

3.9.3. Ma lỗi thường gặp        25

4\. API tạo danh mục        26

4.1. Đối tượng        26

4.1.1. Mo tả về API        26

4.1.2. Mo tả đối tượng - account_object        26

4.1.3. Ma lỗi thường gặp        27

4.2. Nhom đối tượng        29

4.2.1. Mo tả về API        29

4.2.2. Mo tả đối tượng - account_object_group        29

4.2.3. Ma lỗi thường gặp        30

4.3. Vật tư hang hoa        31

4.3.1. Mo tả về API        31

4.3.2. Mo tả đối tượng - inventory_item        31

4.3.3. Ma lỗi thường gặp        33

4.4. Nhom vật tư        34

4.4.1. Mo tả về API        34

4.4.2. Mo tả đối tượng - inventory_category        34

4.4.3. Ma lỗi thường gặp        35

4.5. Kho        36

4.5.1. Mo tả về API        36

4.5.2. Mo tả đối tượng - stock        36

4.5.3. Ma lỗi thường gặp        37

4.6. Đơn vị tinh        38

4.6.1. Mo tả về API        38

4.6.2. Mo tả đối tượng - unit        38

4.6.3. Ma lỗi thường gặp        39

4.7. Tai khoản ngan hang        40

4.7.1. Mo tả về API        40

4.7.2. Mo tả đối tượng - account        40

4.7.3. Ma lỗi thường gặp        41

4.8. Khoản mục chi phi        42

4.8.1. Mo tả về API        42

4.8.2. Mo tả đối tượng - expense_item        42

4.8.3. Ma lỗi thường gặp        43

5\. API tạo Yeu cầu sinh CT        44

5.1. Chứng từ ban hang        44

5.1.1. Chứng từ ban hang        44

5.1.2. Đơn đặt hang        53

5.1.3. Giảm gia hang ban        58

5.1.4. Hoa đơn ban hang        64

5.1.5. Trả lại hang ban        70

5.2. Chứng từ mua hang        78

5.2.1. Mua hang nhập kho        78

5.2.2. Mua dịch vụ        86

5.2.3. Đơn mua hang        93

5.2.4. Giảm gia hang mua        98

5.2.5. Trả lại hang mua        105

5.3. Chứng từ khac        113

5.3.1. Mo tả về API        113

5.3.2. Mo tả đối tượng - gl_voucher        113

5.3.3. Ma lỗi thường gặp        118

5.4. Phiếu thu        120

5.4.1. Thu tiền mặt        120

5.4.2. Thu tiền gửi        124

5.5. Phiếu chi        128

5.5.1. Chi tiền mặt        128

5.5.2. Chi tiền gửi        133

5.6. Kho        138

5.6.1. Nhập kho        138

5.6.2. Xuất kho        143

5.6.3. Chuyển kho        148

5.6.4. Kiểm ke kho        153

6\. API Xoa đề nghị sinh Chứng từ        157

* * *

  1. # Giới thiệu



  1. ## Thong tin cần trước khi kết nối


Thong tin| Diễn giải  
---|---  
app_id| Đối tac/KH co nhu cầu kết nối Amis kế toan cần đăng ký sử dụng API, đầu mối tiếp nhận la NVKD.  
access_code| Lấy từ ứng dụng Amis kế toan  
org_company_code| Ten phần mềm/KH kết nối (dung để phan biệt cac khach hang/dữ liệu của đối tac)  
last_sync_time| Truyền them mốc thời gian để lấy những danh mục co thay đổi từ thời điểm đo trở về trước  
Callback| Nhận kết quả xử lý của qua trinh tich hợp.(Cần đăng ký va xay đựng theo chuẩn của Amis kế toan)[Hướng dẫn build project callback](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%236-1&sa=D&source=editors&ust=1774071009302150&usg=AOvVaw2HUMoBfO2xrKuX0Lp9Cn9L)  
  
## 

  2. ## Thong tin chi tiết để kết nối


Thong tin| Diễn giải  
---|---  
Base url| https://actapp.misa.vn  
Token url (lấy access_token)| /api/oauth/actopen/connect  
Get dictionary (lấy danh sach danh mục)| /apir/sync/actopen/get_dictionary  
Save dictionary (tạo danh mục)| /apir/sync/actopen/save_dictionary  
Save voucher (tạo yeu cầu sinh CT)| /apir/sync/actopen/save  
  
  3. ## Mo tả cấu truc API AMIS Kế toan


Thong tin| Diễn giải  
---|---  
Url| Theo từng API cụ thể  
Method| Get/Post (Theo từng API cụ thể)  
Params| Khong sử dụng  
Header| X-MISA-AccessToken: {access_token}  
Body| Content-Type: application/json (Theo từng API cụ thể)  
Response| {    "Success":true/false,    "ErrorCode": "Ma lỗi",    "ErrorMessage": "Mo tả lỗi",    "Data": "Dữ liệu phản hồi"}  
  
  4. ## Hướng dẫn xử lý kết quả của API (Response)


Thong tin| Diễn giải  
---|---  
Success| Trạng thai phản hồi của APITrue: Thanh congFalse: Thất bại  
ErrorCode| Ma lỗi trả về (VD: InvalidParam)  
ErrorMessage| Mo tả về thong tin lỗi (VD: Ma kết nối access_code … khong hợp lệ)  
Data| Kết quả trả về của mỗi API  
Cach kiểm tra Response| Kiểm tra Success -> kiểm tra ErrorCode -> xử lý lỗi -> Kiểm tra Data  
API thực hiện luồng bất đồng bộ| Hệ thống sẽ ghi nhận kết quả từ API, việc Request API thanh cong khong co nghĩa la dữ liệu đa đung. Dữ liệu đung la dữ liệu tạo Thanh cong Chứng từ  
Danh sach hang hoa của mỗi chứng từ| Tối đa 500 dong/ chứng từ  
  
  5. ## Cac bước thực hiện


Thong tin| Diễn giải  
---|---  
Đăng ký sử dụng API| Đăng ký sử dụng API, callbackNhận về app_id  
Thực hiện lấy access_code| Tai khoản lấy access_code cần co quyền quản trị lại Dữ liệu muốn kết nối[Xem hướng dẫn](https://www.google.com/url?q=https://helpact.misa.vn/kb/lap-chung-tu-hach-toan-tu-du-lieu-ket-noi-voi-cac-ung-dung-khac-qua-api/%233-1-ket-noi-ung-dung&sa=D&source=editors&ust=1774071009316988&usg=AOvVaw2ge24jFmcMgZrvpYZiiYQr)  
Thực hiện lấy access_token| Call api để lấy được access_token lưu trữ 12h để sử dụng cho cac API về sau  
Thực hiện lấy ma cơ cấu tổ chức (branch_id)| Dung để xac định dữ liệu đo sẽ được đi vao cơ cấu tổ chức nao trong hệ thống dữ liệu của Amis kế toan  
Đồng bộ Danh mục(Tạo mới/ Lấy từ Amis kế toan về)| Thực hiện đồng bộ dữ liệu của hệ thống ERP va Amis kế toan. Nếu dữ liệu Amis kế toan của Đối tac/KH đa co thi thực hiện lấy về, nếu chưa co thi Tạo mới  
Tạo Yeu cầu sinh CT| Tạo yeu cầu sinh CT từ dữ lieu ERP  
Thực hiện tạo chứng từ từ dữ liệu gửi qua API| Từ Yeu cầu sinh CT được tạo từ API, thực hiện tạo thanh chứng từ kế toan[Xem hướng dẫn](https://www.google.com/url?q=https://helpact.misa.vn/kb/lap-chung-tu-hach-toan-tu-du-lieu-ket-noi-voi-cac-ung-dung-khac-qua-api/%232-2-lap-chung-tu-hach-toan-tu-du-lieu-ket-noi&sa=D&source=editors&ust=1774071009320996&usg=AOvVaw3LVq1RUox-67-yyxBilASY)  
Kiểm tra va nghiệm thu dữ liệu được tạo từ API| Confirm dữ liệu với end user va nghiệm thu  
Postman tham khảo| [Tải về](https://www.google.com/url?q=https://drive.google.com/file/d/1N7ApYkIk6TnxoGXvq4grrHvR9LTHdZyS/view?usp%3Dsharing&sa=D&source=editors&ust=1774071009321933&usg=AOvVaw0rLPJfWfZrksee1tmQlzgl)Sau khi tải về import vao postman va config script cac thong tin cần thiết  
Callback| [Hướng dẫn build project callback](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%236-1&sa=D&source=editors&ust=1774071009322539&usg=AOvVaw1Xqrl9jBH4yAEpt8Lg3Iy5)  
  
  2. # API lấy ma kết nối



  1. ## Mo tả về API




Sử dụng khi kết nối với ứng dụng AMIS kế toan để lấy access_token phục vụ cho cac API về sau.

Thong tin| Diễn giải  
---|---  
URL| [https://actapp.misa.vn](https://www.google.com/url?q=https://actapp.misa.vn/&sa=D&source=editors&ust=1774071009323720&usg=AOvVaw2uyXuP9DsMDrvp_yVkjlTO)/api/oauth/actopen/connect  
Method| Post  
Body request| {    "app_id": "{app_id}",    "access_code": "{access_code}",    "org_company_code": "{org_company_code}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach trả về]"}Lấy đung access_token từ Data (access_token hiệu lực 12h, gia trị của token được trả về theo thong tin expired_time)  
  
## 

  2. ## Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

# 

  3. # API lấy danh mục



  1. ## Đối tượng



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 1, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach account_object trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - account_object


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
gender| int| | Giới tinh0: nữ1: nam  
number_of_dependent| int| | default: 0  
account_object_type| int| | 0: la tổ chức1: la ca nhan  
is_vendor| bool| | La nha cung cấp .(Default: false)  
is_customer| Bool| | La khach hang .(Default: false)  
is_employee| Bool| | La nhan vien .(Default: false)  
organization_unit_id| Guid| | Bắt buộc với is_employee = true(lấy ở API get_dictionary với data_type = 6)  
inactive| Bool| | Ngừng theo doi  
agreement_salary| decimal| | Lương thoả thuận.(defaul: 0.0)Danh cho nhan vien (is_employee: true)  
salary_coefficient| decimal| | Hệ số lương Defaul: 0.0  
insurance_salary| decimal| | Lương đong bảo hiểm(defaul: 0.0)  
maximize_debt_amount| decimal| | Số nợ tối đa.(defaul: 0.0)  
account_object_id| Guid| | Id đối tượng  
account_object_code| String| | Ma đối tương  
account_object_name| String| | Ten đối tượng  
address| String| | Địa chỉ  
country| String| | Quốc gia  
company_tax_code| String| | MST  
is_same_address| Bool| | Cung địa chỉ với địa chỉ giao hang địa chỉ khach hang  
account_object_group_id_list| Guid| | Id của nhom KH/NCC  
account_object_group_code_list| string| | Code của nhom KH/NCC  
account_object_group_name_list| string| | Ten của nhom KH/NCC  
branch_id| Guid| | Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
is_remind_debt| Bool| | Tắt/bật tinh năng nhắc nợ tự động  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-1](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-1&sa=D&source=editors&ust=1774071009354498&usg=AOvVaw23gSWDuR2-akzbFJtDOO-u)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

### 

### 

  2. ## Vật tư



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 2, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach inventory_item trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - inventory_item


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
inventory_item_id| Guid| | Id vật tư/hang hoa  
inventory_item_name| string| | Ten vật tư/hang hoa  
inventory_item_code| string| | Ma vật tư/hang hoa  
inventory_item_type| int| | Tinh chất vật tư/hang hoa0 La Vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La Nguyen vật liệu  
description| string| | Mo tả vật tư/hang hoa  
inventory_item_category_id_list| Guid| | Id Nhom vật tư/hang hoa (lấy ở API get_dictionary với data_type = 6)  
inventory_item_category_code_list| string| | Ma Nhom vật tư/hang hoa (lấy ở API get_dictionary với data_type = 6)  
inventory_item_category_name_list| string| | Ten Nhom vật tư/hang hoa (lấy ở API get_dictionary với data_type = 6)  
branch_id| Guid| | Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
inactive| bool| | Ngừng theo doi(default: false)  
is_unit_price_after_tax| bool| | La đơn gia sau thuế  
purchase_discount_rate| decimal| | Tỷ lệ chiết khấu khi mua hang  
unit_price| decimal| | Đơn gia mua gần nhất  
sale_price1| decimal| | Đơn gia ban 1  
sale_price2| decimal| | Đơn gia ban 2  
sale_price3| decimal| | Đơn gia ban 3  
fixed_sale_price| decimal| | Gia ban cố định  
import_tax_rate| decimal| | Thuế nhập khẩu  
export_tax_rate| decimal| | Thuế xuất khẩu  
fixed_unit_price| decimal| | Đơn gia mua cố định  
discount_account| string| | TK chiết khấu  
sale_off_account| string| | TK Giảm gia hang ban  
return_account| string| | TK Trả lại hang ban  
inventory_account| string| | Tai khoản kho  
cogs_account| string| | Tai khoản chi phi  
sale_account| string| | Tai khoản doanh thu  
allocation_time| int| | Số kỳ phan bổ doanh thu  
allocation_account| string| | Tai khoản doanh thu phan bổ  
purchase_last_unit_price| decimal| | Đơn gia mua gần nhất  
is_edit_multiple| bool| | La chỉnh sửa nhiều  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
unit_id| Guid| | ID đơn vị tinh chinh  
unit_name| string| | Ten đơn vị tinh chinh  
unit_list| list| | Danh sach đơn vị tinh  
State| Int| | Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-7](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-7&sa=D&source=editors&ust=1774071009389281&usg=AOvVaw2Rz3I8apMzuRFR1vJldRJb)  
  
* * *

  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  3. ## Kho



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 3, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach stock trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng -  stock


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
stock_id| Guid| x| Id kho  
stock_code| string| x| Ma kho  
stock_name| string| x| Ten kho  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
inactive| bool| x| Ngừng theo doi  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-10](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-10&sa=D&source=editors&ust=1774071009412626&usg=AOvVaw0aMFN0jtVylNbxsuKSdtLm)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  4. ## Đơn vị tinh



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 4, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach unit trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - unit


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
unit_id| Guid| x| Id đơn vị tinh  
unit_name| string| x| Ten đơn vị tinh  
inactive| bool| x| Ngừng theo doi  
description| string| | Ghi chu/ diễn giải  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-11](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-11&sa=D&source=editors&ust=1774071009432896&usg=AOvVaw3PbCoz6QD8D1abINvrjSPq)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  5. ## Hệ thống tai khoản



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 5, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach account trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - account


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
bank_account_id| Guid| x| Id tai khoản ngan hang  
bank_account_number| string| x| Số tai khoản ngan hang  
account_holder| string| | chủ tai khoản  
province_or_city| string| | Tỉnh/thanh phố  
address| string| | Địa chỉ trụ sở  
bank_id| Guid| | Id ngan hang  
bank_name| string| x| Ten ngan hang  
bank_branch_name| string| | Chi nhanh  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
inactive| bool| | Ngừng theo doi  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-4](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-4&sa=D&source=editors&ust=1774071009453685&usg=AOvVaw1WTCotNXPSmoEbBIxDuNge)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  6. ## Cơ cấu tổ chức



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 6, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach organization_unit trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - organization_unit


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
organization_unit_id| Guid| x| ID cơ cấu tổ chức  
organization_unit_code| string| x| Ma cơ cấu tổ chức  
organization_unit_name| string| x| Ten cơ cấu tổ chức  
parent_id| Guid| x| ID cơ cấu tổ chức cha (la organization_unit_id ở mức cao hơn, bắt buộc khi organization_unit_type_id <> 1)  
organization_unit_type_id| int| x| Cấp độ của tổ chức1: Tổng cong ty/cong ty2: Cong ty con/chi nhanh4: Phong ban  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-55](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-55&sa=D&source=editors&ust=1774071009467406&usg=AOvVaw2RMOP8guBJcobTV9cLSPYS)  
  
* * *

### 

  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  7. ## Danh mục Tai khoản ngan hang



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 8, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach bank trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - bank


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
account_id| Guid| x| ID tai khoản  
account_number| String| x| Số tai khoản  
account_name| String| x| Ten tai khoản  
parent_id| Guid| x| ID tai khoản cha  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-56](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-56&sa=D&source=editors&ust=1774071009482564&usg=AOvVaw0Mtl_7lccsZG66JJDvdly0)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  8. ## Nhom vật tư hang hoa



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 14, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach inventory_category trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - inventory_category


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
inventory_category_id| GUID| x| Id nhom vật tư  
inventory_category_code| string| x| Ma nhom vật tư  
inventory_category_name| string| x| Ten nhom vật tư  
grade| int| | Cấp bậc của từng nhom (bắt đầu từ 1)  
is_parent| bool| | La nhom cha của nhom vật tư/hang hoa khac  
is_system| bool| | La Hệ thống  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
parent_id| Guid| | ID của nhom cha  
inactive| bool| x| Ngừng theo doi  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
state| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-9](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-9&sa=D&source=editors&ust=1774071009506407&usg=AOvVaw2KX79xBceoHlgXPr2qjJr9)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  9. ## Khoản mục chi phi



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/get_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "data_type": 9, //kiểu dữ liệu lấy về    "skip": 0, //số lượng bỏ qua    "take": 1000, //số lượng lấy về    "app_id": "{app_id}", //app_id được cung cấp    "last_sync_time": "{last_sync_time}"}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "[Danh sach expense_item trả về]"}Danh sach đối tượng trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - expense_item


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
expense_item_id| Guid| | Id khoản mục chi phi  
expense_item_code| String| | Ma khoản mục chi phi  
expense_item_name| String| | Ten khoản mục chi phi  
description| String| | Diễn giải khoản mục chi phi  
inactive| Bool| | Trạng thai Ngừng sử dụng  
grade| Integer| | Cấp độ  
is_parent| Bool| | La khoản mục cha?  
parent_id| String| | ID khoản mục cha  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-6](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-6&sa=D&source=editors&ust=1774071009523189&usg=AOvVaw30jWU6HU33FYIzP3ggwPCU)  
  
* * *

### 

  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  4. # API tạo danh mục



  1. ## Đối tượng



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code":"{org_company_code}"    "dictionary": [Danh sach account_object sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - account_object


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| int| x| 1  
gender| int| x| Giới tinh0: nữ1: nam  
number_of_dependent| int| | default: 0  
account_object_type| int| x| 0: la tổ chức1: la ca nhan  
is_vendor| bool| x| La nha cung cấp .(Default: false)  
is_customer| Bool| x| La khach hang .(Default: false)  
is_employee| Bool| x| La nhan vien .(Default: false)  
organization_unit_id| Guid| x| Bắt buộc với is_employee = true(lấy ở API get_dictionary với data_type = 6)  
inactive| Bool| x| Ngừng theo doi  
agreement_salary| decimal| | Lương thoả thuận.(defaul: 0.0)Danh cho nhan vien (is_employee: true)  
salary_coefficient| decimal| | Hệ số lương Defaul: 0.0  
insurance_salary| decimal| | Lương đong bảo hiểm(defaul: 0.0)  
maximize_debt_amount| decimal| | Số nợ tối đa.(defaul: 0.0)  
account_object_id| Guid| x| Id đối tượng  
account_object_code| String| x| Ma đối tương  
account_object_name| String| x| Ten đối tượng  
address| String| | Địa chỉ  
country| String| | Quốc gia  
company_tax_code| String| | MST  
is_same_address| Bool| | Cung địa chỉ với địa chỉ giao hang địa chỉ khach hang  
account_object_group_id_list| Guid| | Id của nhom KH/NCC  
account_object_group_code_list| string| | Code của nhom KH/NCC  
account_object_group_name_list| string| | Ten của nhom KH/NCC  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
is_remind_debt| Bool| | Tắt/bật tinh năng nhắc nợ tự động  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-1](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-1&sa=D&source=editors&ust=1774071009556875&usg=AOvVaw36wJiBqG9QW330oTQSmKxY)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  2. ## Nhom đối tượng



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "dictionary": [Danh sach inventory_category sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - account_object_group


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| int| x| 2  
account_object_group_id| Guid| x| ID Nhom đối tượng  
account_object_group_code| String| x| Ma Nhom đối tượng  
account_object_group_name| String| x| Ten Nhom đối tượng  
grade| int| | Cấp bậc của từng nhom (bắt đầu từ 1)  
sort_order| int| | Số thứ tự  
is_parent| bool| | La chỉ mục cha  
is_system| bool| | La Hệ thống  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
inactive| bool| x| Ngừng theo doi (default: false)  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-2](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-2&sa=D&source=editors&ust=1774071009575554&usg=AOvVaw0qkVb-0oAGI2SkTJg0qqzc)  
State| Int| x| Trạng thai bản ghi1: Them  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  3. ## Vật tư hang hoa



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "dictionary": [Danh sach inventory_item sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - inventory_item


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| int| x| 3  
inventory_item_id| Guid| x| Id vật tư/hang hoa  
inventory_item_name| string| x| Ten vật tư/hang hoa  
inventory_item_code| string| x| Ma vật tư/hang hoa  
inventory_item_type| int| x| Tinh chất vật tư/hang hoa0 La Vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La Nguyen vật liệu  
description| string| x| Mo tả vật tư/hang hoa  
inventory_item_category_id_list| Guid| | Id Nhom vật tư/hang hoa (lấy ở API get_dictionary với data_type = 6)  
inventory_item_category_code_list| string| | Ma Nhom vật tư/hang hoa (lấy ở API get_dictionary với data_type = 6)  
inventory_item_category_name_list| string| | Ten Nhom vật tư/hang hoa (lấy ở API get_dictionary với data_type = 6)  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
inactive| bool| | Ngừng theo doi(default: false)  
is_unit_price_after_tax| bool| | La đơn gia sau thuế  
purchase_discount_rate| decimal| | Tỷ lệ chiết khấu khi mua hang  
unit_price| decimal| | Đơn gia mua gần nhất  
sale_price1| decimal| | Đơn gia ban 1  
sale_price2| decimal| | Đơn gia ban 2  
sale_price3| decimal| | Đơn gia ban 3  
fixed_sale_price| decimal| | Gia ban cố định  
import_tax_rate| decimal| | Thuế nhập khẩu  
export_tax_rate| decimal| | Thuế xuất khẩu  
fixed_unit_price| decimal| | Đơn gia mua cố định  
discount_account| string| | TK chiết khấu  
sale_off_account| string| | TK Giảm gia hang ban  
return_account| string| | TK Trả lại hang ban  
inventory_account| string| | Tai khoản kho  
cogs_account| string| | Tai khoản chi phi  
sale_account| string| | Tai khoản doanh thu  
allocation_time| int| | Số kỳ phan bổ doanh thu  
allocation_account| string| | Tai khoản doanh thu phan bổ  
purchase_last_unit_price| decimal| | Đơn gia mua gần nhất  
is_edit_multiple| bool| | La chỉnh sửa nhiều  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
unit_id| Guid| | ID đơn vị tinh chinh  
unit_name| string| | Ten đơn vị tinh chinh  
unit_list| string| | Danh sach đơn vị tinh  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-7](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-7&sa=D&source=editors&ust=1774071009622653&usg=AOvVaw0iMrG_sMf8QjONKK6903gO)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  4. ## Nhom vật tư



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "dictionary": [Danh sach inventory_category sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - inventory_category


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| int| x| 4  
inventory_category_id| GUID| x| Id nhom vật tư  
inventory_category_code| string| x| Ma nhom vật tư  
inventory_category_name| string| x| Ten nhom vật tư  
grade| int| | Cấp bậc của từng nhom (bắt đầu từ 1)  
is_parent| bool| | La nhom cha của nhom vật tư/hang hoa khac  
is_system| bool| | La Hệ thống  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
parent_id| Guid| | ID của nhom cha  
inactive| bool| x| Ngừng theo doi  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-9](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-9&sa=D&source=editors&ust=1774071009643821&usg=AOvVaw1mMBwSwJ_-RVk3E9N-qIjq)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  5. ## Kho



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "dictionary": [Danh sach stock sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - stock


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| int| x| 5 (chỉ sử dụng khi call api save_dictionary)  
stock_id| Guid| x| Id kho  
stock_code| string| x| Ma kho  
stock_name| string| x| Ten kho  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
inactive| bool| x| Ngừng theo doi  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-10](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-10&sa=D&source=editors&ust=1774071009660652&usg=AOvVaw1h6swuGPBcBpRUDai1HVYs)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  6. ## Đơn vị tinh



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "dictionary": [Danh sach unit sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - unit


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| int| x| 6 (chỉ sử dụng khi call api save_dictionary)  
unit_id| Guid| x| Id đơn vị tinh  
unit_name| string| x| Ten đơn vị tinh  
inactive| bool| x| Ngừng theo doi  
description| string| | Ghi chu/ diễn giải  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-11](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-11&sa=D&source=editors&ust=1774071009679026&usg=AOvVaw1YV0GBWgvNBOXHpYsOmbTV)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  7. ## Tai khoản ngan hang



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "dictionary": [Danh sach account sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - account


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| int| x| 7 (chỉ sử dụng khi call api save_dictionary)  
bank_account_id| Guid| x| Id tai khoản ngan hang  
bank_account_number| string| x| Số tai khoản ngan hang  
account_holder| string| | chủ tai khoản  
province_or_city| string| | Tỉnh/thanh phố  
address| string| | Địa chỉ trụ sở  
bank_id| Guid| | Id ngan hang  
bank_name| string| x| Ten ngan hang  
bank_branch_name| string| | Chi nhanh  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
inactive| bool| | Ngừng theo doi  
created_date| string| | Ngay tạo  
created_by| string| | Người tạo  
modified_date| string| | Ngay sửa  
modified_by| string| | Người sửa  
State| Int| x| Trạng thai bản ghi1: Them  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-4](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-4&sa=D&source=editors&ust=1774071009699627&usg=AOvVaw1Jc1QwgEBCPEuyRRac57gh)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  8. ## Khoản mục chi phi



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save_dictionary  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "dictionary": [Danh sach expense_item sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - expense_item


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
dictionary_type| Integer| x| 9  
expense_item_id| Guid| x| Id khoản mục chi phi  
expense_item_code| String| x| Ma khoản mục chi phi  
expense_item_name| String| x| Ten khoản mục chi phi  
description| String| x| Diễn giải khoản mục chi phi  
inactive| Bool| x| Trạng thai Ngừng sử dụng  
grade| Integer| | Cấp độ  
is_parent| Bool| | La khoản mục cha?  
parent_id| String| | ID khoản mục cha  
Thong tin khac| | | [https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html#5-6](https://www.google.com/url?q=https://actdocs.misa.vn/g2/graph/ACTOpenAPIHelp/index.html%235-6&sa=D&source=editors&ust=1774071009717987&usg=AOvVaw3-7RvmZGavCF-BxQAjjzLi)  
  
* * *

### 

  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  5. # API tạo Yeu cầu sinh CT



  1. ## Chứng từ ban hang



  1. ### Chứng từ ban hang



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach sa_voucher sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - sa_voucher


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 13  
org_refid| Guid| x| ID của chứng từ dữ liệu gốc (tự định nghĩa, lưu lại)  
org_refno| String| x| Số chứng từ gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma khach hang (lấy ở API get_dictionary với data_type = 1)  
account_object_name| String| | Ten khach hang (lấy ở API get_dictionary với data_type = 1)  
account_object_tax_code| String| | Ma số thuế (lấy ở API get_dictionary với data_type = 1)  
account_object_address| String| | Địa chỉ (lấy ở API get_dictionary với data_type = 1)  
currency_id| String| | Ma đồng tiền thanh toan (VND, USD, ...)  
exchange_rate| Decimal| | Tỉ gia hối đoai (Mặc định = 1)  
discount_rate_voucher| Decimal| | Tỷ lệ chiết khấu theo mặt hang  
discount_type| Int| | Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Theo số tiền tren tổng hoa đơn  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_code| String| | Ma NV ban hang (lấy ở API get_dictionary với data_type = 1 (is_employee = true))  
employee_name| String| | Ma nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))  
include_invoice| Int| | Co đinh kem hoa đơn khong?0: Khong kem hoa đơn;1: Nhận kem hoa đơn;2: Khong co hoa đơn  
in_reforder| Datetime| | Giờ nhập xuất  
inv_date| Datetime| | Ngay hoa đơn (sử dụng khi la chứng từ ban hang kem hoa đơn)  
inv_no| String| | Số hoa đơn (sử dụng khi la chứng từ ban hang kem hoa đơn)  
inv_series| String| | Ký hiệu hoa đơn (sử dụng khi la chứng từ ban hang kem hoa đơn)  
inv_template_no| String| | Mẫu số hoa đơn (sử dụng khi la chứng từ ban hang kem hoa đơn)  
is_invoice_exported| Bool| | Đa xuất hoa đơn  
is_posted_finance| Bool| | Đanh dấu ghi sổ quản trị  
inv_type_id| Int| | Loại hoa đơn:0: Nhập tay1.Hoa đơn gia trị gia tăng;2.Hoa đơn ban hang;3.Phiếu xuất kho kiem vận chuyển hang hoa nội bộ;4.Phiếu xuất kho gửi ban hang đại lý;5.Hoa đơn xuất khẩu;6.Hoa đơn ban hang (danh cho tổ chức, ca nhan trong khu phi thuế quan)  
is_sale_with_outward| Bool| x| Ban hang kiem phiếu xuất kho  
journal_memo| String| | Lý do nộp/ Diễn giải  
outward_exported_status| Int| | Đa xuất hang0: Chưa xuất,1: Đa xuất,2: Để trắng (đối với hoa đơn ban hang ma tất cả mặt hang đều co tinh chất dịch vụ)3: la xuất một phần  
payer| String| | Người nộp (Ban hang thu tiền ngay) / Người lien hệ (Ban hang chưa thu tiền)  
posted_date| Datetime| x| Ngay hạch toan  
due_date| Datetime| | Hạn thanh toan  
due_day| string| | Số ngay được nợ  
refdate| Datetime| x| Ngay chứng từ  
refno_finance| Long| | Số chứng từ ban hang  
reftype| Int| x| Loại chứng từ3530: Ban hang hoa, dịch vụ trong nước chưa thu tiền3531: Ban hang hoa, dịch vụ trong nước - Tiền mặt3532: Ban hang xuất khẩu3534: Ban hang đại lý ban đung gia \- Chưa thu tiền3535: Ban hang đại lý ban đung gia \- Tiền mặt3536: Ban hang nhận ủy thac xuất khẩu3537: Ban hang hoa, dịch vụ trong nước - Chuyển khoản3538: Ban hang đại lý ban đung gia \- Chuyển khoản3570: Ban dịch vụ trong nước chưa thu tiền3571: Ban dịch vụ trong nước - Tiền mặt3572: Ban dịch vụ trong nước - Chuyển khoản  
reftype_name| String| | Ten loại chứng từ  
shipping_address| String| | Địa điểm giao hang  
supplier_name| String| | Ten nha cung cấp/ đơn vị ủy thac xuất khẩu  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field1| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
in_outward| in_outward| | Thong tin phiếu xuất kho (sử dụng khi la chứng từ ban hang kiem phiếu xuất)Bắt buộc khi is_sale_with_outward = true  
sa_invoice| sa_invoice| | Thong tin hoa đơn (sử dụng khi la chứng từ ban hang kem hoa đơn)  
detail| List<detail>| x| Chi tiết chứng từ  
| | |   
  
##### Thong tin phiếu xuất kho (in_outward)  
  
account_object_address| String| | Địa chỉ/ bộ phận  
account_object_code| String| | Ma đối tượng  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1) - co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten đối tượng  
account_object_tax_code| String| | Ma số thuế đối tượng  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
contact_name| String| | Ten người nhận/ bộ phận/ của  
contract_code| String| | Hợp đồng số  
employee_code| String| | Ma nhan vien  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
in_reforder| Datetime| x| Giờ nhập xuất kho  
inventory_posted_date| Datetime| | Ngay ghi sổ kho  
journal_memo| String| | Lý do/ về việc  
posted_date| Datetime| x| Ngay hoạch toan  
refdate| Datetime| x| Ngay chứng từ  
reforder| Long| | Số thứ tự nhập chứng từ  
reftype| Int| x| Loại chứng từ2020: Xuất kho ban hang  
reftype_name| String| | Ten loại chứng từ  
refno_finance| Long| | Số chứng từ phiếu xuất kho  
Thong tin hoa đơn (sa_invoice)  
account_object_address| String| | Địa chỉ  
account_object_bank_account| String| | Tai khoản của khach hang  
account_object_bank_name| String| | Ten ngan hang  
account_object_code| String| | Ma khach hang  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1) - co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten khach hang  
account_object_tax_code| String| | Ma số thuế khach hang  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
buyer| String| | Người mua hang  
identification_number| String| | CCCD người mua  
passport_number| String| | số hộ chiếu  
budgetary_unit_code| string| | Ma số đơn vị co quan hệ với ngan sach  
currency_id| String| | Loại tiền  
phone_number| String| | Số điện thoại người mua  
discount_rate_voucher| Decimal| | Tỷ lệ chiết khấu theo mặt hang  
discount_type| Int| | Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Theo số tiền tren tổng hoa đơn  
employee_code| String| | Ma nhan vien ban hang  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
exchange_rate| Decimal| | Tỷ gia hối đoai  
inv_date| Datetime| x| Ngay hoa đơn  
inv_no| String| x| Số hoa đơn (bắt buộc nếu đơn vị xuất hoa đơn trước)  
inv_series| String| x| Ký hiệu hoa đơn (bắt buộc nếu đơn vị xuất hoa đơn trước)  
inv_template_no| String| x| Mẫu số hd (bắt buộc nếu đơn vị xuất hoa đơn trước)  
inv_type_id| Int| x| Loại hoa đơn: 1.Hoa đơn gia trị gia tăng;2.Hoa đơn ban hang;3.Phiếu xuất kho kiem vận chuyển hang hoa nội bộ;4.Phiếu xuất kho gửi ban hang đại lý;5.Hoa đơn xuất khẩu;6.Hoa đơn ban hang (danh cho tổ chức, ca nhan trong khu phi thuế quan)  
is_paid| Bool| | Đa thanh toan dủ  
is_posted| Bool| | Đa hạch toan  
is_posted_last_year| Bool| | Đa hạch toan năm trước  
is_invoice_machine| Bool| | La hoa đơn từ may tinh tiền  
payment_method| String| | Hinh thức thanh toan  
reftype| Int| x| Loại chứng từ3560: Hoa đơn ban hang hoa, dịch vụ trong nước  
reftype_name| String| | Ten loại chứng từ  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field1| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
Thong tin chi tiết (detail)  
account_name| String| | Ten tai khoản  
account_object_address| String| | Địa chỉ  
account_object_code| String| | Ma đối tượng  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1) - co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten đối tượng  
amount_after_tax| Decimal| | Thanh tiền sau thuế  
credit_account| String| x| TK co  
exchange_rate_operator| String| x| Toan tử quy đổi *=nhan; / =chia (mặc định: nhan)  
inventory_item_id| Guid?| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_code| String| x| Ma vật tư/hang hoa  
inventory_item_name| String| x| Ten vật tư/hang hoa  
description| String| x| Diễn giải  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
stock_code| String| x| Ma kho  
is_commercial_abatement| Bool| | Co la dong hang chiết khấu thương mại khong? (Chỉ ap dung với reftype bao gồm 3530, 3531, 3537)  
stock_id| Guid?| x| ID kho\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 3)  
stock_name| String| x| Ten kho  
debit_account| String| x| TK nợ  
sale_account| String| | Tai khoản doanh thu  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
main_unit_id| Guid?| x| ID đơn vị tinh chinh (lấy ở API get_dictionary với data_type = 4)  
main_unit_price| Decimal| x| Đơn gia theo đơn vị tinh chinh  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị tinh chinh  
quantity| Decimal| x| Số lượng  
unit_price| Decimal| x| Đơn gia  
unit_price_after_tax| Decimal| | Đơn gia sau thuế  
unit_price_after_discount| Decimal| | Đơn gia sau chiết khấu  
amount_oc| Decimal| x| Thanh tiền  
amount| Decimal| x| Thanh tiền quy đổi  
discount_rate| Decimal| x| Tỷ lệ chiết khấu  
discount_amount_oc| Decimal| x| Tiền chiết khấu  
discount_amount| Decimal| x| Tiền chiết khấu quy đổi  
discount_account| String| | TK chiết khấu  
vat_description| String| | Diễn giải thuế  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
vat_amount_oc| Decimal| x| Tiền thuế (bắt buộc khi co vat_rate)  
vat_amount| Decimal| x| Tiền thuế quy đổi (bắt buộc khi co vat_rate)  
vat_account| String| | Tai khoản thuế  
is_description| Bool?| | La dong diễn giải  
is_promotion| Bool?| | La hang khuyến mai  
is_un_update_outward_price| Bool?| | Khong cập nhật gia xuất kho  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị tinh chinh  
sort_order| Int?| x| Thứ tự  
stock_account| String| | Tai khoản kho  
un_resonable_cost| Bool?| | Khoản phi khong ro nguyen nhan  
inventory_item_description| String| | Ghi chu sản phẩm  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
organization_unit_code| String| | Đơn vị (ma phong ban/chi nhanh)(lấy ở API get_dictionary với data_type = 6)  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  2. ### Đơn đặt hang



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach sa_order sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - sa_order


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 20  
org_refid| Guid| x| ID chứng từ (trường bắt buộc)  
org_refno| String| | Số chứng từ  
org_reftype| Int| | Loại chứng từ gốc  
org_refcode| String| | Ma chứng từ  
org_reftype_name| String| | Ten loại chứng từ  
account_object_id| Guid| x| ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| x| Ma khach hang  
account_object_name| String| x| Ten khach hang la tổ chức hoặc ca nhan  
account_object_address| String| | Địa chỉ  
account_object_tax_code| String| | Ma số thuế  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
currency_id| String| | Loại tiền  
exchange_rate| Decimal| | Tỷ gia hối đoai  
delivered_status| Int| | Tinh trạng giao hang0: Chưa giao1: Đang giao2: Đa giao đủ(Default = 0)  
delivery_date| DateTime| | Ngay giao hang  
discount_rate_voucher| Decimal| | Tỷ lệ/ Tiền chiết khấu theo mặt hang/ tổng chứng từ (Default = 0)  
discount_type| Int| | Loại chiết khấu0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Số tiền tren tổng hoa đơn(Default = 0)  
due_day| Int| | Số ngay được nợ  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_code| String| | Ma nhan vien  
employee_name| String| | Ten nhan vien  
is_calculated_cost| Bool| | Check tinh gia thanh (Default = false)  
is_invoiced| Bool| | Trạng thai đa xuất hoa đơn  
journal_memo| String| | Ghi chu  
receiver| String| | Người nhận hang  
refdate| DateTime| x| Ngay đơn hang  
refno| String| | Số đơn hang  
reftype| Int| x| Loại chứng từ3520: Đơn đặt hang  
revenue_status| Int| | Tinh trạng ghi nhận doanh số0: chưa ghi doanh số 1 đa ghi doanh số (Default = 0)  
shipping_address| String| | Địa chỉ giao hang  
other_term| String| | Điều khoản khac  
created_date| DateTime| | Ngay tạo  
created_by| String| | người tạo  
modified_date| DateTime| | Ngay sửa  
modified_by| String| | Người sửa  
status| Int| x| Tinh trạng đơn hang0: Chưa thực hiện1: Đang thực hiện2: Hoan thanh3: Đa hủy bỏ(Default = 0)  
detail| List<detail>| x| Thong tin chi tiết (detail) của đơn hang  
Thong tin chi tiết (detail)| | |   
amount| Decimal| x| Tổng tiền thanh toan quy đổi (Default = 0)  
amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ (Default = 0)  
description| String| x| Ten hang  
discount_amount| Decimal| x| Tổng tiền chiết khấu quy đổi (Default = 0)  
discount_amount_oc| Decimal| x| Tổng tiền chiết khấu nguyen tệ (Default = 0)  
discount_rate| Decimal| x| Tỷ lệ/ Tiền chiết khấu (Default = 0)  
exchange_rate_operator| String| x| Toan tử quy đổi  
expiry_date| DateTime| | Ngay hết hạn  
guaranty_period| String| | Thời hạn bảo hanh  
is_description| Bool| | La diễn giải  
inventory_item_code| String| x| Ma hang  
inventory_item_id| Guid| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_item_name| String| x| Ten hang  
is_promotion| Bool| | La hang khuyến mai (Default = false)  
lot_no| String| | Số lo  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh (Default = 1)  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh (Default = 0)  
main_unit_id| Guid| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_unit_price| Decimal| x| Đơn gia theo đơn vị chinh tinh (Default = 0)  
quantity| Decimal| x| Số lượng (Default = 0)  
quantity_delivered_in| Decimal| | Số đa giao (tinh theo ban hang) (Default = 0)  
quantity_delivered_in_last_year| Decimal| | Số đa giao năm trước (tinh theo ban hang) (Default = 0)  
quantity_delivered_sa| Decimal| | Số đa giao (tinh theo phiếu xuất) (Default = 0)  
quantity_delivered_sa_last_year| Decimal| | Số đa giao năm trước (tinh theo phiếu xuất) (Default = 0)  
sort_order| Int| x| Thứ tự sắp xếp (Default = 1)  
specificity| String| |   
stock_code| String| | Ma kho hang  
stock_id| Guid| | ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_name| String| | Ten kho hang  
unit_id| Guid| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia theo đơn vị tinh (Default = 0)  
unit_price_after_tax| Decimal| | Đơn gia theo đơn vị tinh sau thuế (Default = 0)  
vat_amount| Decimal| x| Tồng tiền thuế quy đổi (Default = 0)  
vat_amount_oc| Decimal| x| Tổng tiền thuế nguyen tệ (Default = 0)  
vat_rate| Decimal| x| Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  3. ### Giảm gia hang ban



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach sa_discount sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - sa_discount


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 10  
detail| Object| x| Chi tiết chứng từ  
pu_invoice| Object| | Thong tin hoa đơn nhận  
org_refid| String| x| ID của chứng từ dữ liệu gốc  
org_reftype| Int?| | Loại chứng từ gốc  
org_refno| String| x| Số chứng từ gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_address| String| | Địa chỉ khach hang  
account_object_code| String| | Ma đối tượng  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten khach hang  
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
created_by| String| | Người tạo  
created_date| DateTime?| | Ngay tạo  
currency_id| String| | Loại tiền  
discount_rate_voucher| Decimal| | Tỷ lệ chiết klhấu theo mặt hang  
discount_type| Int?| | Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Theo số tiền tren tổng hoa đơn  
employee_code| String| | Ma nhan vien  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
exchange_rate| Decimal| | Tỉ gia hối đoai  
inv_date| DateTime?| x| Ngay hoa đơn  
inv_no| String| x| Số hoa đơn  
inv_series| String| x| Ký hiệu hoa đơn  
journal_memo| String| | Diễn giải  
modified_by| String| | Chỉnh Người sửa  
modified_date| DateTime?| | Ngay chỉnh sửa  
posted_date| DateTime?| x| Ngay hạch toan  
receiver| String| | Người nhận  
refdate| DateTime?| x| Ngay chứng từ  
refno_finance| String| | Số chứng từ  
reforder| long?| | Số thứ tự nhập chứng từ  
reftype| Int?| x| Loại chứng từ3550: Giảm gia hang ban - Giảm trừ cong nợ3551: Giảm gia hang ban - Tiền mặt3552: Giảm gia hang ban - Giảm trừ cong nợ3553: Giảm gia hang ban - Tiền mặt3554: Giảm gia hang ban - Giảm trừ cong nợ3555: Giảm gia hang ban - Tiền mặt  
detail| List<detail>| x| Danh sach hang hoa  
sa_invoice| sa_invoice| | Thong tin hoa đơn kem theo  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
amount| Decimal| x| Thanh tiền quy đổi  
amount_oc| Decimal| x| Thanh tiền  
bank_account_id| Guid?| | ID tai khoản ngan hang  
bank_account_number| String| | Số tai khoản ngan hang  
bank_name| String| | Ten chi nhanh của tai khoản ngan hang  
cost_account| String| x| Tai khoản gia vốn  
cost_amount_finance| Decimal| | Tiền vốn theo sổ tai chinh  
credit_account| String| x| TK Co  
debit_account| String| x| TK Nợ  
description| String| x| Diễn giải  
discount_account| String| | TK chiết khấu  
discount_amount| Decimal| | Tiền chiết khấu quy đổi  
discount_amount_oc| Decimal| | Tiền chiết khấu  
discount_rate| Decimal| | Tỷ lệ chiết khấu  
exchange_rate_operator| String| x| Toan tử quy đổi *= nhan; / = chia  
inventory_item_code| String| x| Ma hang  
inventory_item_id| Guid?| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten vật tư  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_resale_type_id| Int?| x| Hang hoa ký gửi, ban hộ 1: Hang hoa giữ hộ, gia cong 2: Hang hoa ban hộ, ký gửi  
is_description| Bool?| | La dong diễn giải  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị chinh  
main_unit_price| Decimal| x| Đơn gia theo đơn vị chinh  
not_in_vat_declaration| Bool?| | HHDV khong tổng hợp tren tờ khai GTGT  
quantity| Decimal| x| Số lượng  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia theo đơn vị tinh  
vat_account| String| | TK Thuế  
vat_amount| Decimal| | Tiền thuế quy đổi  
vat_amount_oc| Decimal| | Tiền thuế nguyen tệ  
vat_description| String| | Diễn giải thuế  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
| String| | ID cong trinh\- co thể chỉ cần dung project_work_code để mapping với danh mục  
| String| | Ma cong trinh  
| String| | Ten cong trinh  
Thong tin hoa đơn (sa_invoice)| | |   
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten nha cung cấp/ khach hang/ can bộ  
account_object_address| String| | Địa chỉ người nhận  
account_object_code| String| | Ma nha cung cấp  
reftype| Int?| x| Loại chứng từ3565: Hoa đơn giảm gia hang ban  
refdate| Datetime?| x| Ngay chứng từ (Chi tiền mặt/ Chứng từ ghi nợ)  
posted_date| Datetime?| x| Ngay hạch toan (Chi tiền mặt/ Chứng từ ghi nợ)  
inv_date| Datetime?| x| Ngay hoa đơn  
inv_template_no| String| x| Mẫu số hoa đơn  
inv_series| String| x| Ký hiệu hoa đơn  
inv_no| String| x| Số hoa đơn  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  4. ### Hoa đơn ban hang



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach sa_invoice sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - sa_invoice


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 11  
org_refid| String| x| ID của chứng từ dữ liệu gốc  
org_reftype| Int?| | Loại chứng từ gốc  
org_refno| String| x| Số chứng từ gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_address| String| | Địa chỉ  
account_object_bank_account| String| | Tai khoản của khach hang  
account_object_bank_name| String| | Ten tai khoản ngan hang  
account_object_code| String| x| Ma đối tượng  
account_object_id| Guid| x| ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| x| Ten đối tượng  
account_object_tax_code| String| | Ma số thuế của khach hang  
branch_id| Guid| | Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
buyer| String| | Người mua hang  
common_inventory_name| String| | Ten mặt hang chung  
container_no| String| | Số container  
contract_code| String| | Số hợp đồng  
contract_date| DateTime| | Ngay hợp đồng  
currency_id| String| | Loại tiền  
discount_rate_voucher| Decimal| | Tỷ lệ chiết klhấu theo mặt hang (Default = 0)  
discount_type| Int| | Loại chiết khấu (Default = 0)  
employee_code| String| | Ma nhan vien ban hang  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Nhan vien/ nhan vien ban hang  
exchange_rate| Decimal| | Tỉ gia hối đoai  
include_invoice| Int| | Co đinh kem hoa đơn khong?0: Khong kem hoa đơn;1: Nhận kem hoa đơn;2: Khong co hoa đơn  
inv_date| DateTime| x| Ngay hoa đơn  
inv_no| String| | Số hoa đơn  
inv_series| String| | Ký hiệu hoa đơn  
inv_template_no| String| | Mẫu số hoa đơn  
inv_type_id| Int| | Loại hoa đơn:1.Hoa đơn gia trị gia tăng;2.Hoa đơn ban hang;3.Phiếu xuất kho kiem vận chuyển hang hoa nội bộ;4.Phiếu xuất kho gửi ban hang đại lý;5.Hoa đơn xuất khẩu;6.Hoa đơn ban hang (danh cho tổ chức, ca nhan trong khu phi thuế quan)  
is_branch_issued| Bool| | Hoa đơn được cấp bởi chi nhanh (Default = false)  
is_invoice_replace| Bool| | La hoa đơn thay thế (Default = false)  
is_paid| Bool| | Đa thanh toan đủ (Default = false)  
is_posted| Bool| | Đa hạch toan (Default = false)  
is_posted_last_year| Bool| | Đa hạch toan năm trước (Default = false)  
payment_method| String| | Hinh thức thanh toan  
place_of_delivery| String| | Địa điểm giao hang  
place_of_receipt| String| | Địa điểm nhận hang  
reftype| Int| x| Loại chứng từ3560: Hoa đơn ban hang hoa, dịch vụ trong nước3561: Hoa đơn ban hang xuất khẩu3562: Hoa đơn ban hang đại lý ban đung gia3563: Hoa đơn ban hang ủy thac xuất khẩu3564: Hoa đơn trả lại hang mua3565: Hoa đơn giảm gia hang ban3567: Hoa đơn điều chỉnh tăng3568: Hoa đơn điều chỉnh giảm3569: Hoa đơn điều chỉnh Thong tin  
contract_code| String| | Số hợp đồngsử dụng khi reftype =3561|3563  
contract_date| String| | Ngay hợp đồngsử dụng khi reftype =3561|3563  
place_of_receipt| String| | Địa điểm nhận hangsử dụng khi reftype =3561|3563  
bill_of_lading_no| String| | Số vận đơnsử dụng khi reftype =3561|3563  
container_no| String| | Số containersử dụng khi reftype =3561|3563  
transport_name| String| | Đơn vị vận chuyểnsử dụng khi reftype =3561|3563  
reftype_name| String| | Ten loại chứng từ  
transport_name| String| | Đơn vị vận chuyển  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
amount| Decimal| x| Thanh tiền QĐ (Default = 0)  
amount_after_tax| Decimal| | (Default = 0)  
amount_oc| Decimal| x| Thanh tiền (Default = 0)  
description| Stringx| x| Ten hang  
discount_amount| Decimal| | Tiền CK QĐ (Default = 0)  
discount_amount_oc| Decimal| | Tiền CK (Default = 0)  
discount_rate| Decimal| | Tỷ lệ CK (Default = 0)  
exchange_rate_operator| String| x| Toan tử quy đổi  
expiry_date| DateTime| | Ngay hết hạn  
is_description| Bool| | La dong diễn giải (Default = false)  
inventory_item_code| String| x| Ma hang hoa/ vật tư  
inventory_item_id| Guid| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten vật tư hang hoa  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
is_promotion| Bool| | La hang khuyến mại  
lot_no| String| | Số lo  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị tinh chinh (Default = 1)  
main_quantity| Decimal| x| Số lượng theo đơn vị tinh chinh (Default = 0)  
main_unit_id| Guid| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_unit_price| Decimal| x| Đơn gia theo đơn vị tinh chinh  
not_in_vat_declaration| Bool| | HHDV khong tổng hợp tren tờ khai GTGT (Default = false)  
quantity| Decimal| x| Số lượng (Default = 0)  
sort_order| Int| x| Số thứ tự (Default = false)  
tax_type| Int| | Loại thuế1: Tăng thuế đầu ra2: Giảm thuế đầu ra3: Tăng thuế đầu vao4: Giảm thuế đầu vao  
unit_id| Guid| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia (Default = 0)  
unit_price_after_tax| Decimal| x| Đơn gia sau thuế (Default = 0)  
vat_account| String| | Tai khoản thuế  
vat_amount| Decimal| | Tiền thuế GTGT QĐ  
vat_amount_oc| Decimal| | Tiền thuế GTGT  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  5. ### Trả lại hang ban



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach sa_return sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - sa_return


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 12  
detail| Object| x| Chi tiết chứng từ  
in_inward| Object| | Thong tin phiếu nhập kho (sử dụng khi la chứng từ ban hang kiem phiếu xuất)  
pu_invoice| Object| x| Thong tin hoa đơn nhận  
org_refid| String| x| ID của chứng từ dữ liệu gốc  
org_reftype| Int?| | Loại chứng từ gốc  
org_refno| String| x| Số chứng từ gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_address| String| | Địa chỉ khach hang  
account_object_code| String| | Ma đối tượng  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten khach hang  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
created_by| String| | Người tạo  
created_date| DateTime?| | Ngay tạo  
currency_id| String| x| Loại tiền  
discount_rate_voucher| Decimal| | Tỷ lệ chiết klhấu theo mặt hang  
discount_type| Int?| | Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Theo số tiền tren tổng hoa đơn  
employee_code| String| | Ma nhan vien  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
exchange_rate| Decimal| x| Tỉ gia hối đoai  
in_reforder| DateTime?| | Giờ nhập xuất  
inv_date| DateTime?| x| Ngay hoa đơn  
inv_no| String| x| Số hoa đơn  
inv_series| String| x| Ký hiệu hoa đơn  
is_created_in_inward_last_year| Bool?| | Đa lập phiếu nhập năm trước  
is_posted_finance| Bool?| | Trạng thai ghi sổ Sổ tai chinh  
is_return_with_inward| Bool?| x| Co kem phiếu nhập kho khong?  
| Int| | Trạng thai lập hoa đơn (mặc định = 3)1 - Người ban xuất hoa đơn điều chỉnh2 - Khong co hoa đơn3 - Người mua xuất hoa đơn  
journal_memo| String| | Diễn giải  
modified_by| String| | Chỉnh Người sửa  
modified_date| DateTime?| | Ngay chỉnh sửa  
posted_date| DateTime?| x| Ngay hạch toan  
refdate| DateTime?| x| Ngay chứng từ  
receiver| String| | Người nhận  
refno_finance| String| | Số chứng từ  
reftype| Int?| x| Loại chứng từ3540: Hang ban bị trả lại - Giảm trừ cong nợ3541: Hang ban bị trả lại - Tiền mặt3542: Ban đại lý ban đung gia \- Giảm trừ cong nợ3543: Ban đại lý ban đung gia \- Tiền mặt3544: Ban hang ủy thac xuất khẩu - Giảm trừ cong nợ3545: Ban hang ủy thac xuất khẩu - Tiền mặt  
detail| List<detail>| | Danh sach hang hoa  
in_inward| in_inward| | Thong tin nhập kho  
pu_invoice| pu_invoice| | Thong tin hoa đơn hoan  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
bank_account_id| Guid?| | ID tai khoản ngan hang  
bank_account_number| String| | Số tai khoản ngan hang  
bank_name| String| | Ten chi nhanh của tai khoản ngan hang  
cost_account| String| x| Tai khoản gia vốn  
cost_amount_finance| Decimal| | Tiền vốn theo sổ tai chinh  
credit_account| String| x| TK Co (TK tiền)  
debit_account| String| x| TK Nợ (TK trả lại)  
discount_account| String| | TK chiết khấu  
discount_amount| Decimal| | Tiền chiết khấu quy đổi  
discount_amount_oc| Decimal| | Tiền chiết khấu  
discount_rate| Decimal| | Tỷ lệ chiết khấu  
exchange_rate_operator| String| x| Toan tử quy đổi *= nhan; / = chia (mặc định la nhan)  
inventory_item_id| Guid?| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_code| String| x| Ma hang  
inventory_item_name| String| x| Ten vật tư  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_resale_type_id| Int?| x| Hang hoa ký gửi, ban hộ1: Hang hoa giữ hộ, gia cong2: Hang hoa ban hộ, ký gửi0: Khac  
description| String| x| Diễn giải  
is_description| Bool?| | Đanh dấu dong diễn giải  
is_promotion| Bool?| | La hang khuyến mại  
is_un_update_outward_price| Bool?| | Khong cho phep cập nhật gia xuất kho  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị chinh  
main_unit_price| Decimal| x| Đơn gia theo đơn vị chinh  
not_in_vat_declaration| Bool?| x| HHDV khong tổng hợp tren tờ khai GTGT  
purchase_purpose_id| String| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
quantity| Decimal| x| Số lượng  
amount| Decimal| x| Thanh tiền quy đổi  
amount_oc| Decimal| x| Thanh tiền  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
stock_account| String| x| Tai khoản kho  
stock_code| String| x| Ma kho  
stock_id| Guid?| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_name| String| x| Ten kho  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia theo đơn vị tinh  
vat_account| String| | TK Thuế  
vat_amount| Decimal| | Tiền thuế quy đổi  
vat_amount_oc| Decimal| | Tiền thuế nguyen tệ  
vat_description| String| | Diễn giải thuế  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
| String| | ID cong trinh\- co thể chỉ cần dung project_work_code để mapping với danh mục  
| String| | Ma cong trinh  
| String| | Ten cong trinh  
Thong tin nhập kho (in_inward)| | |   
reftype| Int| x| Loại chứng từ2013: Nhập kho từ hang ban trả lại  
reftype_name| String| | Ten loại chứng từ  
refdate| DateTime| x| Ngay phiếu nhập  
posted_date| DateTime| x| Ngay hạch toan  
account_object_id| Guid| x| ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| x| Ma khach hang  
account_object_name| String| x| Ten khach hang  
account_object_address| String| | Địa chỉ  
contact_name| String| | Người giao hang  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
currency_id| String| | Loại tiền tệ  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_code| String| | Ma nhan vien  
employee_name| String| | Ten nhan vien  
exchange_rate| Decimal| | Tỷ gia  
in_reforder| DateTime| x| Ngay hạch toan  
is_return_with_inward| Bool| x| Trả lại nhập vao kho  
unit_price_method| Int?| | Đơn gia nhập kho0 - Lấy từ đơn gia BQCK1 - Nhập đơn gia bằng tay  
journal_memo| String| x| Diễn giải  
Thong tin hoa đơn (pu_invoice)| | x|   
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
reftype| Int?| x| Loại chứng từ:3403: Hoa đơn hang ban bị trả lại  
refdate| Datetime?| x| Ngay chứng từ (Chi tiền mặt/ Chứng từ ghi nợ)  
posted_date| Datetime?| x| Ngay hạch toan (Chi tiền mặt/ Chứng từ ghi nợ)  
inv_date| Datetime?| x| Ngay hoa đơn  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma nha cung cấp  
account_object_name| String| | Ten nha cung cấp/ khach hang/ can bộ  
account_object_address| String| | Địa chỉ người nhận  
inv_template_no| String| x| Mẫu số hoa đơn  
inv_series| String| x| Ký hiệu hoa đơn  
inv_no| String| x| Số hoa đơn  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

## 

  2. ## Chứng từ mua hang



  1. ### Mua hang nhập kho



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach in_inward sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - in_inward


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 18  
org_refid| String| x| ID của chứng từ dữ liệu gốc  
org_reftype| Int?| | Loại chứng từ gốc  
org_refno| String| x| Số chứng từ gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
reftype| Int?| x| Loại chứng từ :302: Mua hang trong nước nhập kho chưa thanh toan307: Mua hang trong nước nhập kho - Tiền mặt308: Mua hang trong nước nhập kho - Ủy nhiệm chi309: Mua hang trong nước nhập kho - Chuyển khoản310: Mua hang trong nước nhập kho - Sec tiền mặt312: Mua hang trong nước khong qua kho chưa thanh toan313: Mua hang trong nước khong qua kho - Tiền mặt314: Mua hang trong nước khong qua kho - Ủy nhiệm chi315: Mua hang trong nước khong qua kho - Chuyển khoản316: Mua hang trong nước khong qua kho - Sec tiền mặt318: Mua hang nhập khẩu nhập kho chưa thanh toan319: Mua hang nhập khẩu nhập kho - Tiền mặt320: Mua hang nhập khẩu nhập kho - Ủy nhiệm chi321: Mua hang nhập khẩu nhập kho - Chuyển khoản322: Mua hang nhập khẩu nhập kho - Sec tiền mặt324: Mua hang nhập khẩu khong qua kho chưa thanh toan325: Mua hang nhập khẩu khong qua kho - Tiền mặt326: Mua hang nhập khẩu khong qua kho - Ủy nhiệm chi327: Mua hang nhập khẩu khong qua kho - Chuyển khoản328: Mua hang nhập khẩu khong qua kho - Sec tiền mặt  
reftype_name| String| | Ten loại chứng từ  
refno| String| | Số chứng từ  
refno_finance| String| | Số chứng từ Sổ tai chinh  
caba_refno_finance| String| | Số chứng từ sec  
posted_date| DateTime?| x| Ngay hạch toan  
refdate| DateTime?| x| Ngay chứng từ  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
in_reforder| DateTime?| | Ngay hạch toan  
in_refdate| DateTime?| | Chưa co  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma nha cung cấp  
account_object_address| String| | Địa chỉ nha cung cấp  
account_object_contact_name| String| | Người giao hang  
discount_type| Int| | Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Số tiền tren tổng số hoa đơn  
discount_by_invoice_rate| Decimal| | Tỷ lệ chiết khấu theo % hoa đơn  
journal_memo| String| | Diễn giải  
caba_journal_memo| String| | Lý do chi/ Nội dung thanh toan  
currency_id| String| x| Loại tiền tệ  
exchange_rate| Decimal| x| Tỷ gia (mặc định la 1)  
due_time| Int| | Số ngay được nợ  
due_date| DateTime?| | Hạn thanh toan  
document_included| string| | Kem theo  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien mua hang  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
pu_invoice| pu_invoice| | Thong tin nhập kho  
Thong tin chi tiết (detail)| | |   
inventory_item_id| Guid?| x| ID hang hoa/ vật tư(lấy ở API get_dictionary với data_type = 2)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping được với danh mục  
inventory_item_code| String| x| Ma vật tư  
inventory_item_name| String| x| Ten vật tư  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
purchase_purpose_id| String| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
quantity| Decimal| x| Số lượng  
unit_price| Decimal| x| Đơn gia  
amount_oc| Decimal| x| Thanh tiền nguyen tệ  
amount| Decimal| x| Thanh tiền quy đổi  
import_charge_exchange_rate| Decimal| | Tỷ gia hải quan  
import_tax_rate_price| Decimal| | Gia tinh thuế NK = Gia FOB + Phi trước hải quan  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
vat_amount_oc| Decimal| | Tiền thuế nguyen tệ  
vat_amount| Decimal| | Tiền thuế quy đổi  
discount_rate| Decimal| | Tỷ lệ chiết khấu  
discount_amount_oc| Decimal| | Tiền chiết khấu nguyen tệ  
discount_amount| Decimal| | Tiền chiết khấu quy đổi  
fob_amount_oc| Decimal| | Gia FOB ngoại tệ  
fob_amount| Decimal| | Gia FOB  
inward_amount| Decimal| | Gia trị nhập kho/ Tổng gia trị HHDV (Mua hang ko qua kho)  
description| String| x| Ten hang  
vat_account| String| | TK thuế GTGT  
stock_id| Guid?| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_code| String| x| Ma kho hang  
debit_account| String| x| Tai khoản Nợ  
credit_account| String| x| Tai khoản Co  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh chinh  
inventory_resale_type_id| Int| x| Hang hoa giữ hộ/ ban hộ  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
| String| | ID cong trinh\- co thể chỉ cần dung project_work_code để mapping với danh mục  
| String| | Ma cong trinh  
| String| | Ten cong trinh  
Thong tin nhập kho (pu_invoice)| | | Thong tin hoa đơn  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma nha cung cấp  
account_object_name| String| | Ten nha cung cấp/ khach hang/ can bộ  
account_object_address| String| | Địa chỉ người nhận  
account_object_tax_code| String| | Ma số thuế người nhận  
refdate| Datetime| x| Ngay chứng từ (Chi tiền mặt/ Chứng từ ghi nợ)  
posted_date| Datetime| x| Ngay hạch toan (Chi tiền mặt/ Chứng từ ghi nợ)  
inv_date| Datetime| x| Ngay hoa đơn  
reftype| Int| x| Loại chứng từ3400: Nhận hoa đơn mua hang hoa  
include_invoice| Int| x| Co đinh kem hoa đơn khong?0: Khong kem hoa đơn;1: Nhận kem hoa đơn;2: Khong co hoa đơn  
inv_template_no| String| x| Mẫu số hoa đơn  
inv_series| String| x| Ký hiệu hoa đơn  
inv_no| String| x| Số hoa đơn  
total_turnover_amount| Decimal| | Tổng tiền thanh toan quy đổi  
total_turnover_amount_oc| Decimal| | Tổng tiền thanh toan nguyen tệ  
total_vat_amount| Decimal| | Tổng tiền thuế quy đổi  
total_vat_amount_oc| Decimal| | Tổng tiền thuế nguyen tệ  
exchange_rate| Decimal| | Tỷ gia (mặc định la 1)  
is_paid| Bool| | Đanh dấu thanh toan đủ  
refno_finance| String| | Số chứng từ sổ tai chinh (Phiếu chi/Chứng từ ghi nợ)  
currency_id| String| | Đồng tiền thanh toan  
inv_link_code| String| | Ma tra cứu hoa đơn  
inv_link| String| | Đường dẫn tra cứu  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  2. ### Mua dịch vụ



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach pu_service sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - pu_service


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int?| x| 17  
org_refid| String| x| ID của chứng từ dữ liệu gốc  
org_reftype| Int?| | Loại chứng từ gốc  
org_refno| String| x| Số chứng từ gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
reftype| Int?| x| Loại chứng từ :330: Chứng từ mua dịch vụ chưa thanh toan331: Chứng từ mua dịch vụ \- Tiền mặt332: Chứng từ mua dịch vụ \- Ủy nhiệm chi333: Chứng từ mua dịch vụ \- Chuyển khoản334: Chứng từ mua dịch vụ \- Sec tiền mặt  
reftype_name| String| | Ten loại chứng từ  
refno| String| | Số chứng từ  
refno_finance| String| | Số chứng từ Sổ tai chinh  
account_object_address| String| | Địa chỉ người nhận  
account_object_bank_account| String| | Tai khoản của nha cung cấp  
account_object_bank_name| String| | Ten ngan hang của nha cung cấp  
account_object_code| String| | Ma nha cung cấp  
account_object_contactname| String| | Người nhận/ Người lĩnh tiền  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten nha cung cấp  
bank_account_id| Guid?| | Tai khoản ngan hang của đơn vị trả tiền  
bank_account_number| String| | Số tai khoản ngan hang của đơn vị trả tiền  
bank_name| String| | Ten ngan hang đơn vị trả tiền: chỉ sử dụng cho chứng từ chi tiền gửi  
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
created_by| String| | Người tạo  
created_date| DateTime?| | Ngay tạo  
currency_id| String| | Loại tiền  
discount_type| Int| | Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Số tiền tren tổng số hoa đơn  
discount_by_invoice_rate| Decimal| | Tỷ lệ chiết khấu theo % hoa đơn  
due_date| DateTime?| | Ngay thanh toan  
due_time| Int?| | Hạn thanh toan (bao nhieu ngay)  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
employee_code| String| | Ma nhan vien  
exchange_rate| Decimal| | Tỉ gia hối đoai  
include_invoice| Int?| x| Co đinh kem hoa đơn khong?0: Khong kem hoa đơn;1: Nhận kem hoa đơn;2: Khong co hoa đơn  
is_freight_service| Bool?| | La chi phi mua hang  
is_paid| Bool?| | Đa thanh toan đủ. Với Chưa thanh toan, khi trả hết tiền thi cập nhật = 1  
journal_memo| String| | Lý do chi/ Nội dung thanh toan  
modified_by| String| | Người chỉnh sửa  
modified_date| DateTime?| | Ngay chỉnh sửa  
posted_date| DateTime?| | Ngay hạch toan (Chi tiền mặt/ Chứng từ ghi nợ)  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
account_object_code| String| | Ma đối tượng  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten đối tượng  
amount| Decimal| x| Thanh tiền quy đổi  
amount_oc| Decimal| x| Thanh tiền nguyen tệ  
credit_account| String| x| Tai khoản co  
debit_account| String| x| Tai khoản nợ  
description| String| x| Ten hang  
discount_amount| Decimal| | Tiền chiết khấu quy đổi  
discount_amount_oc| Decimal| | Tiền chiết khấu nguyen tệ  
discount_rate| Decimal| | Tỷ lệ chiết khấu  
inv_date| DateTime?| | Ngay hoa đơn  
inv_no| String| | Số hoa đơn  
inv_series| String| | Ký hiệu hoa đơn  
inv_template_no| String| | Loại hoa đơn  
is_description| Bool?| | La dong diễn giải  
inventory_item_code| String| x| Ma hang hoa dịch vụ  
inventory_item_id| Guid?| x| ID hang hoa/ vật tư(lấy ở API get_dictionary với data_type = 2)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping được với danh mục  
inventory_item_name| String| x| Ten hang hoa dịch vụ  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
purchase_purpose_id| String| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
quantity| Decimal| x| Số lượng  
sort_order| Int?| x| Thứ tự hiển thị  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia  
vat_account| String| | Tai khoản thuế  
vat_amount| Decimal| | Tiền thuế quy đổi  
vat_amount_oc| Decimal| | Tiền thuế nguyen tệ  
vat_description| String| | Diễn giải thuế  
vat_rate| Decimal| | Thuế suất:0 - 0%5 - 5%8 - 8%10 - 10%-1 - KCT-2 - KKKNT-3 - KHAC  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
fob_amount| Decimal| | Gia FOB quy đổi  
fob_amount_oc| Decimal| | Gia FOB nguyen tệ  
import_tax_account| String| | TK thuế nhập khẩu  
import_tax_amount| Decimal| | Tiền thuế nhập khẩu quy đổi  
import_tax_amount_oc| Decimal| | Tiền thuế nhập khẩu nguyen tệ  
import_tax_rate| Decimal| | % thuế nhập khẩu  
import_tax_rate_price| Decimal| | Gia tinh thuế NK quy đổi = Gia FOB + Phi trước hải quan  
import_tax_rate_price_origin| Decimal| | Gia tinh thuế NK nguyen tệ  
import_charge_amount| Decimal| | Phi trước hải quan  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  3. ### Đơn mua hang



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach pu_invoice sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - pu_invoice


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 21  
org_refid| Guid| x| Chứng từ tren dữ liệu gốc  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype| Int| | Ký hiệu loại chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_id| giud| x| ID NCC (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| x| Ma NCC  
account_object_name| String| x| Ten NCC  
account_object_address| String| | Địa chỉ NCC  
account_object_tax_code| String| | Ma số thuế NCC  
branch_id| Guid| | Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
contact_name| String| | Người lien hệ  
currency_id| String| | Loại tiền  
created_by| String| | Người tạo  
created_date| DateTime?| | Ngay tạo  
discount_rate_voucher| Decimal| x| Tỷ lệ/ Tiền chiết khấu theo mặt hang/ tổng chứng từ (Default = 0)  
discount_type| Int| x| Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Số tiền tren tổng số hoa đơn  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_code| String| | Ma nhan vien  
employee_name| String| | Ten nhan vien  
exchange_rate| Decimal| | Tỷ gia hối đoai  
journal_memo| String| | Ghi chu  
receive_address| String| | Địa chỉ nhận hang  
receive_date| DateTime| | Ngay nhận hang  
other_term| String| | Điều khoản khac  
refdate| DateTime| x| Ngay đơn hang  
refno| String| | Số đơn hang  
reftype| Int| x| Loại chứng từ301: Đơn mua hang  
status| Int| x| Tinh trạng đơn hang:0: Chưa thực hiện1: Đang thực hiện2: Hoan thanh3: Đa hủy bỏ(Default = 0)  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
amount| Decimal| x| Tổng tiền thanh toan quy đổi (Default = 0)  
amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ (Default = 0)  
description| String| x| Mo tả ten hang  
discount_amount| Decimal| | Tổng tiền chiết khấu quy đổi (Default = 0)  
discount_amount_oc| Decimal| | Tổng tiền chiết khấu nguyen tệ (Default = 0)  
discount_rate| Decimal| x| Tỷ lệ/ Tiền chiết khấu (Default = 0)  
exchange_rate_operator| String| x| Toan tử quy đổi  
is_description| Bool| x| La diễn giải  
inventory_item_code| String| x| Ma hang  
inventory_item_id| Guid| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten hang  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh (Default = 1)  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh (Default = 0)  
main_unit_id| Guid| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_unit_price| Decimal| x| Đơn gia theo đơn vị chinh tinh (Default = 0)  
quantity| Decimal| x| Số lượng (Default = 0)  
sort_order| Int| x| Thứ tự sắp xếp (Default = 1)  
stock_code| String| | Ma kho hang  
stock_id| Guid| | ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_name| String| | Ten kho hang  
unit_id| Guid| | ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| | Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia theo đơn vị tinh (Default = 0)  
unit_price_after_tax| Decimal| | Đơn gia theo đơn vị tinh sau thuế (Default = 0)  
vat_amount| Decimal| | Tồng tiền thuế quy đổi (Default = 0)  
vat_amount_oc| Decimal| | Tổng tiền thuế nguyen tệ (Default = 0)  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  4. ### Giảm gia hang mua



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach pu_discount sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - pu_discount


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 14  
org_refid| String| x| ID của chứng từ dữ liệu gốc  
org_reftype| Int?| | Loại chứng từ gốc3040: Hang mua giảm gia \- Giảm trừ cong nợ3041: Hang mua giảm gia \- Tiền mặt3042: Hang mua giảm gia \- Giảm trừ cong nợ \- qua kho3043: Hang mua giảm gia \- Tiền mặt - qua kho  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
reftype| Int?| x| Loại chứng từ3040: Hang mua giảm gia \- Giảm trừ cong nợ3041: Hang mua giảm gia \- Tiền mặt3042: Hang mua giảm gia \- Giảm trừ cong nợ \- qua kho3043: Hang mua giảm gia \- Tiền mặt - qua kho  
reftype_name| String| | Ten loại chứng từ  
refno_finance| String| | Số chứng từ Sổ tai chinh  
posted_date| DateTime?| x| Ngay hạch toan  
refdate| DateTime?| x| Ngay chứng từ  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
in_reforder| DateTime?| | Ngay hạch toan  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma đối tượng  
account_object_tax_code| String| | Ma số thuế  
account_object_name| String| | Ten đối tượng  
exchange_rate| Decimal| | Tỷ gia Mặc định la 1  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ma nhan vien  
is_value_decrement_from_stock| Bool?| | Giảm gia trị hang nhập kho  
payer| String| | Người nộp  
payer_address| String| | Địa chỉ người nộp  
journal_memo| String| | Diễn giải  
currency_id| String| x| Loại tiền tệ. Mặc định la VND  
is_posted_finance| Bool?| | Trạng thai  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Dong hang chi tiết  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
amount| Decimal| x| Thanh tiền quy đổi  
amount_oc| Decimal| x| Thanh tiền  
bank_account_id| Guid?| | ID tai khoản ngan hang  
bank_account_number| String| | Số tai khoản ngan hang  
bank_name| String| | Ten chi nhanh ngan hang  
credit_account| String| x| TK Co  
debit_account| String| x| TK Nợ  
description| String| x| Ten hang  
discount_amount| Decimal| | Tiền chiết khấu quy đổi  
discount_amount_oc| Decimal| | Tiền chiết khấu  
discount_rate| Decimal| | Tỷ lệ chiết khấu  
exchange_rate_operator| String| x| Toan tử quy đổi *=nhan; / =chia (mặc định k truyền la nhan)  
is_description| Bool?| | La dong diễn giải  
inventory_item_code| String| x| ID vật tư/hang hoa  
inventory_item_id| Guid?| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten hang tren danh mục  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_resale_type_id| Int?| x| Hang hoa ký gửi, ban hộ 1: Hang hoa giữ hộ, gia cong 2: Hang hoa ban hộ, ký gửii  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_unit_price| Decimal| x| Đơn gia theo đơn vị chinh (Sổ tai chinh)  
purchase_purpose_id| String| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
quantity| Decimal| x| Số lượng  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
stock_code| String| x| ID kho  
stock_id| Guid?| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia  
vat_account| String| | Tai khoản thuế  
vat_amount| Decimal| | Tiền thuế quy đổi  
vat_amount_oc| Decimal| | Tiền thuế  
vat_description| String| | Diễn giải thuế  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
| String| | ID cong trinh\- co thể chỉ cần dung project_work_code để mapping với danh mục  
| String| | Ma cong trinh  
| String| | Ten cong trinh  
| | |   
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
account_object_id| Guid?| x| ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
reftype| Int?| x| Loại chứng từ3402: Hoa đơn giảm gia hang mua  
refdate| Datetime?| x| Ngay chứng từ (Chi tiền mặt/ Chứng từ ghi nợ)  
posted_date| Datetime?| x| Ngay hạch toan (Chi tiền mặt/ Chứng từ ghi nợ)  
inv_date| Datetime?| x| Ngay hoa đơn  
account_object_name| String| x| Ten nha cung cấp/ khach hang/ can bộ  
account_object_address| String| | Địa chỉ người nhận  
include_invoice| Int?| | Co đinh kem hoa đơn khong?0: Khong kem hoa đơn;1: Nhận kem hoa đơn;2: Khong co hoa đơn  
inv_template_no| String| | Mẫu số hoa đơn  
inv_series| String| | Ký hiệu hoa đơn  
inv_no| String| | Số hoa đơn  
account_object_code| String| | Ma nha cung cấp  
refno_finance| String| x| Số chứng từ  
exchange_rate| Decimal| x| Tỷ gia (mặc định la 1)  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  5. ### Trả lại hang mua



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach pu_return sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - pu_return


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int?| x| 16  
org_refid| String| x| ID của chứng từ dữ liệu gốc  
org_reftype| Int?| | Loại chứng từ gốc  
org_refno| String| x| Số chứng từ gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_code| String| x| Ma đối tượng  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten đối tượng  
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
ca_refno_finance| String| | Số chứng từ sổ tai chinh (Chi tiền mặt)  
created_by| String| | Người tạo  
created_date| DateTime?| | Ngay tạo  
currency_id| String| | Loại tiền  
employee_code| String| | Ma nhan vien mua hang  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien mua hang  
exchange_rate| Int?| | Tỉ gia hối đoai  
in_reforder| DateTime?| | Ngay xuất kho  
is_invoice_exported| Bool?| | Đa xuất hoa đơn  
is_posted_finance| Bool?| | Trạng thai ghi sổ Sổ tai chinh  
journal_memo| String| | Lý do xuất (Phiếu xuất)/ Diễn giải (Chứng từ ghi nợ)  
modified_by| String| | Người chỉnh sửa  
modified_date| DateTime?| | Ngay chỉnh sửa  
payer| String| | Người nộp  
payer_address| String| | Địa chỉ người nộp, địa chỉ ben tab Thu tiền mặt  
posted_date| DateTime?| x| Ngay hạch toan (Phiếu xuất/ Chứng từ ghi nợ)  
receiver| String| | Người nhận hang (Phiếu xuất)  
receiver_address| String| | Địa chỉ người nhận hang, nha cung cấp  
refdate| DateTime?| x| Ngay chứng từ (Phiếu xuất/ Chứng từ ghi nợ)  
refno_finance| String| | Số chứng từ sổ tai chinh (Phiếu xuất/ Chứng từ ghi nợ)  
reftype| Int?| | Loại chứng từ3030: Hang mua trả lại - Giảm trừ cong nợ3031: Hang mua trả lại - Tiền mặt3032: Hang mua trả lại - Giảm trừ cong nợ \- Khong qua kho3033: Hang mua trả lại - Tiền mặt - Khong qua kho  
reftype_name| String| | Ten loại chứng từ  
ca_document_included| String| | Kem theo chứng từ gốc Thu tiền mặt  
out_document_included| String| | Kem theo chứng từ gốc phiếu xuất  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
sa_invoice| sa_invoice| | Thong tin hoa đơn  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
amount| Decimal| x| Thanh tiền quy đổi  
amount_oc| Decimal| x| Thanh tiền  
bank_account_id| Guid?| | ID tai khoản ngan hang  
bank_account_number| String| | Số tai khoản ngan hang  
bank_name| String| | Ten chi nhanh ngan hang  
credit_account| String| x| TK Co  
debit_account| String| x| TK Nợ  
description| String| x| Ten hang  
discount_amount| Decimal| | Tiền chiết khấu quy đổi  
discount_amount_oc| Decimal| | Tiền chiết khấu  
discount_rate| Decimal| | Tỷ lệ chiết khấu  
exchange_rate_operator| String| x| Toan tử quy đổi *=nhan; / =chia (mặc định k truyền la nhan)  
is_description| Bool?| | La dong diễn giải  
inventory_item_code| String| x| ID vật tư/hang hoa  
inventory_item_id| Guid?| x| ID hang hoa/ Vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten hang tren danh mục  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_resale_type_id| Int?| x| Hang hoa ký gửi, ban hộ 1: Hang hoa giữ hộ, gia cong 2: Hang hoa ban hộ, ký gửii  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_unit_price| Decimal| x| Đơn gia theo đơn vị chinh (Sổ tai chinh)  
purchase_purpose_id| String| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
quantity| Decimal| x| Số lượng  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
stock_code| String| x| ID kho  
stock_id| Guid?| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia  
vat_account| String| | Tai khoản thuế  
vat_amount| Decimal| | Tiền thuế quy đổi  
vat_amount_oc| Decimal| | Tiền thuế  
vat_description| String| | Diễn giải thuế  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
| String| | ID cong trinh\- co thể chỉ cần dung project_work_code để mapping với danh mục  
| String| | Ma cong trinh  
| String| | Ten cong trinh  
Thong tin hoa đơn (sa_invoice)| | |   
account_object_address| String| | Địa chỉ  
account_object_bank_account| String| | Tai khoản của khach hang  
account_object_bank_name| String| | Ten ngan hang  
account_object_code| String| | Ma khach hang  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten khach hang  
account_object_tax_code| String| | Ma số thuế khach hang  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
buyer| String| | Người mua hang  
currency_id| String| | Loại tiền  
discount_rate_voucher| Decimal| | Tỷ lệ chiết khấu theo mặt hang  
discount_type| Int| | Loại chiết khấu:0: Khong chiết khấu1: Theo mặt hang2: Theo % hoa đơn3: Số tiền tren tổng số hoa đơn  
employee_code| String| | Ma nhan vien ban hang  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
exchange_rate| Decimal| | Tỷ gia hối đoai  
inv_date| Datetime| x| Ngay hoa đơn  
inv_no| String| x| Số hoa đơn (bắt buộc nếu đơn vị xuất hoa đơn trước)  
inv_series| String| x| Ký hiệu hoa đơn (bắt buộc nếu đơn vị xuất hoa đơn trước)  
inv_template_no| String| x| Mẫu số hd (bắt buộc nếu đơn vị xuất hoa đơn trước)  
inv_type_id| Int| x| Loại hoa đơn:0: Nhập tay1.Hoa đơn gia trị gia tăng;2.Hoa đơn ban hang;3.Phiếu xuất kho kiem vận chuyển hang hoa nội bộ;4.Phiếu xuất kho gửi ban hang đại lý;5.Hoa đơn xuất khẩu;6.Hoa đơn ban hang (danh cho tổ chức, ca nhan trong khu phi thuế quan)  
is_paid| Bool| | Đa thanh toan dủ  
is_posted| Bool| | Đa hạch toan  
is_posted_last_year| Bool| | Đa hạch toan năm trước  
payment_method| String| | Hinh thức thanh toan  
reftype| Int| x| Loại chứng từ3564: Hoa đơn trả lại hang mua  
reftype_name| String| | Ten loại chứng từ  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

## 

  3. ## Chứng từ khac



  1. ### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach gl_voucher sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. ### Mo tả đối tượng - gl_voucher


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 6  
detail| Object| x| Chi tiết chứng từ  
account_object_code| String| x| Ma đối tượng  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten đối tượng  
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
created_by| String| | Người tạo  
created_date| DateTime?| | Ngay tạo  
credit_account| String| | TK Co/ Tai khoản xử lý lai khi đanh gia ngoại tệ cuối năm  
cross_entry_date| DateTime?| | Ngay đối trừ  
custom_field1| String| | Trường mở rộng 1  
custom_field2| String| | Trường mở rộng 2  
custom_field3| String| | Trường mở rộng 3  
custom_field4| String| | Trường mở rộng 4  
custom_field5| String| | Trường mở rộng 5  
custom_field6| String| | Trường mở rộng 6  
custom_field7| String| | Trường mở rộng 7  
custom_field8| String| | Trường mở rộng 8  
custom_field9| String| | Trường mở rộng 9  
custom_field10| String| | Trường mở rộng 10  
currency_id| String| | Loại tiền  
debit_account| String| | TK Nợ/ Tai khoản xử lý lỗ khi đanh gia ngoại tệ cuối năm  
deduction_amount| Decimal| | Số thuế GTGT đầu vao được khấu trừ  
deduction_amount_last_period| Decimal| | Thuế GTGT đầu vao được khấu trừ từ kỳ trước chuyển sang  
deduction_amount_this_period| Decimal| | Thuế GTGT đầu vao được khấu trừ của kỳ nay  
dept_status| Int?| | Tinh trạng đoi nợ:0: nợ binh thường;1: Nợ kho đoi;2: Nợ khong thể đoi  
due_date| DateTime?| | Hạn thanh toan  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
exchange_rate| Decimal| | Tỉ gia hối đoai  
journal_memo| String| | Diễn giải/ Lý do  
modified_by| String| | Người sửa  
modified_date| DateTime?| | Ngay sửa  
month| Int?| | Thang tinh Tỷ gia xuất quỹ  
output_amount| Decimal| | Số thuế GTGT đầu ra dung để hiển thị tren chứng từ khấu trừ thuế  
posted_date| DateTime?| x| Ngay hạch toan  
refdate| DateTime?| x| Ngay chứng từ  
refno_finance| String| | Số chứng từ Sổ tai chinh  
reforder| long| | Số thứ tự chứng từ nhập vao database  
reftype| Int?| x| Loại chứng từ4010: Chứng từ nghiệp vụ khac  
reftype_name| String| | Ten loại chứng từ  
total_amount| Decimal| | Tổng số tiền quy đổi  
total_amount_oc| Decimal| | Tổng số tiền  
gl_voucher_type| Int?| x| 0: Khac1: Hạch toan thuế TNDN phải nộp2: Vay ngan hang chuyển trả cho nha cung cấp  
year| Int?| | Năm tinh Tỷ gia xuất quỹ  
org_refid| Guid| x| Chứng từ tren dữ liệu gốc (trường bắt buộc)  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype| Int| | Ký hiệu loại chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
total_sale_amount_oc| Decimal| x| Tổng tiền hang nguyen tệ  
total_sale_amount| Decimal| x| Tổng tiền hang quy đổi  
total_amount_oc| Decimal| x| Tổng tiền thanh toan nguyen tệ  
total_amount| Decimal| x| Tổng tiền thanh toan quy đổi  
total_discount_amount_oc| Decimal| x| Chiết khấu nguyen tệ  
total_discount_amount| Decimal| x| Chiết khấu quy đổi  
total_vat_amount_oc| Decimal| x| Thuế GTGT nguyen tệ  
total_vat_amount| Decimal| x| Thuế GTGT quy đổi  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
account_object_code| String| | Ma đối tượng  
account_object_id| Guid?| | Đối tượng Nợ (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten đối tượng Nợ  
amount| Decimal| | Số tiền quy đổi/ Số chenh lệch tren Tỷ gia xuất quỹ  
amount_oc| Decimal| | Số tiền  
bank_account_id| Guid?| | ID tai khoản ngan hang  
bank_account_number| String| | Số tai khoản ngan hang  
bank_name| String| | Ten chi nhanh của tai khoản ngan hang  
cash_out_amount| Decimal| | Số tiền Quy đổi theo Tỷ gia xuất quỹ  
cash_out_amount_oc| Decimal| | Số tiền đa xuất quỹ  
cash_out_amount_org| Decimal| | Số tiền Quy đổi đa xuất quỹ (theo chứng từ gốc)  
cash_out_currency_id| String| | Loại tiền Tỷ gia xuất quỹ  
cash_out_exchange_rate| String| | Tỷ gia xuất quỹ binh quan  
credit_account| String| x| TK Co  
credit_account_object_code| String| | Ma đối tượng Co  
credit_account_object_id| Guid?| | ID đối tượng Co (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
credit_account_object_name| String| | Ten đối tượng Co  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
debit_account| String| x| TK Nợ  
debit_bank_name| String| | Ten ngan hang của đối tượng Nợ  
debit_bank_account| String| | Số TK ngan hang của đối tượng Nợ  
description| String| | Diễn giải  
employee_code| String| | Ma nhan vien  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ten nhan vien  
inv_date| DateTime?| | Ngay hoa đơn  
inv_no| String| | Số hoa đơn  
inv_series| String| | Ký hiệu hoa đơn  
inv_template_no| String| | Mẫu số hoa đơn  
is_have_invoice| Bool?| | Co hoa đơn  
is_list_on_tax_declaration| Bool?| | Ke len tờ khai  
not_include_invoice| Bool?| | Khong co hoa đơn  
purchase_purpose_code| String| | Ma nhom hang hoa dịch vụ  
purchase_purpose_id| String| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
ta_career_group_id| Guid?| | Nhom nganh nghề: dung cho TT tren doanh thu  
tax_type| Int?| | Loại thuế:1: Tăng thuế đầu ra,2: Giảm thuế đầu ra,3: Tăng thuế đầu vao,4: Giảm thuế đầu vao  
un_resonable_cost| Bool?| | Chi phi khong hợp lý  
vat_account| String| | TK thuế GTGT  
vat_amount| Decimal| | Tiền thuế GTGT quy đổi  
vat_amount_oc| Decimal| | Tiền thuế GTGT  
vat_description| String| | Diễn giải thuế  
vat_rate| Decimal| | Thuế suất:0%: 05%: 58%: 810%: 10KCT: -1KKKNT: -2KHAC: -3  
other_vat_rate| Decimal| | Thuế suất khac (bắt buộc phải truyền khi vat_rate = -3)  
  
  3. ### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

## 

  4. ## Phiếu thu



  1. ### Thu tiền mặt



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach ca_receipt sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - ca_receipt


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 5  
org_refid| Guid| x| Chứng từ tren dữ liệu gốc (trường bắt buộc)  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype| Int| | Ký hiệu loại chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma đối tượng  
account_object_name| String| | Ten người nộp tiền/ kho bạc  
account_object_address| String| | Điạ chỉ người nộp tiền  
account_object_contact_name| String| | Ten người nộp tiền  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_code| String| | Ma nhan vien  
employee_name| String| | Ten nhan vien  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
reason_type_id| Int| | Lý do thu:Thu tiền khach hang: 14Rut tiền gửi nhập quỹ: 10Thu hoan ứng nhan vien: 12Khac: 13  
refno_finance| String| | Số chứng từ (trường hợp đơn vị muốn tự quản lý số chứng từ)  
reforder| long| | Số thứ tự chứng từ nhập vao database  
refdate| DateTime| x| Ngay chứng từ  
reftype| Int| x| Loại chứng từ của AMIS kế toan1010: Thu tiền mặt  
reftype_name| String| | Ten loại chứng từ  
posted_date| DateTime| x| Ten loại chứng từ  
exchange_rate| Decimal| | Tỷ gia (Default = 0)  
total_amount_oc| Decimal| | Tổng tiền nguyen tệ (Default = 0)  
total_amount| Decimal| | Tổng tiền quy đổi (Default = 0)  
journal_memo| String| | Diễn giải lý do thu  
currency_id| String| | Loại tiền  
document_included| Int| | Số chứng từ kem theo  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten TK ngan hang  
account_object_id| Guid| | ID đối tượng (trường hợp tai khoản bắt buộc phải quản lý theo đối tượng thi khong được bỏ trống trường nay)(lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| Guid| | Ma đối tượng  
sort_order| Int| x| Thứ tự sắp xếp  
business_type| Int| | Nghiệp vụ:0 - Chiết khấu thương mại (ban hang)1 - Giảm gia hang ban2 - Trả lại hang ban  
bank_account_id| Guid| | ID TK ngan hang (trường hợp tai khoản bắt buộc phải quản lý theo ngan hang thi khong được bỏ trống trường nay)  
bank_account_number| String| | Số tai khoản ngan hang  
bank_name| String| | Ten chi nhanh ngan hang  
amount_oc| Decimal| x| Số tiền nguyen tệ (Default = 0)  
amount| Decimal| x| Số tiền quy đổi (Default = 0)  
description| String| | Diễn giải  
debit_account| String| x| Tai khoản nợ  
credit_account| String| x| Tai khoản co  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

### 

  2. ### Thu tiền gửi



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach ba_deposit sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - ba_deposit


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 1  
org_refid| Guid| x| Chứng từ tren dữ liệu gốc  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype| Int| | Ký hiệu loại chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_address| String| | địa chỉ người nộp tiền  
account_object_id| Guid| | ID người nộp tiền(lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | ten người nộp tiền  
account_object_bank_account| String| | số TK ngan hang  
account_object_bank_account_name| String| | ten TK ngan hang  
bank_account_id| Guid| | ID tai khoản ngan hang nhận tiền  
bank_account_number| String| | số TK ngan hang nhận tiền  
bank_name| String| | ten TK ngan hang  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
employee_code| String| | Ma nhan vien  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | ten nhan vien  
journal_memo| String| | diễn giải lý do thu  
posted_date| DateTime| x| ngay hạch toan  
reason_type_id| Int| x| Lý do thu:Thu tiền khach hang (khong theo hoa đơn) 29,Thu tiền vay qua ngan hang 30,Thu lai đầu tư tai chinh 31,Thu hoan ứng nhan vien 32,Thu hoan thuế GTGT 33,Thu Khac 34  
reason_type_name| String| | Ten lý do thu  
refno_finance| String| | Số chứng từ (trường hợp đơn vị muốn tự quản lý số chứng từ)  
refdate| DateTime| x| Ngay chứng từ  
reforder| long| | Số thứ tự chứng từ nhập vao database  
reftype| Int| x| Loại chứng từ (lấy từ bảng RefType)1500: Thu tiền gửi  
currency_id| String| | loại tiền  
exchange_rate| Decimal| x| Tỷ gia hối đoai  
total_amount| Decimal| x| tổng tiền quy đổi  
total_amount_oc| Decimal| x| tổng tiền nguyen tệ  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
account_object_code| String| | ma đối tượng  
account_object_id| Guid| | ID đối tượng (bắt buộc đối với trường hợp tai khoản quản lý theo đối tượng)(lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
amount| Decimal| x| tổng tiền quy đổi (Default = 0)  
amount_oc| Decimal| x| tổng tiền nguyen tệ (Default = 0)  
credit_account| String| x| tai khoản co  
debit_account| String| x| tai khoản nợ  
description| String| x| diễn giải  
sort_order| Int| x| thứ tự sắp xếp dong chi tiết  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

## 

  5. ## Phiếu chi



  1. ### Chi tiền mặt



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach ca_payment sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - ca_payment


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 4  
org_refid| Guid| x| Chứng từ tren dữ liệu gốc (trường bắt buộc)  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype| Int| | Ký hiệu loại chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma đối tượng  
account_object_name| String| | Ten người nộp tiền/ kho bạc  
account_object_address| String| | Điạ chỉ người nộp tiền  
account_object_contact_name| String| | Ten người lĩnh tiền  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_code| String| | Ma nhan vien  
employee_name| String| | Ten nhan vien  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
reason_type_id| Int| x| Lý do chi:24 - Trả tiền nha cung cấp21 - Tạm ứng cho nhan vien25 - Chi mua ngoai co hoa đơn22 - Gửi tiền vao ngan hang23 - Chi khac  
refno_finance| String| | Số chứng từ (trường hợp đơn vị muốn tự quản lý số chứng từ)  
reforder| long| | Số thứ tự chứng từ nhập vao database  
refdate| DateTime| x| Ngay chứng từ  
reftype| Int| x| Loại chứng từ của AMIS kế toan1020: Chi tiền mặt  
posted_date| DateTime| x| Ngay hạch toan  
exchange_rate| Decimal| x| Tỷ gia (Default = 1)  
total_amount_oc| Decimal| x| Tổng tiền nguyen tệ (Default = 0)  
total_amount| Decimal| x| Tổng tiền quy đổi (Default = 0)  
journal_memo| String| | Diễn giải lý do thu  
currency_id| String| | Loại tiền  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten TK ngan hang  
account_object_id| Guid| | ID đối tượng (bắt buộc đối với trường hợp tai khoản quản lý theo đối tượng)(lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma đối tượng  
account_object_name| String| | Ten đối tượng  
sort_order| Int| x| Thứ tự sắp xếp  
bank_account_id| Guid| | ID TK ngan hang (bắt buộc đối với trường hợp tai khoản quản lý theo tai khoản ngan hang)  
bank_account_number| String| | Số TK  
bank_name| String| | Ten chi nhanh TK ngan hang  
amount_oc| Decimal| x| Số tiền nguyen tệ (Default = 0)  
amount| Decimal| x| Số tiền quy đổi (Default = 0)  
vat_amount| Decimal| | Tổng tiền thuế quy đổi (Default = 0)  
vat_amount_oc| Decimal| | Tổng tiền thuế nguyen tệ (Default = 0)  
vat_rate| Decimal| | Thuế suất  
vat_description| String| | Diễn giải thuế  
vat_account| String| | Tai khoản thuế  
description| String| | Diễn giải  
debit_account| String| x| Tai khoản nợ  
credit_account| String| x| Tai khoản co  
purchase_purpose_code| String| | Ma HHDV mua vao  
purchase_purpose_id| Object| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  2. ### Chi tiền gửi



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach ba_withdraw sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - ba_withdraw


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 3  
org_refid| Guid| x| Chứng từ tren dữ liệu gốc  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype| Int| | Ký hiệu loại chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
account_object_address| String| | địa chỉ người nộp tiền  
account_object_code| String| | ma đối tượng  
account_object_id| Guid| | ID người nộp tiền (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | ten người nộp tiền  
account_object_bank_account| String| | số TK ngan hang  
account_object_bank_account_name| String| | ten TK ngan hang  
bank_account_id| Guid| | ID tai khoản ngan hang nhận tiền  
bank_account_number| String| | số TK ngan hang nhận tiền  
bank_name| String| | ten TK ngan hang  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
employee_code| String| | Ma nhan vien  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | ten nhan vien  
journal_memo| String| | diễn giải lý do thu  
posted_date| DateTime| x| ngay hạch toan  
reason_type_id| Int| x| Lý do chiTrả cac khoản vay: 40Trả lương nhan vien: 41Tạm ứng cho nhan vien: 42Trả tiền nha cung cấp: 44 (k co hoa đơn)Chi khac: 43Chi mua ngoai co hoa đơn: 45  
reason_type_name| String| | Ten lý do thu  
refno_finance| String| | Số chứng từ  
reforder| long| | Số thứ tự chứng từ nhập vao database  
refdate| DateTime| x| Ngay chứng từ  
reftype| Int| x| Loại chứng từ của AMIS kế toan1510: Ủy nhiệm chi1520: Sec tiền mặt1530: Sec chuyển khoản  
posted_date| DateTime| x| Ngay hạch toan  
exchange_rate| Decimal| x| Tỷ gia (Default = 1)  
total_amount_oc| Decimal| x| Tổng tiền nguyen tệ (Default = 0)  
total_amount| Decimal| x| Tổng tiền quy đổi (Default = 0)  
total_vat_amount| Decimal| | Thuế quy đổ  
total_vat_amount_oc| Decimal| | Thuế nguyen tệ  
journal_memo| String| | Diễn giải lý do thu  
currency_id| String| | Loại tiền  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten TK ngan hang  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma đối tượng  
sort_order| Int| x| Thứ tự sắp xếp  
amount_oc| Decimal| x| Số tiền nguyen tệ (Default = 0)  
amount| Decimal| x| Số tiền quy đổi (Default = 0)  
vat_amount| Decimal| | Tổng tiền thuế quy đổi (Default = 0)  
vat_amount_oc| Decimal| | Tổng tiền thuế nguyen tệ (Default = 0)  
vat_rate| Decimal| | Thuế suất  
vat_description| String| | Diễn giải thuế  
description| String| | Diễn giải  
debit_account| String| x| Tai khoản nợ  
credit_account| String| x| Tai khoản co  
purchase_purpose_code| String| | Ma HHDV mua vao  
purchase_purpose_id| Object| x| Ma nhom hang hoa dịch vụCần truyền purchase_purpose_id tương ứng của mỗi loại để tự động mapping tren hệ thống Amis Kế toan{"purchase_purpose_code": "1","purchase_purpose_id": "ed4bd91d-83ac-4a26-b4c1-4bce85faecb8","purchase_purpose_name": "Hang hoa, dịch vụ dung rieng cho SXKD chịu thuế GTGT va sử dụng cho cac hoạt động cung cấp hang hoa, dịch vụ khong ke khai, nộp thuế GTGT đủ điều kiện khấu thuế"},{"purchase_purpose_code": "2","purchase_purpose_id": "d1609311-93aa-41c3-9d24-020bb6d47af5","purchase_purpose_name": "Hang hoa, dịch vụ dung chung cho SXKD chịu thuế va khong chịu thuế đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "3","purchase_purpose_id": "dcf4c47b-dd5b-4e2b-a524-4dbf6f815339","purchase_purpose_name": "Hang hoa, dịch vụ dung cho dự an đầu tư đủ điều kiện khấu trừ thuế"},{"purchase_purpose_code": "4","purchase_purpose_id": "1145d797-1304-446a-8fe9-d8b94f4568e2","purchase_purpose_name": "Hang hoa, dịch vụ khong đủ điều kiện khấu trừ"},{"purchase_purpose_code": "5","purchase_purpose_id": "c1c27910-be49-470e-a9de-f32321b9d12e","purchase_purpose_name": "Hang hoa, dịch vụ khong phải tổng hợp tren tờ khai 01\/ GTGT"}  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

## 

  6. ## Kho



  1. ### Nhập kho



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach in_inward sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - in_inward


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 7  
org_refid| Guid| x| Id của chứng từ (ma định danh duy nhất).  
org_reftype| Int| | Loại chứng từ kế toan gốc  
org_refno| String| x| Số chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
reftype| Int| x| Loại chứng từ2010: Nhập kho thanh phẩm sản xuất2011: Nhập kho thanh phẩm lắp rap2012: Nhập kho thanh phẩm thao dỡ2013: Nhập kho từ hang ban trả lại2014: Nhập kho khac2015: Nhập kho từ kiểm ke2016: Nhập kho từ kiểm ke (Co điều chỉnh gia trị)2017: Nhập kho hang nhận gia cong  
reftype_name| String| | Ten loại chứng từ  
refdate| DateTime| x| Ngay phiếu nhập  
posted_date| DateTime| x| Ngay hạch toan  
account_object_address| String| | Địa chỉ đối tượng  
account_object_code| String| x| Ma đối tượng  
account_object_id| Guid| x| ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| x| Ten đối tượng  
branch_id| Guid| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
contact_name| String| | Người giao hang  
currency_id| String| | Loại tiền tệ  
employee_id| Guid| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ma nhan vien  
exchange_rate| Decimal| | Tỷ gia  
in_reforder| DateTime| | Ngay hạch toan  
inventory_posted_date| DateTime| | Ngay ghi sổ kho  
is_adjust_value| Bool| | Điều chỉnh gia trị1: Điều chỉnh gia trị0: La khong điều chỉnh gia trị  
is_return_with_inward| Bool| |   
journal_memo| String| | Diễn giải  
created_by| String| | Người tạo  
created_date| DateTime| | Thời gian tạo  
modified_by| String| | Người sửa  
modified_date| DateTime| | Thời gian sửa  
unit_price_method| Int| | Phương thức nhập/ tinh đơn gia nhập.0: Lấy từ gia xuất ban1: Nhập đơn gia bằng tay  
total_amount_finance| Decimal| | Tổng tiền theo sổ tai chinh  
total_amount_management| Decimal| | Tổng tiền theo sổ quản trị  
document_included| String| | Số chứng từ kem theo  
is_posted_finance| Bool| x| Đanh dấu ghi sổ tai chinh  
is_posted_management| Bool| x| Đanh dấu ghi sổ quản trị  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List <Object>| x| Chi tiết chứng từ  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
account_object_code| String| | Ma đối tượng  
account_object_id| Guid| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| | Ten đối tượng  
credit_account| String| x| Tai khoản Co  
debit_account| String| x| Tai khoản Nợ  
description| String| | Diễn giải/ Ten hang  
exchange_rate_operator| String| x| Toan tử quy đổi [*, / ] (nhan/ chia, mặc định la nhan)  
is_description| Bool| x| Đanh dấu la dong diễn giải  
inventory_item_code| String| x| Ma vật tư  
inventory_item_id| Guid| x| Ma hang/ Ma vật tư (Yeu cầu bắt buộc nếu Thong tin is_description = false)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten hang/ ten vật tư  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_resale_type_id| Int| x| Hang hoa giữ hộ/ ban hộ  
is_promotion| Bool| | La hang khuyến mại  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
quantity| Decimal| x| Số lượng  
sort_order| Int| | Thứ tự sắp xếp cac dong chi tiết  
stock_code| String| x| Ma kho  
stock_id| Guid| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_name| String| x| Ten kho  
unit_id| Guid| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price_finance| Decimal| | Đơn gia (Sổ tai chinh)  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
unit_price_finance| Decimal| | Đơn gia (Sổ tai chinh)  
unit_price_management| Decimal| | Đơn gia (Sổ quản trị)  
amount_finance| Decimal| | Thanh tiền  
amount_finance_oc| Decimal| | Thanh tiền (Sổ tai chinh)  
amount_management_oc| Decimal| | Thanh tiền (Sổ quản trị)  
main_unit_price_finance| Decimal| | Đơn gia theo đơn vị tinh chinh (Sổ tai chinh)  
main_unit_price_management| Decimal| | Đơn gia theo đơn vị tinh chinh (Sổ quản trị)  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

### 

  2. ### Xuất kho



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach in_outward sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - in_outward


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int?| x| 8  
org_refid| Guid?| x| Id của chứng từ (ma định danh duy nhất).  
org_reftype| Int?| | Loại chứng từ kế toan  
org_refno| String| | Số chứng từ tren dữ liệu gốc  
org_reftype_name| String| | Ten loại chứng từ tren dữ liệu gốc  
reforder| long?| | Số thứ tự nhập chứng từ  
reftype| Int?| x| Loại chứng từ2020: Xuất kho ban hang2021: Xuất hang cho chi nhanh khac2022: Xuất kho khac2023: Xuất kho sản xuất2024: Xuất kho lắp rap2025: Xuất kho thao dỡ2026: Xuất kho từ kiểm ke2027: Xuất kho từ kiểm ke (Co điều chỉnh gia trị)2030: Xuất kho kiem vận chuyển nội bộ2031: Xuất kho gửi ban đại lý2032: Xuất chuyển kho nội bộ  
reftype_name| String| | Ten loại chứng từ  
account_object_address| String| | Địa chỉ/ Bộ phận  
account_object_code| String| x| Ma đối tượng  
account_object_id| Guid?| x| ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_name| String| x| Ten đối tượng  
account_object_tax_code| String| | Ma số thuế  
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
contact_name| String| | Ten người nhận/ Bộ phận/ Của  
contract_code| String| | Hợp đồng số  
employee_code| String| | Ten nhan vien  
employee_id| Guid?| | Id Nhan vien (lấy ở API get_dictionary với data_type = 1 (is_employee = true))\- co thể chỉ sử dụng employee_code cũng co thể mapping được với danh mục  
employee_name| String| | Ma nhan vien  
from_stock_id| Guid?| | ID kho xuất (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
in_reforder| DateTime?| x| Ngay hạch toan  
inventory_posted_date| DateTime?| | Ngay ghi sổ kho  
is_branch_issued| Bool?| | Hoa đơn được cấp bởi chi nhanh  
is_invoice_replace| Bool?| | La hoa đơn thay thế  
is_sale_with_outward| Bool?| | Ban hang kiem phiếu xuất kho  
journal_memo| String| | Lý do xuất/ Về việc  
created_by| String| | Người tạo  
created_date| DateTime?| | Thời gian tạo  
modified_by| String| | Người sửa  
modified_date| DateTime?| | Thời gian sửa  
order_date| DateTime?| | Ngay lệnh điều động  
order_no| String| | Lệnh điều động số  
posted_date| DateTime?| x| Ngay hạch toan  
refdate| DateTime?| x| Ngay chứng từ  
revenue_status| Int?| | Tinh trạng ghi nhận doanh thu.0: Chưa lập1: Đa lập  
shipping_address| String| | Địa điểm giao  
to_stock_id| Guid?| | ID kho nhập (lấy ở API get_dictionary với data_type = 3) - co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
total_amount_finance| Decimal| | Tổng thanh tiền Sổ tai chinh  
total_amount_management| Decimal| | Tổng thanh tiền Sổ quản trị  
transport| String| | Phương tiện vận chuyển  
transporter_id| Guid?| | Người vận chuyển (danh mục nhan vien)  
transporter_name| String| | Ten người vận chuyển  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| x| Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| | Ma đối tượng  
account_object_name| String| | Ten đối tượng  
contact_name| String| | Ten người nhận/ Bộ phận/ Của  
amount_finance| Decimal| | Số tiền tren sổ tai chinh/ Tiền vốn  
amount_management| Decimal| | Số tiền tren sổ quản trị/ Tiền vốn  
credit_account| String| x| Tai khoản Co  
debit_account| String| x| Tai khoản Nợ  
description| String| x| Diễn giải  
exchange_rate_operator| String| x| Toan tử quy đổi *=nhan; / =chia (mặc định k truyền la nhan)  
is_description| Bool?| | La dong diễn giải  
inventory_item_code| String| x| Ma vật tư  
inventory_item_id| Guid?| x| Ma hang/ Ma vật tư (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten vật tư  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_resale_type_id| Int?| x| Hang hoa ký gửi, ban hộ1: Hang hoa giữ hộ, gia cong2: Hang hoa ban hộ, ký gửi  
is_promotion| Bool?| | La hang khuyến mại  
is_un_update_outward_price| Bool?| | Ko cập nhật gia xuất (La hang nhận ban Đại lý/ Ủy thac XK)  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_unit_price_finance| Decimal| | Đơn gia theo đơn vị chinh (Sổ tai chinh)  
quantity| Decimal| x| Số lượng  
sale_amount| Decimal| | Thanh tiền  
sale_price| Decimal| | Đơn gia ban  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
stock_code| String| x| Ma kho  
stock_id| Guid?| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_name| String| x| Ten kho  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh chinh  
unit_price_finance| Decimal| | Đơn gia Sổ tai chỉnh/ Đơn gia vốn  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  3. ### Chuyển kho



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach in_transfer sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - in_transfer


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int?| x| 9  
detail| List <Object>| x| Chi tiết chứng từ  
org_refid| Guid?| x| ID chứng từ gốc  
org_reftype| Int?| | Loại chứng từ gốc  
org_reftype_name| String| | Ten chứng từ gốc  
org_refno| String| | Số chứng từ gốc  
account_object_id| Guid?| | ID đối tượng (lấy ở API get_dictionary với data_type = 1)\- co thể chỉ sử dụng account_object_code cũng co thể mapping được với danh mục  
account_object_code| String| x| Ma đối tượng  
account_object_name| String| | Ten đối tượng  
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
company_tax_code| String| | Ma số thuế  
contract_code| String| x| Hợp đồng kinh tế/ lệnh điều động (bắt buộc đối với xuất chuyển kho kiem vận chuyển nội bộ)  
contract_date| DateTime?| x| Ngay hợp đồng/ điều động (bắt buộc đối với xuất kho gửi ban đại lý)  
contract_owner| String| | Hợp đồng/ lệnh điều động của  
in_reforder| DateTime?| | Ngay hạch toan  
inventory_posted_date| DateTime?| | Ngay ghi sổ kho  
inv_no| String| | Số hoa đơn  
inv_series| String| | Ký hiệu hoa đơn  
inv_template_no| String| | Mẫu số  
inv_type_in| Int?| | Loại hoa đơn0: Nhập tay1: GTGT2: Ban hang3: PXK kiem vận chuyển nội bộ4: PXK gửi ban hang đại lý5: Hoa đơn xuất khẩu6: Hoa đơn ban hang (danh cho tổ chức, ca nhan trong khu phi thuế quan)  
is_attach_list| Bool?| | In kem bảng ke  
is_branch_issued| Bool?| | Hoa đơn cấp bởi chi nhanh  
is_invoice_replace| Bool?| | La hoa đơn thay thế  
is_posted_finance| Bool?| | Trạng thai ghi sổ tai chinh  
is_posted_inventory_book_finance| Bool?| | Trạng thai ghi sổ thủ kho (sổ tai chinh)  
journal_memo| String| | Với đại lý/ về việc/ Diễn giải  
posted_date| DateTime?| x| Ngay hạch toan  
refdate| DateTime?| x| Ngay chứng từ  
refno_finance| String| | Số chứng từ sổ tai chinh  
reforder| Long?| | Số thứ tự nhập chứng từ  
reftype| Int?| x| Loại chứng từ2030: Xuất kho kiem vận chuyển nội bộ2031: Xuất kho gửi ban đại lý2032: Xuất chuyển kho nội bộ  
reftype_name| String| | Ten loại chứng từ  
transport| String| x| Phương tiện vận chuyển  
transport_contract_code| String| x| Hợp đồng vận chuyển (bắt buộc đối với xuất kho gửi ban đại lý)  
transporter_id| Guid?| x| ID người vận chuyển (bắt buộc đối với xuất kho gửi ban đại lý)  
transporter_name| String| x| Ten người vận chuyển (bắt buộc đối với xuất kho gửi ban đại lý)  
transporter_code| String| x| Ma người vận chuyển (bắt buộc đối với xuất kho gửi ban đại lý)  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)| | |   
account_name| String| | Ten tai khoản  
amount_finance| Decimal| | Tiền vốn Sổ tai chinh  
amount_management| Decimal| | Tiền vốn Sổ quản trị  
credit_account| String| x| TK Co  
debit_account| String| x| TK Nợ  
description| String| x| Diễn giải/ ten hang  
exchange_rate_operator| String| x| Toan tử quy đổi *=nhan; / =chia (mặc định k truyền la nhan)  
from_stock_code| String| x| Ma kho xuất  
from_stock_id| Guid?| x| ID kho xuất (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
from_stock_name| String| x| Ten kho xuất  
is_description| Bool?| | La dong diễn giải  
inventory_item_code| String| x| Ma vật tư/hang hoa (nếu Thong tin is_description = false thi khong được bỏ trống Thong tin nay)  
inventory_item_id| Guid?| x| ID hang hoa dịch vụ\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten vật tư/hang hoa  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
inventory_resale_type_id| Int?| x| Hang hoa giữ hộ/ ban hộ  
main_convert_rate| Decimal| x| Tỷ lệ chuyển đổi ra đơn vị chinh  
main_quantity| Decimal| x| Số lượng theo đơn vị chinh  
main_unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
main_unit_name| String| x| Ten đơn vị tinh chinh  
main_unit_price_finance| Decimal| | Đơn gia theo đơn vị chinh (Sổ tai chinh)  
quantity| Decimal| x| Số lượng  
sale_amount| Decimal| | Thanh tiền ban (Xuất kho gửi ban đại lý)  
sale_price| Decimal| | Đơn gia ban (Xuất kho gửi ban đại lý)  
sort_order| Int?| x| Thứ tự sắp xếp cac dong chi tiết  
to_stock_id| Guid?| x| ID kho chuyển đến (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
to_stock_code| String| x| Ma kho chuyển đến  
to_stock_name| String| x| Ten kho chuyển đến  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price_finance| Decimal| | Đơn gia vốn Sổ tai chinh  
lot_no| String| | Số lo  
expiry_date| DateTime?| | Hạn dung  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
### 

* * *

### 

  4. ### Kiểm ke kho



  1. #### Mo tả về API


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/save  
Method| Post  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach in_audit sử dụng]}  
Response| {    "Success": true,    "ErrorMessage": "",    "Data": "Hệ thống đa ghi nhận yeu cầu đồng bộ vao hang đợi, dữ liệu sẽ được đồng bộ sang hệ thống AMIS Kế toan sớm nhất co thể. Sau khi xử lý xong yeu cầu đồng bộ, hệ thống sẽ trả kết quả đồng bộ vao đường dẫn callback ma đối tac đa cung cấp cho AMIS kế toan."}Phản hồi ghi nhận kết quả trả về Data khi Response thanh cong  
  
  2. #### Mo tả đối tượng - in_audit


Ten trường| Kiểu dữ liệu| Bắt buộc| Diễn giải  
---|---|---|---  
voucher_type| Int| x| 19  
detail| List <Object>| x| Chi tiết chứng từ  
org_refid| Guid?| x| ID chứng từ gốc  
org_reftype| Int?| | Reftype của chứng từ gốc  
org_reftype_name| String| | Ten chứng từ gốc  
org_refno| String| | Số chứng từ gốc  
audit_date| DateTime?| x| Kiểm ke đến ngay  
branch_id| Guid?| x| Ma chi nhanh (lấy ở API get_dictionary với data_type = 6)  
is_executed| Bool?| | Đa xử lý chenh lệch  
is_quantity_audit| Bool?| | Kiểm ke phẩm chất  
is_value_audit| Bool?| | Kiểm ke gia trị  
journal_memo| String| | Mục đich  
refdate| DateTime?| x| Ngay chứng từ  
refno| String| | Số chứng từ  
reforder| Long?| | Số thứ tự  
ref_time| DateTime?| x| Giờ  
reftype| Int?| x| Loại chứng từ2060: Kiểm ke kho  
stock_code| String| x| Ma kho  
stock_id| Guid?| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_name| String| x| Ten kho  
sumary| String| | Kết luận  
custom_field| string| | Trường mỡ rộng (hỗ trợ từ custom_field1->custom_field10)  
detail| List<detail>| | Danh sach hang hoa  
Thong tin chi tiết (detail)  
amount_audit| Decimal| x| Thanh tiền kiểm ke  
amount_on_book| Decimal| x| Thanh tiền tren sổ kế toan  
diff_amount| Decimal| x| Số tiền chenh lệch  
diff_quantity| Decimal| x| Số lượng chenh lệch  
execute_action| Int?| | 0: khong xử lý1: nhập kho2: xuất kho  
good_quantity| Decimal| x| Số lượng con tốt 100%  
include_serial_not_in_stock| Bool?| | Bao gồm cả hang hoa khong trong kho  
inventory_item_code| String| x| Ma vật tư/hang hoa  
inventory_item_id| String| x| ID hang hoa dịch vụ\- co thể chỉ cần dung inventory_item_code cũng co thể mapping với danh mục(lấy ở API get_dictionary với data_type = 2)  
inventory_item_name| String| x| Ten vật tư/hang hoa  
inventory_item_type| Int| x| Loại hang hoa dịch vụ0: La vật tư hang hoa1: La thanh phẩm2: La dịch vụ3: La nguyen vật liệu  
lost_quantity| Decimal| x| Số lượng mất phẩm chất  
low_quantity| Decimal| x| Số lượng kem phẩm chất  
quantity_audit| Decimal| x| Số lượng kiểm ke  
quantity_on_book| Decimal| x| Số lượng tren sổ kế toan (gọi api lấy tồn kho để truyền số lượng chinh xac)  
sort_order| Int?| x| Số thứ tự dong  
stock_code| String| x| Ma kho  
stock_id| Guid?| x| ID kho (lấy ở API get_dictionary với data_type = 3)\- co thể chỉ cần dung stock_code cũng co thể mapping với danh mục  
stock_name| String| x| Ten kho  
unit_id| Guid?| x| ID đơn vị tinh (lấy ở API get_dictionary với data_type = 4)\- Co thể chỉ cần dung unit_name cũng co thể mapping với danh mục  
unit_name| String| x| Ten đơn vị tinh  
unit_price| Decimal| x| Đơn gia  
  
  3. #### Ma lỗi thường gặp


Ma lỗi| Mo tả| Phương an xử lý  
---|---|---  
Exception| Lỗi chưa xac định được nguyen nhan| Lien hệ kenh hỗ trợ của MISA  
InvalidAppID| Lỗi sai AppID (co thể do đang khong sử dụng đung appid do AMIS kế toan cung cấp cho dự an)| Dung đung app_id được cung cấp khi đăng ký, hoặc dung appi_id của đơn vị đa đăng ký  
InvalidToken| Lỗi do token khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
ExpiredToken| Lỗi do token đa hết hạn| Thực hiện gọi lại API lấy access_token mới  
InvalidParam| Tham số khong hợp lệ| Kiểm tra lại tham số đầu vao, xem them mo tả ở ErrorMessage  
IsCreatedVoucher| Đa sinh chứng từ kế toan| Yeu cầu sinh chứng từ đa được Lập chứng từ, muốn thực hiện update thi xoa Chứng từ đa sinh  
VoucherNotFound| Khong tim thấy đề nghị sinh chứng từ kế toan| Thực hiện tạo mới chứng từ hoặc kiểm tra org_refid đa đung chưa  
DBAmisNotConnectDBACT| Chưa thiết lập kết nối với dữ liệu kế toan nao| Kiểm tra thiết lập kết nối tại ứng dụng Amis kế toan  
InvalidAccessToken| Lỗi do ma truy cập khong hợp lệ| Thực hiện gọi lại API lấy access_token mới  
AppIDDisconnect| Đa ngắt kết nối ứng dụng| app_id đa bị ngắt kết nối, muốn kết nối lại, lien hệ kenh hỗ trợ của MISA  
  
* * *

  6. # API Xoa đề nghị sinh Chứng từ


Thong tin| Diễn giải  
---|---  
URL| /apir/sync/actopen/delete  
Method| Delete  
Header| X-MISA-AccessToken: {access_token}  
Body request| {    "app_id": "{app_id}", //kiểu dữ liệu lấy về    "org_company_code": "{org_company_code}"    "voucher": [Danh sach yeu cầu cần xoa (List<ObjectDelete>)]}Mỗi ObjectDelete co dạng:{    "voucher_type": "{voucher_type}", //loại chứng từ muốn xoa    "org_refid": "{org_refid}" //key của chứng từ đa them}  
Response| {    "Success": true,    "ErrorMessage": "",    "ErrorCode": ""}
