import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";

const execFileAsync = promisify(execFile);

async function runPsScript(scriptContent, docxPath) {
  const scriptPath = path.join(os.tmpdir(), `md2pdf-ps-${Date.now()}.ps1`);
  await fs.writeFile(scriptPath, scriptContent, "utf-8");
  try {
    await execFileAsync("powershell.exe", [
      "-NoProfile", "-ExecutionPolicy", "Bypass",
      "-File", scriptPath, "-Docx", docxPath,
    ]);
  } finally {
    await fs.rm(scriptPath, { force: true });
  }
}

// Script 1: fix styles.xml (contextualSpacing, SourceCode) + numbering.xml (bullet → dash, indent)
const SCRIPT_STYLES = [
  "param([string]$Docx)",
  "$ErrorActionPreference='Stop'",
  "Add-Type -AssemblyName System.IO.Compression",
  "Add-Type -AssemblyName System.IO.Compression.FileSystem",
  "$zip=[System.IO.Compression.ZipFile]::Open($Docx,'Update')",
  "$e=$zip.GetEntry('word/styles.xml')",
  "$r=New-Object System.IO.StreamReader($e.Open())",
  "$xml=$r.ReadToEnd();$r.Close()",
  "$xml=$xml -replace '<w:contextualSpacing\\s*/>',''",
  "$sc='<w:style w:customStyle=\"1\" w:styleId=\"SourceCode\" w:type=\"paragraph\"><w:name w:val=\"Source Code\"/><w:basedOn w:val=\"Normal\"/><w:link w:val=\"VerbatimChar\"/><w:pPr><w:shd w:val=\"clear\" w:color=\"auto\" w:fill=\"232629\"/><w:spacing w:before=\"0\" w:after=\"0\" w:line=\"240\" w:lineRule=\"auto\"/><w:ind w:left=\"120\" w:right=\"120\"/></w:pPr><w:rPr><w:rFonts w:ascii=\"Consolas\" w:hAnsi=\"Consolas\" w:cs=\"Consolas\"/><w:color w:val=\"FCFCFC\"/><w:sz w:val=\"18\"/><w:szCs w:val=\"18\"/></w:rPr></w:style>'",
  "$xml=$xml -replace '(?s)<w:style[^>]*w:styleId=\"SourceCode\".*?</w:style>',$sc",
  "$e.Delete()",
  "$n=$zip.CreateEntry('word/styles.xml')",
  "$w=New-Object System.IO.StreamWriter($n.Open(),(New-Object System.Text.UTF8Encoding($false)))",
  "$w.Write($xml);$w.Close()",
  "$eNum=$zip.GetEntry('word/numbering.xml')",
  "if ($eNum) {",
  "  $rNum=New-Object System.IO.StreamReader($eNum.Open())",
  "  $xmlNum=$rNum.ReadToEnd();$rNum.Close()",
  // Replace all bullet chars with dash
  "  $xmlNum=$xmlNum -replace '(<w:numFmt w:val=\"bullet\"\\s*/>\\s*<w:lvlText w:val=\")[^\"]+(\"\\s*/>)','$1-$2'",
  // Remove Symbol font (bullet char font)
  "  $xmlNum=$xmlNum -replace '<w:rFonts w:ascii=\"Symbol\"[^>]*/>',''",
  // Fix indentation: dash at 480 twips (= left 720 - hanging 240), text wraps at 720
  "  $xmlNum=$xmlNum -replace '(?s)(<w:lvl w:ilvl=\"0\">\\s*<w:numFmt w:val=\"bullet\"\\s*/>\\s*<w:lvlText w:val=\"-\"\\s*/>.*?<w:pPr>\\s*)<w:ind w:left=\"\\d+\" w:hanging=\"\\d+\"\\s*/>','$1<w:ind w:left=\"720\" w:hanging=\"240\" />'",
  "  $eNum.Delete()",
  "  $nNum=$zip.CreateEntry('word/numbering.xml')",
  "  $wNum=New-Object System.IO.StreamWriter($nNum.Open(),(New-Object System.Text.UTF8Encoding($false)))",
  "  $wNum.Write($xmlNum);$wNum.Close()",
  "}",
  "$zip.Dispose()",
].join("\n");

