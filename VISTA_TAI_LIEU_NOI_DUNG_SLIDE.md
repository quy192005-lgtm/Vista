# VISTA — Tài liệu nền để xây dựng slide thuyết trình

> **Mục đích:** cung cấp nội dung có căn cứ từ repository để người làm slide trình bày chính xác mục tiêu, actor, chức năng, kiến trúc, thuật toán và demo. Đây là tài liệu nguồn, không phải lời khẳng định rằng mọi module đã được triển khai production.
>
> **Cách dùng:** chắt lọc tiêu đề và ý chính lên slide; phần “lời thuyết trình” là gợi ý để nói. Dùng hình chụp bản chạy thật của đúng build demo, không lấy ảnh/mock hoặc kế hoạch làm bằng chứng tính năng đang hoạt động.

## 1. Tóm tắt điều hành

**VISTA (Vietnam Smart Travel)** là nền tảng hỗ trợ khách du lịch khám phá điểm đến trong nước, cùng nhóm tạo và điều phối lịch trình, theo dõi ngân sách/chia chi phí, và chia sẻ nội dung du lịch. Sản phẩm có ứng dụng di động cho khách/người đi du lịch, cổng web cho khám phá/cộng đồng và giao diện quản trị.

Giá trị dự án nằm ở việc nối các bước thường rời rạc thành một hành trình: **tìm nơi đi → lập chuyến → mời nhóm → thống nhất lịch → theo dõi chi phí → chia sẻ trải nghiệm**. AI hỗ trợ gợi ý và lập lịch; dữ liệu điểm đến, quyền truy cập và quy tắc nghiệp vụ được backend kiểm tra.

**Thông điệp nên dùng:** “VISTA giúp một nhóm biến ý tưởng du lịch thành kế hoạch có thể cùng chỉnh sửa, theo dõi và thực hiện.” Tránh tuyên bố “AI luôn đúng”, “tối ưu tuyệt đối” hoặc “đã sẵn sàng production” nếu chưa có bằng chứng của bản demo.

## 2. Mục tiêu và vấn đề dự án giải quyết

### Vấn đề người dùng

- Thông tin địa điểm, chi phí, lịch mở cửa và bản đồ nằm ở nhiều nơi.
- Kế hoạch nhóm thường trao đổi qua chat; khó biết phiên bản mới nhất và thành viên nào đã đồng ý.
- Ghi chi phí thủ công dễ lệch phần chia, khó xem ai cần thanh toán cho ai.
- Người dùng thiếu một luồng nhất quán từ khám phá, lên lịch đến chia sẻ trải nghiệm.

### Mục tiêu sản phẩm

1. Cho khách tìm kiếm, lọc và xem chi tiết các điểm đến tại Việt Nam.
2. Cho người dùng tạo chuyến đi, mời thành viên, cùng lập lịch trình và biểu quyết đề xuất.
3. Theo dõi khoản chi, ngân sách, cách chia và quyết toán của chuyến đi.
4. Dùng dữ liệu địa điểm và thuật toán/AI để gợi ý hành trình phù hợp ràng buộc.
5. Tạo không gian cộng đồng và công cụ quản trị nội dung/điểm đến.
6. Hỗ trợ bản đồ và một số chức năng an toàn theo thiết kế quyền riêng tư, đồng thuận.

### Chỉ số có thể đưa vào slide khi có số liệu demo

Không tự điền số giả định. Có thể đo và bổ sung: thời gian tạo kế hoạch, số địa điểm trong catalogue, số thao tác cần để mời nhóm, sai số phần chia (kỳ vọng 0 VND), tỷ lệ AI trả cấu trúc hợp lệ và tỷ lệ ID địa điểm được backend xác minh.

## 3. Actor và quyền hạn

Trong repo, **TV1–TV5 là nhãn phân công thành viên/module**, không phải năm loại người dùng cuối. Actor nghiệp vụ chính là các vai trò sau:

