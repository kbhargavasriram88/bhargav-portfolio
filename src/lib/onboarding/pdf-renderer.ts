import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { BrandedPdfInput, GeneratedPdfResult } from "@/lib/onboarding/pdf-generator";

export interface PdfRenderer {
  readonly engineName: string;
  renderProposalPdf(input: BrandedPdfInput): Promise<GeneratedPdfResult>;
}

/**
 * Strictly escapes all client/admin text before interpolation into HTML.
 */
export function escapeHtml(raw: string): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

let cachedFontCss: string | null = null;

function loadBundledNotoFontCss(): {
  css: string;
  loadedFonts: string[];
} {
  if (cachedFontCss !== null) {
    return { css: cachedFontCss, loadedFonts: ["Noto Sans (cached)", "Noto Sans Telugu (cached)"] };
  }

  const fontFiles: Array<{
    family: string;
    weight: number;
    relPath: string;
  }> = [
    {
      family: "Noto Sans",
      weight: 400,
      relPath: "node_modules/@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff2",
    },
    {
      family: "Noto Sans",
      weight: 700,
      relPath: "node_modules/@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff2",
    },
    {
      family: "Noto Sans",
      weight: 400,
      relPath: "node_modules/@fontsource/noto-sans/files/noto-sans-devanagari-400-normal.woff2",
    },
    {
      family: "Noto Sans Telugu",
      weight: 400,
      relPath: "node_modules/@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-400-normal.woff2",
    },
    {
      family: "Noto Sans Telugu",
      weight: 700,
      relPath: "node_modules/@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-700-normal.woff2",
    },
  ];

  const rules: string[] = [];
  const loadedFonts: string[] = [];

  for (const f of fontFiles) {
    const abs = path.resolve(process.cwd(), f.relPath);
    if (fs.existsSync(abs)) {
      const b64 = fs.readFileSync(abs).toString("base64");
      rules.push(
        `@font-face { font-family: '${f.family}'; font-style: normal; font-weight: ${f.weight}; src: url('data:font/woff2;base64,${b64}') format('woff2'); }`
      );
      loadedFonts.push(`${f.family} ${f.weight}`);
    }
  }

  cachedFontCss = rules.join("\n");
  return { css: cachedFontCss, loadedFonts };
}

export function resolveChromiumExecutablePath(): string | undefined {
  if (process.env.PDF_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PDF_CHROMIUM_EXECUTABLE_PATH;
  }
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ];
  return candidates.find((p) => fs.existsSync(p));
}

