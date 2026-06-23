# CLAUDE.md — Quy ước dự án Trasfer_MD_to_PDF

Dự án này là CLI `md2pdf-pro` chuyển Markdown → PDF/DOCX, dùng để xuất tài liệu nội bộ
**đúng chuẩn soạn thảo Word** (xem `QUY ĐỊNH SOẠN THẢO WORD.pdf`, Điều 7 & Điều 8).
File CSS chuẩn: `src/styles/default.css`.

## Quy tắc viết / sửa file Markdown để xuất PDF đúng chuẩn

Mọi file `.md` trong dự án khi cần xuất PDF **bắt buộc** tuân thủ ánh xạ sau (CSS đã map sẵn):

| Markdown | Map → HTML | Vai trò chuẩn (Điều 8) | Định dạng PDF |
|----------|-----------|------------------------|---------------|
| `#`   | h1 | **Chương** (Text Level 1) | 18pt Bold (**chảy liên tục, KHÔNG ép sang trang** — xem ghi chú) |
| `##`  | h2 | **Khoản** (Text Level 2)  | 16pt Bold, cách trên 12pt |
| `###` | h3 | **Điều** (Text Level 3)   | 11pt **Bold Italic**, cách trên 12pt |
| `####`| h4 | Tiêu đề con               | 14pt Bold |

> **Về ngắt trang:** Mặc định mọi tài liệu **chảy liên tục** — `#` (Chương) KHÔNG tự sang
> trang mới, để tránh lãng phí giấy với tài liệu nhiều mục ngắn. Nếu cần đúng chuẩn "New Page"
> mỗi Chương (văn bản hành chính), thêm `--css "src/styles/pagebreak.css"` khi xuất.

### 3 điều kiện cốt lõi

1. **Tiêu đề đúng cấp & tuần tự.** Đi từ `#` → `##` → `###`, KHÔNG nhảy cấp
   (không dùng `###` khi chưa có `##` cha). Mỗi `#` luôn bắt đầu trang mới — chỉ
   dùng cho chương/mục lớn, không dùng cho mục nhỏ.
2. **Tiêu đề tài liệu đặt ở frontmatter `title:`**, KHÔNG viết bằng `#` trong nội dung:
   ```markdown
   ---
   title: "Tên tài liệu"
   ---
   ```
3. **Dòng ghi chú / lưu ý dùng blockquote `>`** (không viết thành đoạn thường) →
   tự ra chữ 9pt màu đỏ, in nghiêng (Điều 8, STT 8):
   ```markdown
   > Ghi chú: nội dung lưu ý.
   ```

### Quy ước khác

- **Keyword in đậm** bằng `**...**` ("Bold khi là Keyword" — STT 7).
- **Bảng** dùng cú pháp bảng Markdown chuẩn; hàng đầu tự thành header 11pt Bold và
  **tự lặp lại khi bảng tràn trang** (Repeat Header Row — STT 9). Không cần làm gì thêm.
- **Sơ đồ** bọc trong code block nhãn ` ```mermaid ` → tự render, vừa khít trang.
- **KHÔNG tự viết "Mục lục" thủ công** trong file. Hệ thống có TOC tự động (bỏ cờ
  `--no-toc` khi muốn có mục lục).

## Lệnh xuất

```bash
# PDF mặc định — chảy liên tục (dùng cho hầu hết tài liệu)
node src/cli.js "<file>.md" --margin 20mm,20mm,20mm,20mm

# PDF chuẩn hành chính — mỗi Chương "#" sang trang mới (Điều 8 STT 3)
node src/cli.js "<file>.md" --css "src/styles/pagebreak.css" --margin 20mm,20mm,20mm,20mm