| Actor | Mô tả | Nhu cầu/chức năng tiêu biểu |
|---|---|---|
| Guest / Visitor | Khách chưa đăng nhập | Duyệt, tìm kiếm, lọc và xem điểm đến; xem nội dung công khai; có thể tạo quick-plan tùy cấu hình API. Không được ghi dữ liệu cá nhân hoặc thao tác cần xác thực. |
| Registered User | Người dùng đã đăng ký | Hồ sơ, yêu thích, lịch sử; tạo/quản lý chuyến; tham gia cộng đồng; tạo chi phí. |
| Trip Owner | Chủ một chuyến cụ thể; vai trò theo ngữ cảnh chuyến | Quản lý thông tin chuyến, lời mời/thành viên, chuyển quyền sở hữu; có quyền chốt/điều phối một số hành động nhóm. |
| Trip Member / Invited User | Thành viên đã tham gia hoặc người nhận lời mời | Chấp nhận/từ chối lời mời; xem/chỉnh lịch theo quyền; đề xuất/bình chọn; ghi chi phí và cộng tác. Người ngoài chuyến không được truy cập tài nguyên riêng. |
| Moderator | Nhân sự kiểm duyệt nội dung | Xem/xử lý báo cáo, ẩn/khôi phục nội dung theo quyền backend. |
| Admin | Quản trị hệ thống | Quản lý dữ liệu/điểm đến/người dùng và xem audit log theo quyền được cấp. |

Phân quyền gồm **global roles** (`GUEST`, `USER`, `MODERATOR`, `ADMIN`) và **trip roles** (`OWNER`, `MEMBER`, `NON_MEMBER`). Quyền thực thi cần kiểm tra ở backend; trang admin/ẩn nút trên giao diện không tự nó là lớp bảo mật.

## 4. Chức năng theo actor và module

### Khách du lịch / Visitor

- Khám phá điểm đến đã xuất bản; tìm theo tên, hỗ trợ truy vấn tiếng Việt không dấu ở luồng discovery.
- Lọc theo tỉnh/thành, danh mục và mức giá; xem thông tin, ảnh, giá, giờ mở cửa, tọa độ và nguồn tham khảo khi có dữ liệu.
- Xem bản đồ/chỉ đường từ chi tiết địa điểm trong luồng đã tích hợp; GPS yêu cầu quyền theo thao tác người dùng.
- Xem feed/bình luận công khai.
- Gửi thông tin đầu vào cho quick-plan nếu endpoint/cấu hình tương ứng bật.

### Người dùng đăng ký

- Đăng ký, đăng nhập, đăng xuất, refresh phiên; quản lý hồ sơ và liên hệ cá nhân theo chức năng.
- Lưu/bỏ yêu thích; quản lý chuyến đi.
- Đăng/sửa/xóa bài và bình luận; report nội dung vi phạm.
- Tạo và quản lý khoản chi thuộc các chuyến mà mình là thành viên, trong giới hạn quyền.

### Chủ chuyến và thành viên

- Owner tạo chuyến và mời người khác bằng link/mã; người nhận xem trước và chấp nhận/từ chối.
- Member xem lịch trình riêng của nhóm, thêm/sửa/xóa/sắp xếp điểm dừng theo API và quyền.
- Cùng tạo đề xuất và biểu quyết; owner có thao tác chốt/đóng biểu quyết theo nghiệp vụ.
- Xem chi phí/tổng kết; member ghi chi tiêu và chia cho các thành viên hợp lệ.
- Các endpoint trip phải xác minh membership trước khi đọc/ghi dữ liệu riêng.

### Moderator / Admin

- Xử lý hàng đợi report/kiểm duyệt; ẩn hoặc khôi phục bài theo chính sách.
- Quản lý điểm đến và vòng đời trạng thái xuất bản; quản lý người dùng theo quyền.
- Xem audit log dành cho Admin; thao tác quản trị được ghi nhận ở các luồng có audit.

### Phạm vi bản đồ/an toàn

Đã có luồng bản đồ, GPS foreground theo yêu cầu và tích hợp đường đi web/mobile theo handoff TV5. API check-in, điểm hẹn và chia sẻ vị trí có code/controller trong repo, nhưng cần căn cứ vào cấu hình bản demo và handoff cụ thể trước khi tuyên bố đã được kiểm thử đầu-cuối trên thiết bị. **SOS không được nêu là tính năng đã xác minh** trong tài liệu bàn giao TV5 tuần 1–3.

## 5. Kiến trúc và luồng dữ liệu

