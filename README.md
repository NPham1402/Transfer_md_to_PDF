# md2pdf-pro

Tool Node.js chuyen Markdown sang PDF voi bo cuc dep, phu hop tai lieu ky thuat, proposal, report.

## Tinh nang

- Chuyen `.md` sang `.pdf` bang Chromium (Puppeteer), chat luong in an cao.
- Ho tro front matter (`title`, `subtitle`, `date`).
- Tu dong tao **Table of contents** (co the tat).
- Ho tro code highlight, task list, footnote, bang bieu.
- Cho phep them CSS custom de dong bo branding.
- Footer co so trang.

## Cai dat

```bash
npm install
```

## Su dung nhanh

```bash
node src/cli.js ./docs/report.md
```

Lenh tren tao file `./docs/report.pdf`.

## CLI day du

```bash
node src/cli.js <input.md> [options]
```

Options:

- `-o, --output <file>`: duong dan file PDF output
- `--css <file>`: duong dan CSS custom
- `--format <format>`: kho giay (`A4`, `Letter`, `Legal`), mac dinh `A4`
- `--no-toc`: tat muc luc tu dong
- `--margin <top,right,bottom,left>`: le trang, mac dinh `24mm,16mm,24mm,16mm`
- `--title <title>`: ghi de tieu de tu CLI

## Vi du

```bash
node src/cli.js ./sample.md -o ./dist/sample.pdf --format A4 --margin 20mm,16mm,20mm,16mm
```

Them CSS custom:

```bash
node src/cli.js ./sample.md --css ./brand.css
```

## Front matter mau

```md
---
title: Bao cao thang 06
subtitle: Team Platform
date: 2026-06-03
---

# Tong quan

Noi dung...
```

## Dong goi thanh lenh toan cuc (tuy chon)

```bash
npm link
md2pdf-pro ./sample.md
```
