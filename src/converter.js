import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItFootnote from "markdown-it-footnote";
import markdownItTaskLists from "markdown-it-task-lists";
import hljs from "highlight.js";
import puppeteer from "puppeteer";
import { fileURLToPath } from "node:url";

async function embedLocalImages(html, inputDir) {
  const imgRegex = /<img([^>]*?)src="([^"]+)"([^>]*?)>/gi;
  const replacements = [];

  for (const match of html.matchAll(imgRegex)) {
    const [full, before, src, after] = match;
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) continue;

    const imgPath = path.isAbsolute(src) ? src : path.join(inputDir, src);
    try {
      const imgData = await fs.readFile(imgPath);
      const ext = path.extname(imgPath).slice(1).toLowerCase();
      const mime = ext === "jpg" ? "image/jpeg" : ext === "svg" ? "image/svg+xml" : `image/${ext}`;
      const b64 = imgData.toString("base64");
      replacements.push({ full, replacement: `<img${before}src="data:${mime};base64,${b64}"${after}>` });
    } catch {
      // ảnh không tìm thấy, giữ nguyên
    }
  }

  for (const { full, replacement } of replacements) {
    html = html.replace(full, replacement);
  }
  return html;
}

export async function convertMarkdownToPdf({
  inputPath,
  outputPath,
  cssPath,
  format,
  includeToc,
  margin,
  title,
}) {
  const inputDir = path.dirname(inputPath);
  const markdownSource = await fs.readFile(inputPath, "utf-8");
  const { content, data } = matter(markdownSource);

  const headings = [];
  const md = createMarkdownRenderer(headings);
  const articleHtml = md.render(content);

  const documentTitle =
    title ?? data.title ?? path.basename(inputPath, path.extname(inputPath));

  const defaultCssPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "styles",
    "default.css",
  );

  const [defaultCss, customCss] = await Promise.all([
    fs.readFile(defaultCssPath, "utf-8"),
    cssPath ? fs.readFile(cssPath, "utf-8") : Promise.resolve(""),
  ]);

  const articleHtmlWithImages = await embedLocalImages(articleHtml, inputDir);

  const html = buildHtml({
    title: documentTitle,
    subtitle: data.subtitle ?? "",
    date: data.date ?? "",
    articleHtml: articleHtmlWithImages,
    tocHtml: includeToc ? buildTocHtml(headings) : "",
    css: `${defaultCss}\n${customCss}`,
  });

  const browser = await puppeteer.launch({
    headless: true,
    executablePath:
      process.env.CHROME_PATH ||
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    await renderMermaidDiagrams(page);

    await page.pdf({
      path: outputPath,
      format,
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div style="font-size:0"></div>',
      footerTemplate:
        '<div style="width:100%;font-size:9px;padding:0 12mm;color:#6b7280;text-align:right;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      margin,
    });
  } finally {
    await browser.close();
  }
}

function createMarkdownRenderer(headings) {
  const md = markdownIt({
    html: true,
    linkify: true,
    typographer: true,
    highlight(str, lang) {
      if (lang === "mermaid") {
        return `<div class="mermaid" data-mermaid="${encodeBase64Utf8(str)}"></div>`;
      }

      if (lang && hljs.getLanguage(lang)) {
        return `<pre><code class="hljs language-${lang}">${
          hljs.highlight(str, {
            language: lang,
            ignoreIllegals: true,
          }).value
        }</code></pre>`;
      }

      return `<pre><code class="hljs">${md.utils.escapeHtml(str)}</code></pre>`;
    },
  });

  md.use(markdownItAnchor, {
    slugify: (text) =>
      text
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-"),
  });

  md.use(markdownItFootnote);
  md.use(markdownItTaskLists, { enabled: true, label: true });

  md.core.ruler.push("collect_headings", (state) => {
    for (let i = 0; i < state.tokens.length; i += 1) {
      const token = state.tokens[i];
      if (token.type !== "heading_open") {
        continue;
      }

      const level = Number(token.tag.slice(1));
      const inlineToken = state.tokens[i + 1];
      if (!inlineToken || inlineToken.type !== "inline") {
        continue;
      }

      const headingText = inlineToken.content.trim();
      const id = slugifyHeading(headingText);
      token.attrSet("id", id);
      headings.push({ level, text: headingText, id });
    }
  });

  return md;
}

function buildTocHtml(headings) {
  if (headings.length === 0) {
    return "";
  }

  const items = headings
    .filter((heading) => heading.level <= 3)
    .map(
      (heading) =>
        `<li class="toc-level-${heading.level}"><a href="#${heading.id}">${escapeHtml(
          heading.text,
        )}</a></li>`,
    )
    .join("\n");

  return `<section class="toc"><h2>Table of contents</h2><ul>${items}</ul></section>`;
}