```mermaid
flowchart LR
  Guest[Khách / Web] --> Web[Next.js Web]
  User[Du khách / Mobile] --> Mobile[Expo React Native]
  Admin[Moderator / Admin] --> Web
  Web --> API[Spring Boot REST API<br/>Modular Monolith]
  Mobile --> API
  API --> PG[(PostgreSQL)]
  API --> AI[AI provider / Planner]
  API --> Map[OpenFreeMap / ORS adapter]
```

- **Monorepo** chứa backend, web, mobile, AI service, API contracts, database, hạ tầng và tài liệu.
- **Backend modular monolith:** module theo nghiệp vụ (auth, user, destination, trip, collaboration, budget, AI, community, moderation, map/location, admin); không phải microservice cho từng module.
- **Web:** Next.js App Router, React, TypeScript; cổng khám phá/cộng đồng/quản trị theo route hiện có.
- **Mobile:** Expo, React Native, TypeScript, Expo Router; server state có TanStack Query, form dùng React Hook Form và Zod theo kiến trúc mobile.
- **Backend:** Java 21, Spring Boot 4.1.1, Spring MVC, Spring Security, JPA, Flyway, OpenAPI.
- **Database:** PostgreSQL 17 theo README/repo hiện tại. Migration quản lý bằng Flyway.
- **Contracts:** OpenAPI 3.1 làm hợp đồng API; kiểu TypeScript có thể sinh cho client.
- **Bản đồ:** MapLibre/OpenFreeMap cho hiển thị bản đồ; backend adapter gọi openrouteservice (ORS) khi cấu hình dịch vụ tuyến cho phép.
- **AI:** có AI planner thuật toán Python/FastAPI độc lập và module Java tích hợp provider/validator/RAG tùy cấu hình. Không gộp hai execution path thành một trong slide.

### Luồng request tổng quát

1. Web/mobile gửi REST request qua API client; token gửi kèm khi nghiệp vụ cần đăng nhập.
2. Spring Security xác thực danh tính; application/service kiểm tra vai trò toàn cục hoặc quyền thành viên chuyến.
3. Service áp dụng validation và quy tắc nghiệp vụ, đọc/ghi PostgreSQL trong transaction.
4. Với AI, backend chuẩn bị catalogue ứng viên, gọi thuật toán/provider theo chế độ cấu hình, xác minh cấu trúc và ID/dữ liệu nghiệp vụ trước khi trả kết quả.
5. Client cập nhật màn hình, thông báo lỗi/trạng thái hoặc hiển thị kết quả.

## 6. Công nghệ và kỹ thuật code

| Lớp | Công nghệ | Vai trò |
|---|---|---|
| Mobile | Expo SDK 57, React Native 0.86, React 19, TypeScript 6, Expo Router | Ứng dụng iOS/Android; routing theo file; native location/map integrations. |
| Web | Next.js 16, React 19, TypeScript 5 | Web portal và admin console. |
| Backend | Java 21, Spring Boot 4.1.1, Spring MVC/Security/Data JPA | REST API, domain rules, phân quyền, transaction. |
| Dữ liệu | PostgreSQL 17, Flyway, JSONB ở các dữ liệu có cấu trúc linh hoạt | Dữ liệu quan hệ và schema versioning. |
| AI service | Python, FastAPI, Pydantic; LLM provider tùy cấu hình | Planner, hỏi đáp/gợi ý và phân tích yêu cầu ngôn ngữ. |
| AI provider | Gemini, OpenAI-compatible/local và provider abstraction theo code | Đổi provider có kiểm soát; chế độ fallback có ghi nhận. |
| Tích hợp bản đồ | MapLibre, OpenFreeMap, openrouteservice (ORS) | Hiển thị bản đồ và tính tuyến khi dịch vụ/khóa sẵn sàng. |
| Hợp đồng | OpenAPI 3.1, generated TypeScript types | Đồng bộ cấu trúc request/response giữa backend và client. |
| Chất lượng mã | JUnit, Jest, Python unittest/pytest-compatible tests, ESLint, TypeScript, Spotless, GitHub Actions | Unit/integration checks, style và CI theo workflow. Trạng thái đạt phải lấy từ run gần nhất, không mặc định toàn repo xanh. |

### Quy ước kiến trúc đáng giới thiệu

