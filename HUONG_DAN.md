# Hướng dẫn sử dụng `md2pdf-pro`

CLI Node.js chuyển **Markdown → PDF / DOCX** theo đúng **chuẩn soạn thảo Word nội bộ**
(Điều 7 & Điều 8 của *Quy định soạn thảo Word*). PDF render bằng Chromium (Puppeteer),
DOCX xuất bằng Pandoc + template chuẩn.

---

## 1. Yêu cầu môi trường

| Thành phần | Bắt buộc cho | Ghi chú |
|------------|--------------|---------|
| **Node.js** ≥ 18 | PDF & DOCX | Chạy CLI |
| **Google Chrome** | PDF | Puppeteer gọi Chrome. Mặc định tìm tại `C:\Program Files\Google\Chrome\Application\chrome.exe`; đặt biến `CHROME_PATH` nếu cài nơi khác |
| **Pandoc** ≥ 3 | DOCX | Tải tại <https://pandoc.org/installing.html>. CLI tự dò trong `PATH` và vài thư mục cài mặc định |

### Cài đặt

```bash
git clone https://github.com/NPham1402/Transfer_md_to_PDF.git
cd Transfer_md_to_PDF
npm install
```

Kiểm tra cú pháp nguồn:

```bash
npm run check
```

---

## 2. Sử dụng nhanh

```bash
# PDF (mặc định) — tạo cùng tên, đuôi .pdf
node src/cli.js "tai_lieu.md"

# DOCX
node src/cli.js "tai_lieu.md" --docx
```

File output mặc định cùng thư mục, cùng tên với file `.md` đầu vào.

---

## 3. Tham số CLI đầy đủ

```bash
node src/cli.js <input.md> [options]
```

| Option | Mặc định | Ý nghĩa |
|--------|----------|---------|
| `-o, --output <file>` | cùng tên input | Đường dẫn file xuất ra |
| `--docx` | (tắt) | Xuất Word `.docx` thay vì PDF |
| `--css <file>` | — | CSS override, nối **sau** `default.css` nên ghi đè được |
| `--format <A4\|Letter\|Legal>` | `A4` | Khổ giấy (chỉ PDF) |
| `--no-toc` | (bật TOC) | Tắt mục lục tự động (chỉ PDF) |
| `--margin <t,r,b,l>` | `24mm,16mm,24mm,16mm` | Lề trang (chỉ PDF) |
| `--title <title>` | frontmatter `title:` | Ghi đè tiêu đề tài liệu |

> Lưu ý: `--css`, `--format`, `--no-toc`, `--margin` chỉ áp dụng cho PDF. Bản DOCX
> lấy định dạng từ template `src/styles/reference.docx`.

---

## 4. Lệnh xuất theo chuẩn nội bộ

```bash
# PDF mặc định — CHẢY LIÊN TỤC (dùng cho hầu hết tài liệu, tiết kiệm giấy)
node src/cli.js "<file>.md" --margin 20mm,20mm,20mm,20mm

# PDF chuẩn hành chính — mỗi Chương "#" sang trang mới (Điều 8 STT 3)
node src/cli.js "<file>.md" --css "src/styles/pagebreak.css" --margin 20mm,20mm,20mm,20mm

# DOCX
node src/cli.js "<file>.md" --docx
```

- **Margin chuẩn:** văn bản hành chính = **20mm**, mẫu biểu = **10mm** (Điều 6).
- `default.css` **luôn được nạp sẵn** — không cần truyền `--css "src/styles/default.css"`.
- Chỉ thêm `--css "src/styles/pagebreak.css"` khi cần mỗi Chương 1 trang.

---

## 5. Quy tắc viết Markdown để xuất đúng chuẩn

CSS đã ánh xạ sẵn heading ↔ cấp văn bản. **Bắt buộc** tuân thủ:

| Markdown | HTML | Vai trò (Điều 8) | Định dạng PDF |
|----------|------|------------------|---------------|
| `#`   | h1 | **Chương** (Level 1) | 18pt Bold (chảy liên tục, không tự sang trang) |
| `##`  | h2 | **Khoản** (Level 2)  | 16pt Bold, cách trên 12pt |
| `###` | h3 | **Điều** (Level 3)   | 11pt **Bold Italic**, cách trên 12pt |
| `####`| h4 | Tiêu đề con          | 14pt Bold |

### 3 điều kiện cốt lõi

1. **Tiêu đề đúng cấp & tuần tự.** Đi từ `#` → `##` → `###`, KHÔNG nhảy cấp.
2. **Tiêu đề tài liệu đặt ở frontmatter `title:`**, không viết bằng `#` trong nội dung:
   ```markdown
   ---
   title: "Tên tài liệu"
   subtitle: "Phụ đề (tùy chọn)"
   date: 2026-06-23
   ---
   ```