// Script 2: indent body paragraphs under Heading3 (Điều) so content aligns with heading text
// Bullets already have left=720, so body text also gets left=720 for consistent alignment
const SCRIPT_INDENT = [
  "param([string]$Docx)",
  "$ErrorActionPreference='Stop'",
  "Add-Type -AssemblyName System.IO.Compression.FileSystem",
  "$zip=[System.IO.Compression.ZipFile]::Open($Docx,'Update')",
  "$eDoc=$zip.GetEntry('word/document.xml')",
  "$rDoc=New-Object System.IO.StreamReader($eDoc.Open())",
  "$xmlDoc=$rDoc.ReadToEnd();$rDoc.Close()",
  "$segs=$xmlDoc -split '(?=<w:p[ >])'",
  "$inDieu=$false",
  "$sb=[System.Text.StringBuilder]::new()",
  "foreach ($seg in $segs) {",
  "  if ($seg -match '<w:pStyle w:val=\"Heading3\"') { $inDieu=$true; $null=$sb.Append($seg) }",
  "  elseif ($seg -match '<w:pStyle w:val=\"Heading1\"' -or $seg -match '<w:pStyle w:val=\"Heading2\"') { $inDieu=$false; $null=$sb.Append($seg) }",
  "  elseif ($inDieu -and $seg -match '<w:p[ >]' -and $seg -notmatch '<w:pStyle w:val=\"Heading' -and $seg -notmatch '<w:pStyle w:val=\"SourceCode\"') {",
  "    if ($seg -notmatch '<w:ind ' -and $seg -notmatch '<w:numPr>') {",
  "      if ($seg -match '<w:pPr>') { $seg=$seg -replace '(<w:pPr>)','$1<w:ind w:left=\"720\"/>' }",
  "      else { $seg=$seg -replace '(<w:p[ >][^>]*>)','$1<w:pPr><w:ind w:left=\"720\"/></w:pPr>' }",
  "    }",
  "    $null=$sb.Append($seg)",
  "  }",
  "  else { $null=$sb.Append($seg) }",
  "}",
  "$xmlDoc=$sb.ToString()",
  "$eDoc.Delete()",
  "$nDoc=$zip.CreateEntry('word/document.xml')",
  "$wDoc=New-Object System.IO.StreamWriter($nDoc.Open(),(New-Object System.Text.UTF8Encoding($false)))",
  "$wDoc.Write($xmlDoc);$wDoc.Close()",
  "$zip.Dispose()",
].join("\n");

async function postProcessDocx(docxPath) {
  await runPsScript(SCRIPT_STYLES, docxPath);
  await runPsScript(SCRIPT_INDENT, docxPath);
}

const PANDOC_PATHS = [
  "pandoc",
  "C:\\Users\\lehaanhvu\\AppData\\Local\\Pandoc\\pandoc.exe",
  "C:\\Users\\dophamnguyen\\AppData\\Local\\Pandoc\\pandoc.exe",
  "C:\\Program Files\\Pandoc\\pandoc.exe",
];

async function findPandoc() {
  for (const p of PANDOC_PATHS) {
    try {
      await execFileAsync(p, ["--version"]);
      return p;
    } catch {
      // try next
    }
  }
  throw new Error(
    "Pandoc not found. Install at https://pandoc.org/installing.html",
  );
}

export async function convertMarkdownToDocx({ inputPath, outputPath, title }) {
  const pandoc = await findPandoc();

  const source = await fs.readFile(inputPath, "utf-8");
  const { data } = matter(source);
  const documentTitle = title ?? data.title ?? path.basename(inputPath, ".md");

  const inputDir = path.dirname(inputPath);

  const args = [
    inputPath,
    "-o", outputPath,
    "--from", "markdown",
    "--to", "docx",
    "--standalone",
    `--metadata=title:${documentTitle}`,
    "--highlight-style", "breezedark",
    "--reference-doc", path.join(path.dirname(fileURLToPath(import.meta.url)), "styles", "reference.docx"),
    "--resource-path", inputDir,
    "--embed-resources",
  ];

  if (data.subtitle) args.push(`--metadata=subtitle:${data.subtitle}`);
  if (data.date) args.push(`--metadata=date:${String(data.date)}`);

  await execFileAsync(pandoc, args);
  await postProcessDocx(outputPath);
}