- Controller xử lý HTTP/validation; service điều phối nghiệp vụ/quyền/transaction; persistence sở hữu truy vấn dữ liệu.
- Module khác gọi public application interface, tránh truy cập repository nội bộ module khác.
- Backend là biên tin cậy cho dữ liệu riêng tư, authorization và business rules; client không truy vấn bảng nghiệp vụ trực tiếp.
- Flyway migrations là lịch sử schema; API contract-first giúp team tích hợp theo DTO/endpoint thống nhất.
- Dùng version/optimistic locking ở một số cập nhật nội dung; idempotency key/hash để hạn chế ghi lặp ở luồng đăng bài.
- Token/secret nằm trong cấu hình môi trường; không đưa API key vào slide, ảnh màn hình hoặc log.

## 7. Thuật toán tiêu biểu

### 7.1. Bộ lập lịch chuyến đi (Python `VistaMasterPlanner`)

Planner là pipeline nhiều bước, có thể mô tả trên slide bằng sơ đồ:

```text
Ràng buộc chuyến đi
  → chuẩn hóa tỉnh/thời lượng/nhịp độ
  → lọc cứng ứng viên
  → chấm điểm và chọn ứng viên
  → phân cụm theo ngày/khu vực
  → thử thứ tự điểm dừng
  → mô phỏng thời gian và giờ mở cửa
  → kiểm chứng / sửa / cảnh báo
  → tính ngân sách và trả lịch
```

### 7.2. Hard filtering (lọc ràng buộc cứng)

`DestinationFilterEngine` loại ứng viên không phù hợp trước khi xếp lịch, gồm yêu cầu tránh, trần giá theo hạng ngân sách, phân tách cụm đảo/đất liền, một số rủi ro thời tiết ngoài trời và giới hạn vận động khi nhóm có người cao tuổi. Filter trả bằng chứng lý do bị loại để giải thích kết quả. “Mùa mưa” trong code là advisory/rule theo dữ liệu cấu hình, không phải dự báo thời tiết realtime.

### 7.3. Scoring + quy tắc theo sở thích/khung giờ

`DestinationScoringEngine` bắt đầu bằng điểm cơ sở, cộng/trừ theo slot (sáng/trưa/chiều/tối), danh mục/keyword sở thích, trạng thái indoor/outdoor, mùa/ràng buộc và must-visit/must-avoid. Ví dụ: trưa tăng ưu tiên địa điểm ăn uống; tối tăng điểm nơi phù hợp hoạt động buổi tối. Must-visit được ưu tiên mạnh; avoid/rejected bị giảm điểm mạnh.

### 7.4. Phân cụm địa lý theo ngày

`GeographicClusteringEngine` nhóm địa điểm theo tọa độ/khu vực và số ngày, tách outlier xa, phân biệt cluster tương thích; có thể chọn medoid làm anchor gần trung tâm của các điểm. Mục đích là giảm lịch trình phải di chuyển quá xa và tránh ghép đảo với đất liền trong cùng ngày. Medoid ở đây là điểm trong tập có tổng khoảng cách đến các điểm khác nhỏ nhất; không gọi nhầm là K-means.

### 7.5. Tối ưu thứ tự điểm trong ngày

`DayRoutingOptimizer` thử các hoán vị của tập ứng viên có giới hạn số điểm, loại thứ tự vi phạm tương thích cluster, chặng quá thời gian, trùng concept/subtype và dùng mô phỏng timeline. Sau đó chấm lịch mô phỏng theo thời gian di chuyển/chờ, độ phù hợp, giờ mở cửa và các yếu tố nghiệp vụ; chọn lịch điểm cao nhất trong tập đã xét. Đây là tìm kiếm tổ hợp có giới hạn trong candidate pool, không tuyên bố tối ưu toàn cục cho mọi số điểm.

Ở utility khác, `RouteOptimizer` trong backend Java dùng **Nearest Neighbor + 2-Opt** trên khoảng cách Haversine để sắp điểm dừng đã chọn. Đây là thuật toán riêng, không đánh đồng với thử hoán vị của Python planner hay routing đường bộ ORS.

### 7.6. Mô phỏng timeline/giờ mở cửa