3. **Dòng ghi chú dùng blockquote `>`** → tự ra chữ 9pt đỏ, in nghiêng:
   ```markdown
   > Ghi chú: nội dung lưu ý.
   ```

### Quy ước khác

- **Keyword in đậm** bằng `**...**`.
- **Bảng** Markdown chuẩn: hàng đầu tự thành header 11pt Bold, **tự lặp lại khi tràn trang**.
- **Sơ đồ** bọc trong ` ```mermaid ` → tự render trong PDF, vừa khít trang.
- **KHÔNG viết "Mục lục" thủ công** — hệ thống có TOC tự động (dùng `--no-toc` để tắt).

---

## 6. Cấu trúc dự án

```
src/
├── cli.js              # Entry point, parse tham số (commander)
├── converter.js        # MD → PDF: markdown-it + highlight.js + Puppeteer + mermaid
├── converter-docx.js   # MD → DOCX: pandoc + hậu xử lý styles.xml/numbering.xml
└── styles/
    ├── default.css     # Map 1-1 bảng Điều 8 (luôn nạp sẵn cho PDF)
    ├── pagebreak.css   # Override: mỗi "#" sang trang mới
    └── reference.docx  # Template Word (định dạng nằm trong word/styles.xml)
```

### Cơ chế PDF (`converter.js`)

- Đọc frontmatter (gray-matter) → render Markdown (markdown-it) → highlight code (highlight.js).
- Nhúng ảnh local thành base64 để PDF tự chứa ảnh.
- Mở Chrome headless, render mermaid bằng `mermaid.min.js` (CDN), rồi `page.pdf()`.
- Footer tự có số trang `n / N`.

### Cơ chế DOCX (`converter-docx.js`)

- Gọi pandoc với `--reference-doc reference.docx` + `--highlight-style breezedark`.
- **Hậu xử lý** (PowerShell + `System.IO.Compression`):
  - Gỡ `<w:contextualSpacing/>` để khôi phục giãn cách đoạn.
  - Inject nền tối cho style `SourceCode` (code block kiểu IDE).
  - Đổi bullet → dấu gạch `-`, canh lề thụt nội dung dưới Điều (Heading3).

> **Hạn chế DOCX:** pandoc KHÔNG render `mermaid` → sơ đồ ra dạng chữ thô. Tài liệu nhiều
> sơ đồ nên ưu tiên xuất PDF, hoặc chuyển sơ đồ → ảnh PNG rồi nhúng `![](diagrams/x.png)`.

---

## 7. Sửa định dạng

- **PDF:** sửa `src/styles/default.css`. Mỗi rule có comment STT khớp bảng Điều 8 — sửa đúng
  rule, không phá ánh xạ heading ↔ cấp văn bản.
- **DOCX:** định dạng nằm trong `word/styles.xml` BÊN TRONG `src/styles/reference.docx`.
  Giải nén → chỉnh `<w:rPr>`/`<w:spacing>` của style tương ứng → nén lại đúng entry.
  Đơn vị: `w:sz` = pt×2 (half-point); `w:spacing` = pt×20 (twips).

| Style | Vai trò | sz | Đậm/Nghiêng | Before/After |
|-------|---------|----|-------------|--------------|
| `Title`    | Tiêu đề chính | 40 (20pt) | B     | 0 / 0 |
| `Heading1` | Chương        | 36 (18pt) | B     | 0 / 0 |
| `Heading2` | Khoản         | 32 (16pt) | B     | 12pt / 0 |
| `Heading3` | Điều          | 22 (11pt) | B + I | 12pt / 0 |
| `Heading4` | Tiêu đề con   | 28 (14pt) | B     | 0 / 0 |
| `BodyText` | Nội dung      | 22 (11pt) | —     | 6pt / 0 |

> Phải ĐÓNG file `.docx` đang mở trong Word trước khi xuất lại, nếu không file bị khóa
> → pandoc / bước hậu xử lý sẽ lỗi.

---

## 8. Xử lý sự cố

| Lỗi | Nguyên nhân & cách khắc phục |
|-----|-----------------------------|
| `Input file not found` | Sai đường dẫn `.md`, hoặc đuôi không phải `.md` |
| Chrome không mở được | Đặt biến môi trường `CHROME_PATH` trỏ tới `chrome.exe` |
| `Pandoc not found` | Cài Pandoc và đảm bảo có trong `PATH` |
| DOCX lỗi khi xuất lại | File đích đang mở trong Word → đóng lại rồi chạy |
| Sơ đồ mermaid trắng/thiếu trong PDF | Cần mạng tới CDN jsDelivr lần render đầu; chạy lại |