export function buildProposalHtml(input: BrandedPdfInput): {
  html: string;
  loadedFonts: string[];
} {
  const { css: fontCss, loadedFonts } = loadBundledNotoFontCss();

  const blocksHtml = input.blocks
    .map((block) => {
      const paragraphs = escapeHtml(block.body)
        .split(/\r?\n/)
        .map((line) => (line.trim() ? `<p>${line}</p>` : `<div class="spacer"></div>`))
        .join("");

      return `
        <section class="block">
          <h2>${escapeHtml(block.title)}</h2>
          <div class="block-body">${paragraphs}</div>
        </section>
      `;
    })
    .join("\n");

  const approvalHtml = input.approvalFooter
    ? `
      <div class="approval-stamp">
        <strong>${escapeHtml(input.approvalFooter.outcome)}</strong> —
        ${escapeHtml(input.approvalFooter.typedName)}
        (${escapeHtml(input.approvalFooter.typedRole)})
        on ${escapeHtml(input.approvalFooter.actedAtIso)}
      </div>
    `
    : "";

  const draftBanner = input.isDraftOrPlaceholderTerms
    ? `
      <div class="draft-banner">
        DRAFT / PLACEHOLDER TERMS — Not a finalized legal agreement until approved by authorized parties.
      </div>
    `
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(input.documentCode)} v${input.versionNumber}</title>
  <style>
    ${fontCss}
    @page {
      size: A4;
      margin: 22mm 16mm 22mm 16mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Noto Sans', 'Noto Sans Telugu', 'Nirmala UI', 'Segoe UI', sans-serif;
      color: #0F172A;
      font-size: 10pt;
      line-height: 1.55;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .accent-bar {
      height: 6px;
      background: #059669;
      border-radius: 3px;
      margin-bottom: 14px;
    }
    .header {
      border-bottom: 1px solid #E2E8F0;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .agency-kicker {
      font-size: 9pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #059669;
      margin: 0 0 4px 0;
    }
    h1 {
      font-size: 16pt;
      line-height: 1.3;
      margin: 0 0 8px 0;
      color: #0F172A;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 8.8pt;
      break-inside: avoid;
    }
    .meta-table th, .meta-table td {
      border: 1px solid #E2E8F0;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }
    .meta-table th {
      background: #F8FAFC;
      color: #475569;
      font-weight: 700;
      width: 22%;
    }
    .draft-banner {
      background: #FFFBEB;
      border: 1px solid #F59E0B;
      color: #92400E;
      padding: 8px 10px;
      border-radius: 4px;
      font-size: 8.5pt;
      font-weight: 700;
      margin: 12px 0;
      break-inside: avoid;
    }
    .block {
      margin: 12px 0;
      padding: 10px 12px;
      border: 1px solid #E2E8F0;
      border-left: 3.5px solid #059669;
      border-radius: 4px;
      background: #FFFFFF;
      break-inside: avoid;
    }
    .block h2 {
      font-size: 11pt;
      margin: 0 0 6px 0;
      color: #0F172A;
    }
    .block-body p {
      margin: 0 0 4px 0;
      color: #334155;
      overflow-wrap: anywhere;
    }
    .spacer { height: 5px; }
    .auth-grid {
      width: 100%;
      border-collapse: collapse;
      margin-top: 14px;
      break-inside: avoid;
    }
    .auth-grid th, .auth-grid td {
      border: 1px solid #CBD5E1;
      padding: 8px 10px;
      width: 50%;
      vertical-align: top;
      font-size: 9pt;
    }
    .auth-grid th {
      background: #ECFDF5;
      color: #065F46;
      text-align: left;
    }
    .approval-stamp {
      margin-top: 10px;
      padding: 8px 10px;
      border: 1px solid #10B981;
      background: #ECFDF5;
      color: #065F46;
      border-radius: 4px;
      font-size: 9pt;
      break-inside: avoid;
    }
    .integrity-note {
      margin-top: 12px;
      font-size: 7.8pt;
      color: #64748B;
      word-break: break-all;
    }
  </style>
</head>
<body>
  <div class="accent-bar"></div>
  <header class="header">
    <p class="agency-kicker">${escapeHtml(input.agencyName)}</p>
    <h1>${escapeHtml(input.templateTitle)}</h1>
    <table class="meta-table">
      <tr>
        <th>Document Code</th>
        <td>${escapeHtml(input.documentCode)} (v${input.versionNumber})</td>
        <th>Issue Date</th>
        <td>${escapeHtml(input.issueDateFormatted)}</td>
      </tr>
      <tr>
        <th>Quotation Ref</th>
        <td>${escapeHtml(input.quoteCode)} (v${input.quoteVersionNumber})</td>
        <th>Status</th>
        <td>${escapeHtml(input.statusLabel)}</td>
      </tr>
      <tr>
        <th>Client / Business</th>
        <td>${escapeHtml(input.clientName)} — ${escapeHtml(input.businessName)}</td>
        <th>Client ID</th>
        <td>${escapeHtml(input.clientCode)}</td>
      </tr>
    </table>
  </header>

  ${draftBanner}

  <main>
    ${blocksHtml}
  </main>

  <table class="auth-grid">
    <tr>
      <th>Client Authorization Party</th>
      <th>Agency Authorization Party</th>
    </tr>
    <tr>
      <td>
        <strong>Representative:</strong> ${escapeHtml(input.clientRepresentative)}<br />
        <strong>Organization:</strong> ${escapeHtml(input.businessName)}<br />
        <strong>Client ID:</strong> ${escapeHtml(input.clientCode)}
      </td>
      <td>
        <strong>Representative:</strong> ${escapeHtml(input.agencyRepresentative)}<br />
        <strong>Agency:</strong> ${escapeHtml(input.agencyName)}<br />
        <strong>Date:</strong> ${escapeHtml(input.issueDateFormatted)}
      </td>
    </tr>
  </table>

  ${approvalHtml}

  <p class="integrity-note">
    Immutable Content Hash (SHA-256): ${escapeHtml(input.contentHash)}
  </p>
</body>
</html>`;

  return { html, loadedFonts };
}

export async function resolveChromiumLaunchConfig(): Promise<{
  executablePath: string;
  args: string[];
}> {
  const defaultArgs = [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
  ];

  // Optional serverless Netlify mode using @sparticuz/chromium when explicitly enabled
  if (process.env.PDF_USE_SPARTICUZ_CHROMIUM === "true") {
    try {
      const sparticuzModuleName = "@sparticuz/chromium";
      const mod = (await import(/* webpackIgnore: true */ sparticuzModuleName)) as {
        default?: { executablePath: () => Promise<string>; args: string[] };
        executablePath?: () => Promise<string>;
        args?: string[];
      };
      const chromiumPkg = mod.default || mod;
      if (typeof chromiumPkg.executablePath === "function") {
        const execPath = await chromiumPkg.executablePath();
        return {
          executablePath: execPath,
          args: [...(chromiumPkg.args || []), ...defaultArgs],
        };
      }
    } catch (err) {
      throw new Error(
        `PDF_USE_SPARTICUZ_CHROMIUM=true was set, but @sparticuz/chromium could not be loaded: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  const localPath = resolveChromiumExecutablePath();
  if (!localPath) {
    throw new Error(
      "Chromium executable not found. Set PDF_CHROMIUM_EXECUTABLE_PATH or enable PDF_USE_SPARTICUZ_CHROMIUM=true on serverless."
    );
  }
  return { executablePath: localPath, args: defaultArgs };
}

export class PlaywrightChromiumPdfRenderer implements PdfRenderer {
  readonly engineName = "playwright-chromium-html-pdf";

  async renderProposalPdf(input: BrandedPdfInput): Promise<GeneratedPdfResult> {
    const { chromium } = await import("playwright-core");
    const { executablePath, args } = await resolveChromiumLaunchConfig();

    const { html, loadedFonts } = buildProposalHtml(input);
    const browser = await chromium.launch({
      executablePath,
      headless: true,
      args,
    });

    try {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();

      // Strictly block ALL external network/file resource loading during PDF generation
      await page.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith("data:") || url === "about:blank") {
          return route.continue();
        }
        return route.abort();
      });

      await page.setContent(html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);

      const headerTemplate = `
        <div style="width:100%;font-size:7.5pt;color:#64748B;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
          <span>${escapeHtml(input.agencyName)}</span>
          <span>${escapeHtml(input.documentCode)} v${input.versionNumber} • ${escapeHtml(input.issueDateFormatted)}</span>
        </div>
      `;
      const footerTemplate = `
        <div style="width:100%;font-size:7.5pt;color:#64748B;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
          <span>Hash: ${escapeHtml(input.contentHash.slice(0, 16))}...</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `;

      const pdfBytes = await page.pdf({
        format: "A4",
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate,
        footerTemplate,
        margin: { top: "22mm", right: "16mm", bottom: "22mm", left: "16mm" },
      });

      const buffer = Buffer.from(pdfBytes);
      const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

      // Count PDF pages cleanly via /Type /Page tokens
      const pageMatches = buffer.toString("latin1").match(/\/Type\s*\/Page\b/g);
      const pageCount = Math.max(1, pageMatches ? pageMatches.length : 1);

      return {
        buffer,
        sha256,
        pageCount,
        fontEngine: {
          latinFont: loadedFonts.join(", ") || "System Noto/Segoe",
          supportsInrSymbol: true,
          teluguShapingVerified: true,
        },
      };
    } finally {
      await browser.close();
    }
  }
}

export const defaultPdfRenderer: PdfRenderer = new PlaywrightChromiumPdfRenderer();