`DailyTimelineEngine` phân khoảng sáng/trưa/chiều/tối theo thời lượng, pace và thời gian di chuyển; đọc khoảng giờ mở cửa theo ngày, hỗ trợ nhiều khoảng mở và đóng cửa giữa ngày; kiểm tra điểm đã khóa và tạo hoạt động có start/end, travel, wait. Dữ liệu giờ không xác minh được cần thể hiện là chưa xác minh/cảnh báo, không tự biến ước lượng thành giờ chính xác.

### 7.7. Budget calculation và hard ceiling

`BudgetCalculatorEngine` cộng chi phí hoạt động, chỗ ở theo số đêm/phòng, đi lại nội đô, bữa ăn và vận chuyển liên tỉnh khi có input, sau đó tính contingency và khoảng dao động. Có solver thử thay điểm vé đắt nhưng chưa khóa/must-visit bằng lựa chọn rẻ/free khi vượt trần. Đây là **ước tính theo dữ liệu và quy tắc hiện có**, không phải báo giá thị trường hoặc giá realtime. Phần quản lý expense thực tế ở backend có quy tắc chia VND; tổng các phần chia phải bằng khoản chi.

### 7.8. Replanning có khóa và diff

`VistaReplannerEngine` áp dụng yêu cầu chỉnh sửa lên plan hiện tại, giữ các commitment đã khóa, phát hiện xung đột, mô phỏng lại timeline/ngân sách và trả diff `kept`, `moved`, `replaced`, `dropped`. Có thể dùng demo “đổi buổi chiều sang điểm trong nhà khi trời mưa” hoặc “đi muộn hơn” nếu màn demo hiện tại hỗ trợ đúng instruction.

### 7.9. Grounding và guardrails cho AI

- Backend đưa danh sách địa điểm `PUBLISHED` làm allowlist/ứng viên; kết quả ID ngoài danh sách bị loại hoặc không được chấp nhận.
- `AiResponseValidator` kiểm tra schema, ngày, activity, ID/UUID, time slot, chi phí không âm và giới hạn đầu vào/đầu ra; backend ghi đè tên/danh mục/giá từ nguồn dữ liệu nội bộ trong luồng đã triển khai.
- Có provider abstraction, giới hạn lượt (TV4 handoff nêu 5 lần/người/ngày cho AI theo chuyến) và fallback khi upstream timeout/lỗi/JSON không hợp lệ; response/diagnostics cần ghi provider/fallback khi có.
- Java `RagRetrievalService` hiện có hybrid lexical + vector retrieval và fallback lexical nếu embedding không khả dụng, giới hạn retrieval, lọc document `PUBLISHED`. Tuy nhiên ingestion toàn bộ, vận hành pgvector, chất lượng model/evaluation cần xác nhận trên DB và cấu hình thật. Kế hoạch sản xuất-like còn đánh dấu ingestion/evaluation/benchmark và một số bước vận hành chưa hoàn thành ở các báo cáo khác nhau. Không trình bày RAG là pipeline production đã chứng minh.
- “Grounded” có nghĩa ID và thông tin nghiệp vụ được kiểm tra theo nguồn dữ liệu VISTA; không bảo đảm mọi mô tả do LLM sinh ra đều đúng ngoài đời.

### 7.10. Chia chi phí VND

Backend kiểm tra số tiền VND nguyên không âm, người tham gia hợp lệ và không trùng; phân phần dư theo quy tắc ổn định. Invariant để nêu trong slide: **tổng amount của các phần chia = tổng khoản chi**. Đây là quy tắc đảm bảo cân bằng số học, không phải thuật toán thanh toán ngân hàng tự động.

### 7.11. Tìm kiếm địa điểm không dấu

Discovery hỗ trợ nhập như “da nang” để tìm “Đà Nẵng” thông qua chuẩn hóa/tokens không dấu và so khớp trường tìm kiếm. Phần trình bày demo nên nhập một truy vấn thật trên bản đang chạy.

## 8. Kịch bản demo chính

Chọn 3–4 luồng để buổi trình bày không dàn trải. Mỗi luồng ghi rõ **điều kiện trước demo, thao tác, kết quả kỳ vọng, bằng chứng**. Dùng cùng tài khoản/dữ liệu seed và thử trước trên đúng build.