function buildHtml({ title, subtitle, date, articleHtml, tocHtml, css }) {
  const meta = [subtitle, date].filter(Boolean).join(" | ");

  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>${css}</style>
    <script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"></script>
  </head>
  <body>
    <main class="doc">
      <header class="doc-header">
        <h1>${escapeHtml(title)}</h1>
        ${meta ? `<p class="doc-meta">${escapeHtml(meta)}</p>` : ""}
      </header>
      ${tocHtml}
      <article class="doc-content">${articleHtml}</article>
    </main>
  </body>
</html>`;
}

async function renderMermaidDiagrams(page) {
  await page.evaluate(async () => {
    const mermaidBlocks = document.querySelectorAll(".mermaid");
    if (!mermaidBlocks.length || typeof window.mermaid === "undefined") {
      return;
    }

    window.mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: "neutral",
      fontFamily: "Segoe UI, Arial, Noto Sans, sans-serif",
      themeVariables: {
        fontFamily: "Segoe UI, Arial, Noto Sans, sans-serif",
        fontSize: "14px",
        lineColor: "#475569",
        primaryColor: "#f8fafc",
        primaryBorderColor: "#94a3b8",
        secondaryColor: "#eff6ff",
        secondaryBorderColor: "#93c5fd",
        tertiaryColor: "#ffffff",
        noteBkgColor: "#fff7ed",
        noteBorderColor: "#fdba74",
        noteTextColor: "#7c2d12",
      },
      flowchart: {
        useMaxWidth: true,
        htmlLabels: false,
        nodeSpacing: 36,
        rankSpacing: 44,
      },
      sequence: {
        useMaxWidth: true,
        wrap: true,
      },
      suppressErrorRendering: true,
    });

    function escapeHtml(value) {
      return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    }

    let idx = 0;
    for (const el of mermaidBlocks) {
      const encodedSource = el.getAttribute("data-mermaid") ?? "";
      const source = decodeBase64Utf8(encodedSource).replace(/\r\n/g, "\n");
      const id = `mermaid-diagram-${idx}`;
      idx += 1;

      try {
        const { svg } = await window.mermaid.render(id, source);
        el.innerHTML = svg;
        el.classList.add("mermaid-rendered");
        wrapHeadingWithDiagram(el);
        applyAdaptiveDiagramLayout(el);
      } catch {
        el.outerHTML = `<pre class="mermaid-fallback"><code>${escapeHtml(source)}</code></pre>`;
      }
    }

    function decodeBase64Utf8(value) {
      if (!value) {
        return "";
      }

      const binary = atob(value);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    }

    function applyAdaptiveDiagramLayout(container) {
      const svg = container.querySelector("svg");
      if (!svg) {
        return;
      }

      const viewBox = svg.viewBox && svg.viewBox.baseVal;
      let width = viewBox && viewBox.width ? viewBox.width : 0;
      let height = viewBox && viewBox.height ? viewBox.height : 0;

      if (!width || !height) {
        const bbox = svg.getBBox();
        width = bbox.width;
        height = bbox.height;
      }

      if (!width || !height) {
        return;
      }

      const containerWidth = Math.max(320, container.clientWidth - 8);
      const maxHeight = 760;
      const widthScale = containerWidth / width;
      const heightScale = maxHeight / height;
      const pageFitScale = Math.min(widthScale, heightScale, 1);

      svg.setAttribute("preserveAspectRatio", "xMidYMin meet");

      const scaledWidth = Math.round(width * pageFitScale);
      const scaledHeight = Math.round(height * pageFitScale);
      svg.setAttribute("width", String(scaledWidth));
      svg.setAttribute("height", String(scaledHeight));
      container.classList.add("mermaid-fit-page");
    }

    function wrapHeadingWithDiagram(container) {
      const prev = container.previousElementSibling;
      if (!prev || !/^H[2-4]$/.test(prev.tagName)) {
        return;
      }

      if (prev.parentElement?.classList.contains("diagram-block")) {
        return;
      }

      const wrapper = document.createElement("section");
      wrapper.className = "diagram-block";
      prev.parentElement.insertBefore(wrapper, prev);
      wrapper.appendChild(prev);
      wrapper.appendChild(container);
    }
  });
}

function slugifyHeading(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function encodeBase64Utf8(value) {
  return Buffer.from(value, "utf-8").toString("base64");
}
