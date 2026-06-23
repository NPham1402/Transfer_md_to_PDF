#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { Command } from "commander";
import { convertMarkdownToPdf } from "./converter.js";
import { convertMarkdownToDocx } from "./converter-docx.js";

const program = new Command();

program
  .name("md2pdf-pro")
  .description("Convert Markdown files to professional PDF or DOCX documents")
  .argument("<input>", "Path to input markdown file")
  .option("-o, --output <file>", "Path to output file")
  .option("--docx", "Export to Word (.docx) instead of PDF")
  .option("--css <file>", "Optional path to custom CSS file")
  .option("--format <format>", "Paper format (A4, Letter, Legal)", "A4")
  .option("--no-toc", "Disable table of contents")
  .option(
    "--margin <top,right,bottom,left>",
    "Page margins in CSS units. Example: 20mm,15mm,20mm,15mm",
    "24mm,16mm,24mm,16mm",
  )
  .option("--title <title>", "Override document title")
  .action(async (input, options) => {
    try {
      const inputPath = path.resolve(input);

      if (!fs.existsSync(inputPath)) {
        throw new Error(`Input file not found: ${inputPath}`);
      }

      if (path.extname(inputPath).toLowerCase() !== ".md") {
        throw new Error("Input file must have a .md extension");
      }

      const ext = options.docx ? ".docx" : ".pdf";
      const outputPath = options.output
        ? path.resolve(options.output)
        : path.join(
            path.dirname(inputPath),
            `${path.basename(inputPath, ".md")}${ext}`,
          );

      if (options.docx) {
        await convertMarkdownToDocx({ inputPath, outputPath, title: options.title });
        console.log(`DOCX created successfully: ${outputPath}`);
      } else {
        const margin = parseMargin(options.margin);
        await convertMarkdownToPdf({
          inputPath,
          outputPath,
          cssPath: options.css ? path.resolve(options.css) : null,
          format: options.format,
          includeToc: options.toc,
          margin,
          title: options.title,
        });
        console.log(`PDF created successfully: ${outputPath}`);
      }
    } catch (error) {
      console.error(`Conversion failed: ${error.message}`);
      process.exitCode = 1;
    }
  });

program.parse(process.argv);

function parseMargin(value) {
  const parts = value.split(",").map((part) => part.trim());
  if (parts.length !== 4 || parts.some((part) => part.length === 0)) {
    throw new Error(
      "Invalid margin format. Use: top,right,bottom,left (e.g. 20mm,15mm,20mm,15mm)",
    );
  }

  return {
    top: parts[0],
    right: parts[1],
    bottom: parts[2],
    left: parts[3],
  };
}