### Demo A — Khám phá và chi tiết điểm đến (2 phút)

**Actor:** Guest.

1. Mở màn khám phá trên app hoặc web.
2. Tìm “da nang” (không dấu).
3. Lọc danh mục/mức giá hoặc tỉnh thành.
4. Mở chi tiết điểm đến; cho thấy ảnh, mô tả, giá, giờ mở cửa, tọa độ và nút bản đồ nếu có dữ liệu.
5. Từ chi tiết mở bản đồ/chỉ đường; nếu GPS hỏi quyền, giải thích vì sao cần và chỉ cho phép nếu đã chuẩn bị thiết bị.

**Kết quả cần quan sát:** list thay đổi đúng theo query/filter; detail đúng ID; bản đồ/trạng thái tuyến hiển thị đúng. Không giả lập tuyến nếu ORS chưa cấu hình; handoff TV5 ghi khóa ORS/Storage chưa được xác nhận ở lần bàn giao đó.

### Demo B — Tạo chuyến và cộng tác nhóm (3 phút)

**Actor:** Registered User/Trip Owner + Trip Member.

1. Owner đăng nhập, tạo chuyến (ví dụ Đà Nẵng 3 ngày).
2. Tạo link/mã lời mời; mở bằng phiên/tài khoản member demo.
3. Member preview và chấp nhận.
4. Mở trang thành viên/lịch trình; thêm ngày/điểm dừng hoặc proposal.
5. Thành viên vote; owner chốt/đóng proposal nếu UI hiện tại có hỗ trợ.

**Kết quả cần quan sát:** member xuất hiện; quyền truy cập theo chuyến; nội dung/lịch được lưu qua reload; vote phản ánh trạng thái nhóm. Có thể demo bằng 2 tài khoản hoặc chuẩn bị trước 2 browser profile. Nếu không có hai phiên độc lập, quay clip chuẩn bị trước thay vì giả vờ đổi actor.

### Demo C — AI Planner và chỉnh lịch (3 phút)

**Actor:** Guest quick-plan hoặc Trip Member/Owner planner theo đúng màn hình.

1. Nhập tỉnh đến, ngày đi/thời lượng, quy mô đoàn, ngân sách/hạng chi, sở thích (ví dụ Đà Nẵng, 3 ngày, ẩm thực, ngân sách vừa).
2. Gửi yêu cầu và xem các ngày, các điểm, giờ, khoảng di chuyển, tổng dự toán, giả định/cảnh báo.
3. Thử một thay đổi nhỏ qua replanning nếu UI/API demo hiện tại phơi bày; xem diff/cập nhật ngân sách.
4. Xác nhận một gợi ý được người dùng chấp nhận/lưu vào lịch nhóm nếu luồng đó đang nối.

**Điểm thuyết trình:** thuật toán lọc/chấm điểm/nhóm theo khu vực/xếp lịch; LLM có thể hỗ trợ ngôn ngữ/xếp hạng/narration theo chế độ. Backend kiểm tra IDs và dữ liệu trước khi trả/lưu.

**Điều kiện:** model/API/config đã sẵn sàng; dùng kết quả thật hoặc nêu rõ chế độ fallback đang chạy. Nếu RAG/vector chưa có cấu hình, không giới thiệu một phản hồi từ fixture là truy vấn RAG thật. Không cam kết ngân sách realtime/chính xác tuyệt đối.

### Demo D — Chi phí, chia tiền và quyết toán (2 phút)

**Actor:** Trip Owner/Member.

1. Thêm khoản ăn uống 1.250.000 VND chia đều bốn người.
2. Thêm khoản di chuyển 850.000 VND, chỉ ba người tham gia.
3. Sửa khoản chi và xem phần chia được tính lại.
4. Mở tổng kết: tổng thực chi, ai đã trả, ai còn nợ/ai nhận tiền; mở VietQR nếu build/cấu hình demo hỗ trợ.

**Kết quả cần quan sát:** người chia đều đúng; tổng share khớp amount; chỉ thành viên hợp lệ; kết quả được lưu qua refresh. QR là thông tin hỗ trợ thanh toán/đối soát theo cấu hình, không nói tiền tự động chuyển hoặc ngân hàng xác nhận nếu chưa có webhook thực tế.