# DOCX
node src/cli.js "<file>.md" --docx
```

- `default.css` luôn được nạp sẵn — KHÔNG cần truyền `--css "src/styles/default.css"`.
  `--css` chỉ dùng cho file override (vd `pagebreak.css`), nội dung được nối *sau* default nên ghi đè được.
- **Mặc định chảy liên tục.** Chỉ thêm `--css "src/styles/pagebreak.css"` khi cần mỗi Chương 1 trang.
- Margin chuẩn: **văn bản hành chính = 20mm**, **mẫu biểu = 10mm** (Điều 6).
- `--no-toc` để tắt mục lục tự động; `--title` để ghi đè tiêu đề tài liệu.

## Chuyển sơ đồ trong file MD (skill `diagram`)

**Khi người dùng nói "nhờ bạn chuyển" (sơ đồ / diagram trong file .md):** dùng skill
`diagram` để vẽ lại thành ảnh và nhúng vào file md — KHÔNG để sơ đồ dạng ASCII/mermaid thô.

Quy trình:
1. Tìm các khối sơ đồ trong file .md (block ```` ``` ```` ASCII art, hoặc ```` ```mermaid ````).
2. Với mỗi sơ đồ, viết file `.excalidraw` (JSON tay, theo skill `diagram`) vào thư mục `diagrams/`.
3. Render ra PNG:
   `cd C:/Users/dophamnguyen/.claude/skills/diagram/references && ./.venv/Scripts/python.exe render_excalidraw.py "<đường-dẫn>.excalidraw"`
   (venv đã cài sẵn — KHÔNG cần `uv`; render cần mạng tới esm.sh, lần đầu có thể chậm/timeout → chạy lại là được.)
4. Đọc lại PNG để tự kiểm tra (vòng render-verify bắt buộc của skill).
5. **Thay khối sơ đồ thô** trong .md bằng `![mô tả](diagrams/<tên>.png)` (đường dẫn tương đối).
   Cả PDF (puppeteer) lẫn DOCX (pandoc `--embed-resources`) đều nhúng được ảnh local này.

> Ảnh PNG/SVG đặt trong `diagrams/`. File `.excalidraw` giữ lại để sửa sau. Đây cũng là cách
> khắc phục hạn chế mermaid không render trong DOCX: chuyển sơ đồ → PNG rồi nhúng.

## Khi sửa CSS (bản PDF)

`src/styles/default.css` được map 1-1 với bảng Điều 8 (mỗi rule có comment STT tương ứng).
Khi đổi định dạng, sửa đúng rule đã chú thích, không phá ánh xạ heading ↔ cấp văn bản ở trên.

## Bản Word (.docx) — `src/styles/reference.docx`

Bản DOCX xuất bằng **pandoc** + template `src/styles/reference.docx`. Định dạng (cỡ chữ,
đậm/nghiêng, màu, spacing) nằm trong `word/styles.xml` BÊN TRONG file .docx này — đã chỉnh
khớp Điều 8 (đơn vị: `w:sz` = pt×2 half-point; `w:spacing` before/after = pt×20 twips):

| Style Word | Vai trò | sz | Đậm/Nghiêng | Before/After |
|------------|---------|----|-----|--------------|
| `Title`    | Tiêu đề chính | 40 (20pt) | B | 0 / 0 |
| `Heading1` | Chương | 36 (18pt) | B | 0 / 0 |
| `Heading2` | Khoản  | 32 (16pt) | B | 12pt / 0 |
| `Heading3` | Điều   | 22 (11pt) | B + I | 12pt / 0 |
| `Heading4` | Tiêu đề con | 28 (14pt) | B | 0 / 0 |
| `BodyText` | Nội dung | 22 (11pt) | — | 6pt / 0 |

Màu chữ heading = `1F2937` (đen), font Calibri. Để sửa lại: giải nén `word/styles.xml`,
chỉnh `<w:rPr>` / `<w:spacing>` của style tương ứng, rồi nén lại đúng entry (dùng
`System.IO.Compression` qua PowerShell — `zip` CLI không có trên máy này).

**Bỏ "Don't add space between paragraphs of the same style":** pandoc luôn tự thêm
`<w:contextualSpacing/>` vào BodyText/Title (kể cả khi reference.docx đã gỡ). Vì vậy
`converter-docx.js` có bước hậu xử lý `stripContextualSpacing()` chạy SAU pandoc để gỡ
phần tử này khỏi `word/styles.xml` trong file xuất ra. **Lưu ý:** phải ĐÓNG file .docx
trong Word trước khi xuất lại, nếu không file bị khóa → pandoc/bước gỡ sẽ lỗi.

**Code block nền tối kiểu IDE (giống PDF):**
- `--highlight-style breezedark` (theme tối, token màu sáng kiểu IDE).
- **reference.docx KHÔNG được chứa style token (`*Tok`) hay `SourceCode`/`VerbatimChar`** —
  nếu có, pandoc dùng style cũ và BỎ QUA `--highlight-style`. Đã xóa sạch khỏi reference.docx.
- pandoc tự sinh style `SourceCode` nhưng KHÔNG có nền → bước hậu xử lý cùng hàm
  (`stripContextualSpacing`) inject nền tối `#232629` + font Consolas 9pt + light text vào style
  `SourceCode` của file xuất ra. Token màu (Keyword/String/DataType…) do breezedark lo.

**Hạn chế:** pandoc KHÔNG render sơ đồ `mermaid` → trong DOCX chúng ra dạng **chữ thô**.
Bản PDF (puppeteer) thì render bình thường. Tài liệu nhiều sơ đồ nên ưu tiên xuất PDF.