### Demo E — Cộng đồng và kiểm duyệt (2 phút)

**Actor:** Guest → User → Moderator/Admin.

1. Guest mở feed công khai.
2. User đăng bài chữ (upload ảnh chỉ demo nếu Storage đã cấu hình), sửa hoặc bình luận.
3. User báo cáo một bài.
4. Moderator mở hàng đợi, xử lý/ẩn/khôi phục; Admin xem audit log nếu bản demo phân quyền.

**Kết quả cần quan sát:** bài/bình luận tồn tại sau tải lại; quyền sửa chỉ tác giả; report xuất hiện; trạng thái moderation thay đổi. Handoff TV5 ghi upload Storage thật chưa xác minh do thiếu khóa tại thời điểm bàn giao.

### Luồng dự phòng gọn (1 phút)

Giới thiệu bản đồ hoặc API health/docs; hoặc quay clip AI/2-account nếu môi trường hội trường không có khóa/network ổn định. Luôn nói clip là bản quay trước và nêu phiên bản/ngày nếu có.

## 9. Gợi ý cấu trúc slide (12–14 slide)

1. **Bìa:** VISTA — Vietnam Smart Travel; câu định vị; nhóm/thành viên.
2. **Bối cảnh/vấn đề:** kế hoạch nhóm phân tán, khám phá và chi phí khó phối hợp.
3. **Mục tiêu sản phẩm:** 4–6 mục tiêu; tránh KPI chưa đo.
4. **Giải pháp và giá trị:** từ tìm điểm đến tới hành trình cộng tác.
5. **Actor & quyền:** Guest, User, Owner/Member, Moderator/Admin; phân biệt actor với TV1–TV5.
6. **Chức năng chính:** discovery, trip collaboration, budget, AI planner, community/admin, map/safety (đánh dấu trạng thái).
7. **Kiến trúc tổng quan:** web/mobile → backend modular monolith → PostgreSQL / AI / map providers.
8. **Stack công nghệ:** bảng web/mobile/backend/data/AI/API.
9. **Thuật toán planner:** filter → score → geographic clusters → route/timeline → verify → budget.
10. **Grounding, bảo mật, dữ liệu:** RBAC, membership, allowlist PUBLISHED, validator, consent GPS, điểm cần kiểm chứng.
11. **Demo 1:** discovery và detail.
12. **Demo 2:** tạo chuyến/invitation/lịch/vote.
13. **Demo 3:** AI + budget hoặc expense split; chọn một theo thời lượng.
14. **Kết luận / roadmap:** giá trị, trạng thái hiện tại, bước cần hoàn tất, Q&A.

Nếu thuyết trình 5 phút: gộp 2–4, 7–10 thành ít slide; chỉ demo 1 luồng hoàn chỉnh. Nếu 10–15 phút: chạy 3 luồng A/B/C hoặc B/D/E.

## 10. Phân biệt trạng thái để trình bày trung thực

### Có căn cứ trong code/handoff hiện tại

- Monorepo với web Next.js, mobile Expo/React Native, Spring Boot backend, PostgreSQL/Flyway, API contract OpenAPI.
- Discovery điểm đến, auth, trip/collaboration, expense/budget, AI endpoints/providers/validators, community, moderation, map/routing/location modules có implementation.
- Handoff TV5 tuần 1–3 mô tả web/mobile map + community đã tích hợp, GPS foreground theo yêu cầu và kiểm thử web/API/mobile mock theo phạm vi ghi trong báo cáo.
- Báo cáo TV4 tuần 7–8 mô tả demo expense split, AI planner/fallback và quy tắc chi phí.
- Python AI planner chứa filter, scoring, clustering, route/timeline, verifier, budget và replanner.

### Cần kiểm tra trong đúng môi trường demo trước khi nói “đã chạy”

- Khóa Gemini/LLM, Ollama/model, chế độ provider và fallback hiện đang chọn.
- RAG index/pgvector có migration, ingestion và dữ liệu được nạp trong database demo hay không.
- ORS thật có key/quota và route được tính qua nhà cung cấp; API/harness giả lập không chứng minh provider thật.
- Supabase Storage có credentials/quyền upload thật hay không.
- Chia sẻ vị trí/meetup/check-in có được bật và kiểm thử hai thiết bị thật chưa; TV5 handoff nói các spike hai thiết bị/điện thoại thật chưa xác minh ở mốc đó.
- Push notification thực tế: báo cáo audit 20/11 ghi FCM gateway chưa nối khóa thật.
- Trạng thái quality gate toàn repository: các báo cáo audit cũ ghi tồn tại lỗi/thiếu kiểm tra; dùng CI gần nhất của commit demo, không trích số test cũ như trạng thái hiện tại.
- Có thay đổi sau tài liệu handoff ngày 25/10, audit 20/11 và báo cáo TV1/TV4 tháng 11; các mốc đó là bằng chứng lịch sử, không thay xác nhận build cuối.

### Câu chữ đúng khi tính năng chưa xác minh

- “Module/API đã có; luồng với dịch vụ ngoài cần cấu hình/kiểm tra trên môi trường demo.”
- “Đang phát triển/đã có nền tảng code cho…”
- “AI trả gợi ý dựa trên danh sách ứng viên được hệ thống kiểm tra; kết quả vẫn cần người dùng xem xét.”
- “Chi phí là ước tính theo dữ liệu hiện có.”
- “GPS foreground chỉ lấy khi người dùng chủ động cấp quyền; bật chia sẻ nhóm cần consent và thời hạn.”

## 11. Nội dung nên tránh đưa lên slide nếu chưa xác minh

- “AI không hallucinate”, “lịch tối ưu nhất”, “giá chính xác realtime”.
- “Đã tích hợp production Gemini/Ollama/RAG” chỉ vì source code có provider/retrieval service.
- “ORS/Google Maps đã chạy đầy đủ” khi chưa có khóa; handoff nêu ORS thật chưa kiểm chứng ở mốc bàn giao.
- “Chia sẻ vị trí realtime 24/7/SOS” — scope TV5 tuần 1–3 nói không triển khai SOS, không theo dõi nền; API location ở tài liệu khác có thể là kế hoạch/implementation chưa xác minh thiết bị.
- “Thanh toán QR tự động” nếu chỉ tạo QR/đối soát thủ công và chưa có webhook ngân hàng.
- Các số lượng điểm đến khác nhau giữa báo cáo (ví dụ 350, 669, 2.294 trong các tài liệu/mốc khác nhau). Hãy đếm trực tiếp DB/seed của build demo hoặc dùng câu “dữ liệu điểm đến mẫu tại Việt Nam”.
- “Toàn bộ test/build đều pass” dựa vào báo cáo cũ; lấy trạng thái CI hiện hành.

## 12. Mẫu lời mở và kết

**Mở đầu (20–30 giây):** “Khi đi theo nhóm, việc lên kế hoạch thường bị chia nhỏ giữa bản đồ, chat và bảng tính. VISTA gom khám phá điểm đến, lịch trình chung và chi phí vào một quy trình để cả nhóm cùng theo dõi.”

**Kết (15–20 giây):** “Điểm cốt lõi của VISTA là kết nối khám phá với kế hoạch nhóm có thể kiểm tra và cập nhật. Thuật toán và AI hỗ trợ đề xuất; người dùng vẫn quyết định, còn backend chịu trách nhiệm kiểm tra dữ liệu và quyền trước khi lưu.”

## 13. Tài liệu nguồn trong repo

- `README.md`, `PROJECT_STRUCTURE.md`, `docs/architecture/system-overview.md`
- `docs/architecture/backend-architecture.md`, `mobile-architecture.md`, `admin-architecture.md`, `rbac-matrix.md`
- `docs/handoff/tv5-week1-week3.md`, `docs/reports/tv4-w7-w8-handover.md`, `docs/reports/tv1-w7-w8-handover.md`
- `docs/reports/vista-full-system-audit-2026-11-20.md`
- `docs/reports/vista-ai-implementation-2026-10-27.md`, `vista-ai-audit-remediation-2026-10-28.md`, `docs/architecture/vista-ai-production-like-plan.md`
- Source thuật toán: `ai-service/engine/{planner,filters,scoring,clustering,routing,timeline,budget,replanner}.py`; backend `com.vista.ai`, `com.vista.budget.util.RouteOptimizer`, `com.vista.budget`.

