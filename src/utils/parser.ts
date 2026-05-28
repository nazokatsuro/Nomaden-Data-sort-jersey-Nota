import { jsPDF } from "jspdf";
import { PlayerJersey, SPKConfig } from "../types";
import XLSX from "xlsx-js-style";

/**
 * Generates a standard v4 UUID-like unique string for React keys.
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

/**
 * Robust Client-side Regex Parser to convert raw WhatsApp order texts into a structured Jersey List.
 * It detects names, shirt numbers, shirt sizes, and optional annotations.
 */
export function parseLocalJerseyText(rawText: string): PlayerJersey[] {
  const lines = rawText.split(/\r?\n/);
  const result: PlayerJersey[] = [];

  lines.forEach((line) => {
    let cleanLine = line.trim();
    if (!cleanLine) return;

    // Skip helper/header lines
    const lowerLine = cleanLine.toLowerCase();
    if (
      lowerLine.includes("nama pemain") ||
      lowerLine.includes("no punggung") ||
      lowerLine.includes("berikut data pesanan") || // Skip WhatsApp intro lines
      (lowerLine.includes("nama") && lowerLine.includes("ukuran")) ||
      (lowerLine.includes("no") && lowerLine.includes("nama") && lowerLine.includes("ukuran"))
    ) {
      return;
    }

    // Normalize brackets (square/curly to standard parentheses)
    cleanLine = cleanLine
      .replace(/[\[\{]/g, "(")
      .replace(/[\]\}]/g, ")");

    // 1. Sweep prefix delimiters (colons, semicolons, commas, dots, dashes, stars, pipes, etc.) at the very beginning of the line
    cleanLine = cleanLine.replace(/^[\s\*:\-.,;=_|/]+/, "");

    // 2. Remove leading list/number bulleting e.g. "1. ", "02. ", "3) ", "1: ", "10 - ", "(5) ", ": "
    cleanLine = cleanLine.replace(/^\s*\(\s*\d+\s*\)[\.\)\-:\s]*/, ""); // Matches (1) or (1): at start
    cleanLine = cleanLine.replace(/^\s*\d+[\.\)\-:\s]+\s*/, "");       // Matches 1. or 2) or 1: or 3 -

    // 3. Sweep prefix delimiters a second time in case they were after the bullet digits
    cleanLine = cleanLine.replace(/^[\s\*:\-.,;=_|/]+/, "");

    // Pre-parse: Convert jersey superscript variations for shirt numbers (e.g. 16 p² / 16 p2 / 16p2 / 16p² to 16⁰²)
    cleanLine = cleanLine
      .replace(/(\d+)\s*p²(?!\w)/gi, "$1⁰²")
      .replace(/(\d+)\s*p2(?!\w)/gi, "$1⁰²")
      .replace(/(\d+)\s*p³(?!\w)/gi, "$1⁰³")
      .replace(/(\d+)\s*p3(?!\w)/gi, "$1⁰³");

    // Modern local "AI Correction" layer for common size typos
    // Example: '3x1' -> '3XL', '10x1' -> '10XL', 'xxl' -> 'XXL', etc.
    // 1. Parenthesized corrections first
    cleanLine = cleanLine
      .replace(/\s*\(\s*(\d+)(?:x1|xl)\s*\)/gi, " ($1XL)")
      .replace(/\s*\(\s*(x1|xl)\s*\)/gi, " (XL)")
      .replace(/\s*\(\s*(xx1|2x1|xxl|2xl)\s*\)/gi, " (XXL)")
      .replace(/\s*\(\s*(3x1|xxxl|3xl)\s*\)/gi, " (3XL)");

    // 2. Standalone word boundaries corrections
    cleanLine = cleanLine
      .replace(/\b(\d+)(?:x1|xl)\b/gi, "$1XL")
      .replace(/\b(x1|xl)\b/gi, "XL")
      .replace(/\b(xx1|2x1|xxl|2xl)\b/gi, "XXL")
      .replace(/\b(3x1|xxxl|3xl)\b/gi, "3XL");

    let detectedName = "";
    let detectedNumber = "-";
    let detectedSize = "L"; // default support
    let detectedNotes = "";

    // A. Detect explicit "no name" or "tanpa nama"
    let hasNoNameExplicitly = false;
    const noNameRegex = /\b(tanpa\s*nama|tanpa\s*nma|tanpa_nama|no\s*name|no_name|-\s*-)\b/i;
    if (noNameRegex.test(cleanLine)) {
      hasNoNameExplicitly = true;
      cleanLine = cleanLine.replace(noNameRegex, "").trim();
    }

    // B. Notes keywords extraction (kiper, keeper, lengan panjang, panjang, pendek, etc.)
    const notesKeywords = [
      { regex: /(lengan\s*panjang|panjang|pjg)/i, value: "Lengan Panjang" },
      { regex: /(lengan\s*pendek|pendek|pdk)/i, value: "Lengan Pendek" },
      { regex: /(goalkeeper|goolkeeper|keeper|kiper|gk|gpr|gkp)/i, value: "Kiper" },
      { regex: /(celana|cln)/i, value: "Celana" },
      { regex: /(dewasa\s*slim|slimfit|slim\s*fit|slim)/i, value: "Dewasa Slim" },
      { regex: /(tunik)/i, value: "Tunik" }
    ];

    const foundNotes: string[] = [];
    notesKeywords.forEach((nKw) => {
      const match = cleanLine.match(nKw.regex);
      if (match) {
        foundNotes.push(nKw.value);
        // Remove the match cleanly
        cleanLine = cleanLine.replace(match[0], "").trim();
      }
    });

    if (foundNotes.length > 0) {
      detectedNotes = foundNotes.join(", ");
    }

    // Clean empty parenthesis left by note removals
    cleanLine = cleanLine.replace(/\s*\(\s*\)/g, "").trim();

    // C. Parenthesis Number Extraction FIRST!
    // Often names are like "M (10) SUTRISNO" or "XL (5)"
    const parenthesizedNumberMatch = cleanLine.match(/\(([\d⁰¹²³⁴⁵⁶⁷⁸⁹]+)\)/);
    if (parenthesizedNumberMatch) {
      detectedNumber = parenthesizedNumberMatch[1];
      cleanLine = cleanLine.replace(/\(([\d⁰¹²³⁴⁵⁶⁷⁸⁹]+)\)/, "").trim();
    }

    // D0. Child Sizes Extraction (XS Anak, S Anak, M Anak, L Anak, XL Anak, XXL/2XL Anak)
    let sizeFound = false;
    const childSizeBracesRegex = /\(\s*(XS|S|M|L|XL|2XL|XXL)\s*(?:anak|ank)\s*\)/i;
    const childSizeBracesMatch = cleanLine.match(childSizeBracesRegex);
    if (childSizeBracesMatch) {
      let sz = childSizeBracesMatch[1].toUpperCase();
      if (sz === "2XL") sz = "XXL";
      detectedSize = sz + " Anak";
      cleanLine = cleanLine.replace(childSizeBracesRegex, "").trim();
      sizeFound = true;
    }

    if (!sizeFound) {
      const childSizeFlatRegex = /(?:ukuran|size|sz)?\s*(?:[:\-]\s*)?\b(XS|S|M|L|XL|2XL|XXL)\s*[,.:\-]?\s*(?:anak|ank)\b/i;
      const childSizeFlatMatch = cleanLine.match(childSizeFlatRegex);
      if (childSizeFlatMatch) {
        let sz = childSizeFlatMatch[1].toUpperCase();
        if (sz === "2XL") sz = "XXL";
        detectedSize = sz + " Anak";
        cleanLine = cleanLine.replace(childSizeFlatRegex, "").trim();
        sizeFound = true;
      }
    }

    // D. Parenthesis Size Extraction
    if (!sizeFound) {
      const parenthesizedSizeMatch = cleanLine.match(/\((\d+XL|XS|S|M|L|XL|XXL|3XL|4XL|5XL|6XL|7XL|XXXL)\)/i);
      if (parenthesizedSizeMatch) {
        detectedSize = parenthesizedSizeMatch[1].toUpperCase();
        cleanLine = cleanLine.replace(/\((\d+XL|XS|S|M|L|XL|XXL|3XL|4XL|5XL|6XL|7XL|XXXL)\)/i, "").trim();
        sizeFound = true;
      }
    }

    // E. Number Prefix Extraction
    if (detectedNumber === "-") {
      const numberPrefixRegex = /(?:no\.?|nomor|no\s+punggung|nopung|no\s*pung(?:gung)?|no\.?pung|nmr\s*pg\.?|no\s*pg\.?|nmr\s*pgg\.?|nmr\s*punggung|np\.?|n\.?p\.?|#)\s*[\s:\-.,]*\s*([\d⁰¹²³⁴⁵⁶⁷⁸⁹]+)/i;
      const numberPrefixMatch = cleanLine.match(numberPrefixRegex);
      if (numberPrefixMatch) {
        detectedNumber = numberPrefixMatch[1];
        cleanLine = cleanLine.replace(numberPrefixRegex, "").trim();
      }
    }

    // F. Size Prefix Extraction
    if (!sizeFound) {
      const sizePrefixRegex = /(?:ukuran|size|sz)\s*[:\-]?\s*(\d+XL|XS|S|M|L|XL|XXL|3XL|4XL|5XL|6XL|7XL|XXXL)\b/i;
      const sizePrefixMatch = cleanLine.match(sizePrefixRegex);
      if (sizePrefixMatch) {
        detectedSize = sizePrefixMatch[1].toUpperCase();
        cleanLine = cleanLine.replace(sizePrefixRegex, "").trim();
        sizeFound = true;
      }
    }

    // G. Remaining Size Detection via Standalone words
    if (!sizeFound) {
      const numericXlMatch = cleanLine.match(/\b(\d+XL)\b/i);
      if (numericXlMatch) {
         detectedSize = numericXlMatch[1].toUpperCase();
         cleanLine = cleanLine.replace(/\b(\d+XL)\b/i, "").trim();
         sizeFound = true;
      } else {
        const standardSizes = ["XXXL", "3XL", "4XL", "5XL", "6XL", "7XL", "XXL", "XL", "XS", "S", "M", "L"];
        for (const sizeCandidate of standardSizes) {
          const sizeWordRegex = new RegExp(`\\b${sizeCandidate}\\b`, "i");
          if (cleanLine.match(sizeWordRegex)) {
            detectedSize = sizeCandidate.toUpperCase();
            cleanLine = cleanLine.replace(sizeWordRegex, "").trim();
            sizeFound = true;
            break;
          }
        }
      }
    }

    // H. Remaining Orphan Number Detection
    if (detectedNumber === "-") {
      const orphanNumberMatch = cleanLine.match(/(?:^|[\s\(\)\-\+=_,\/:|])([\d⁰¹²³⁴⁵⁶⁷⁸⁹]+)(?:$|[\s\(\)\-\+=_,\/:|])/);
      if (orphanNumberMatch) {
        detectedNumber = orphanNumberMatch[1];
        cleanLine = cleanLine.replace(detectedNumber, "").trim();
      }
    }

    // Standardize XXXL to 3XL
    if (detectedSize === "XXXL") {
      detectedSize = "3XL";
    }

    // Post-extraction clean up of leftover standalone noise keywords anywhere in the line text
    cleanLine = cleanLine.replace(/\b(sz|size|ukuran|nopung|nopunggung|no\.?\s*pung(?:gung)?|no\.?pung|nomor|no\s*punggung|no|nmr\s*pg|no\s*pg|nmr\s*pgg|nmr\s*punggung|np|n\.p)\b(?:\s*[:\-.]+)?/gi, "").trim();

    // I. Cleanup leftover delimiters, stray dashes/parentheses/colons/pipes at start or end only to preserve internal symbols
    let finalName = cleanLine
      .replace(/[\s()\-+=_,\/:|]+$/, "")       // remove trailing dividers
      .replace(/^[\s()\-+=_,\/:|]+/, "")       // remove leading dividers
      .replace(/\s+/g, " ")                    // collapse multiple spaces
      .trim();

    // Check if remaining name is just metadata or empty
    if (hasNoNameExplicitly || !finalName || finalName.toLowerCase() === "tanpa nama") {
      finalName = "";
    }

    // Prevent stray sizes, numbers, or noise words from cluttering the name if left behind
    const nameWords = finalName.split(" ");
    const filteredNameWords = nameWords.filter(word => {
      const wordUpper = word.toUpperCase();
      const standardSizes = ["XXXL", "3XL", "4XL", "5XL", "6XL", "7XL", "XXL", "XL", "XS", "S", "M", "L"];
      const noiseWords = [
        "SZ", "SIZE", "UKURAN", "NOPUNG", "NOPUNGGUNG", "NO.PUNG", "NOPUNG", 
        "KIPER", "KEEPER", "PANJANG", "PENDEK", "TANPA", "NAMA", "TANPA_NAMA",
        "NO", "NOMOR", "PUNGGUNG", "PUNG", "NMR", "PG", "PGG", "NP", "N.P",
        "DEWASA", "SLIM", "SLIMFIT", "TUNIK"
      ];
      if (standardSizes.includes(wordUpper)) return false;
      if (/^\d+XL$/i.test(word)) return false;
      if (noiseWords.includes(wordUpper)) return false;
      if (/^[\d⁰¹²³⁴⁵⁶⁷⁸⁹]+$/.test(word)) return false;
      return true;
    });
    finalName = filteredNameWords.join(" ").trim();

    // Skip blank layout lines that have no valid content at all
    if (!finalName && detectedNumber === "-" && detectedSize === "L" && !detectedNotes) {
      return;
    }

    result.push({
      id: generateId(),
      name: finalName,
      number: detectedNumber,
      size: detectedSize.toUpperCase(),
      notes: detectedNotes
    });
  });

  return result;
}

export const SIZE_ORDER: Record<string, number> = {
  "CHILDREN": 0,
  "ANAK": 0,
  "XS ANAK": 1,
  "S ANAK": 2,
  "M ANAK": 3,
  "L ANAK": 4,
  "XL ANAK": 5,
  "XXL ANAK": 6,
  "XS": 7,
  "S": 8,
  "M": 9,
  "L": 10,
  "XL": 11,
  "XXL": 12,
  "3XL": 13,
  "4XL": 14,
  "5XL": 15,
  "6XL": 16,
  "7XL": 17,
  "8XL": 18,
  "9XL": 19,
  "10XL": 20,
  "LAINNYA": 99
};

export function getSizeRank(size: string): number {
  const clean = size.trim().toUpperCase();
  if (SIZE_ORDER[clean] !== undefined) {
    return SIZE_ORDER[clean];
  }
  
  const matchPrefix = clean.match(/^(\d+)XL$/);
  if (matchPrefix) {
    const xCount = parseInt(matchPrefix[1]);
    return 11 + xCount; 
  }
  return 90;
}

/**
 * Generates an Excel spreadsheet (.xlsx format) with full table details and size distributions
 */
export function exportToExcel(
  data: PlayerJersey[],
  config: SPKConfig
): void {
  // Sort the jerseys by size order (Anak -> S -> M -> XL -> etc)
  const sortedData = [...data].sort((a, b) => getSizeRank(a.size) - getSizeRank(b.size));

  // Style constants for xlsx-js-style
  const BORDER_BLACK = { style: "thin", color: { rgb: "000000" } };
  const BORDER_GRAY = { style: "thin", color: { rgb: "CBD5E1" } }; // slate-300
  const BORDER_MEDIUM_BLACK = { style: "medium", color: { rgb: "000000" } };

  // Helper function to build a styled cell object
  const c = (val: any, s: any = {}) => {
    return {
      v: val,
      t: typeof val === "number" ? "n" : "s",
      s: s
    };
  };

  // Styles
  const titleStyle = {
    font: { name: "Segoe UI", sz: 14, bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "000000" } }, // Black theme matching header
    alignment: { horizontal: "center", vertical: "center" }
  };

  const metaLabelStyle = {
    font: { name: "Segoe UI", sz: 10, bold: true, color: { rgb: "1E293B" } }, // slate-800
    fill: { fgColor: { rgb: "F1F5F9" } }, // slate-100
    border: { top: BORDER_GRAY, bottom: BORDER_GRAY, left: BORDER_GRAY, right: BORDER_GRAY },
    alignment: { horizontal: "left", vertical: "center" }
  };

  const metaValueStyle = {
    font: { name: "Segoe UI", sz: 10, color: { rgb: "1E293B" } },
    border: { top: BORDER_GRAY, bottom: BORDER_GRAY, left: BORDER_GRAY, right: BORDER_GRAY },
    alignment: { horizontal: "left", vertical: "center" }
  };

  const tableHeaderStyle = (align: "center" | "left" = "center") => ({
    font: { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "1E293B" } }, // Dark gray slate-800 table header
    border: { top: BORDER_BLACK, bottom: BORDER_MEDIUM_BLACK, left: BORDER_BLACK, right: BORDER_BLACK },
    alignment: { horizontal: align, vertical: "center" }
  });

  const dataCellStyle = (align: "center" | "left" = "center", isBold = false, isEven = false) => ({
    font: { name: "Segoe UI", sz: 10, bold: isBold, color: { rgb: isBold ? "000000" : "334155" } },
    fill: { fgColor: { rgb: isEven ? "F1F5F9" : "FFFFFF" } }, // Subtle gray for zebra stripes
    border: { top: BORDER_GRAY, bottom: BORDER_GRAY, left: BORDER_GRAY, right: BORDER_GRAY },
    alignment: { horizontal: align, vertical: "center" }
  });

  const sectionHeaderStyle = {
    font: { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "475569" } }, // slate-600
    border: { top: BORDER_BLACK, bottom: BORDER_BLACK, left: BORDER_BLACK, right: BORDER_BLACK },
    alignment: { horizontal: "left", vertical: "center" }
  };

  const summarySizeStyle = {
    font: { name: "Segoe UI", sz: 10, bold: true, color: { rgb: "1E293B" } },
    fill: { fgColor: { rgb: "F8FAFC" } },
    border: { top: BORDER_GRAY, bottom: BORDER_GRAY, left: BORDER_GRAY, right: BORDER_GRAY },
    alignment: { horizontal: "left", vertical: "center" }
  };

  const summaryQtyStyle = {
    font: { name: "Segoe UI", sz: 10, bold: true, color: { rgb: "0F172A" } },
    border: { top: BORDER_GRAY, bottom: BORDER_GRAY, left: BORDER_GRAY, right: BORDER_GRAY },
    alignment: { horizontal: "center", vertical: "center" }
  };

  const totalLabelStyle = {
    font: { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "000000" } }, // Bold Black
    border: { top: BORDER_BLACK, bottom: BORDER_BLACK, left: BORDER_BLACK, right: BORDER_BLACK },
    alignment: { horizontal: "left", vertical: "center" }
  };

  const totalValueStyle = {
    font: { name: "Segoe UI", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "000000" } }, // Bold Black
    border: { top: BORDER_BLACK, bottom: BORDER_BLACK, left: BORDER_BLACK, right: BORDER_BLACK },
    alignment: { horizontal: "center", vertical: "center" }
  };

  // Construct rows as array of cell lists
  const rows: any[][] = [];
  const merges: any[] = [];
  const rowHeights: any[] = [];

  // Title Row (Index 0)
  rows.push([
    c("SURAT PERINTAH KERJA (SPK) PRODUKSI JERSEY", titleStyle),
    c(""), c(""), c(""), c("")
  ]);
  merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } });
  rowHeights.push({ hpx: 32 });

  // Metadata rows
  rows.push([c("Nama Vendor", metaLabelStyle), c(config.vendorName.toUpperCase(), metaValueStyle), c(""), c(""), c("")]);
  merges.push({ s: { r: 1, c: 1 }, e: { r: 1, c: 4 } });
  rowHeights.push({ hpx: 22 });

  rows.push([c("Nomor SPK", metaLabelStyle), c(config.spkNumber.toUpperCase(), metaValueStyle), c(""), c(""), c("")]);
  merges.push({ s: { r: 2, c: 1 }, e: { r: 2, c: 4 } });
  rowHeights.push({ hpx: 22 });

  rows.push([c("Tanggal Produksi", metaLabelStyle), c(config.dateStr, metaValueStyle), c(""), c(""), c("")]);
  merges.push({ s: { r: 3, c: 1 }, e: { r: 3, c: 4 } });
  rowHeights.push({ hpx: 22 });

  rows.push([c("Bentuk Kerah", metaLabelStyle), c(config.bentukKerah === "Custom" ? (config.customKerah || "Custom") : config.bentukKerah, metaValueStyle), c(""), c(""), c("")]);
  merges.push({ s: { r: 4, c: 1 }, e: { r: 4, c: 4 } });
  rowHeights.push({ hpx: 22 });

  rows.push([c("Catatan Model / Variasi", metaLabelStyle), c(config.catatanModel || "-", metaValueStyle), c(""), c(""), c("")]);
  merges.push({ s: { r: 5, c: 1 }, e: { r: 5, c: 4 } });
  rowHeights.push({ hpx: 22 });

  rows.push([c("File Referensi Mockup", metaLabelStyle), c(config.mockupImages && config.mockupImages.length > 0 ? `${config.mockupImages.length} mockup image(s) attached (See PDF Export)` : "Tidak ada file mockup", metaValueStyle), c(""), c(""), c("")]);
  merges.push({ s: { r: 6, c: 1 }, e: { r: 6, c: 4 } });
  rowHeights.push({ hpx: 22 });

  rows.push([c("Instruksi Khusus", metaLabelStyle), c(config.additionalNotes || "-", metaValueStyle), c(""), c(""), c("")]);
  merges.push({ s: { r: 7, c: 1 }, e: { r: 7, c: 4 } });
  rowHeights.push({ hpx: 24 });

  // Empty Spacer Row
  rows.push([c(""), c(""), c(""), c(""), c("")]);
  rowHeights.push({ hpx: 15 });

  // Column Headers (Index r:9)
  rows.push([
    c("No", tableHeaderStyle("center")),
    c("Nama Pemain", tableHeaderStyle("left")),
    c("No Punggung", tableHeaderStyle("center")),
    c("Ukuran", tableHeaderStyle("center")),
    c("Keterangan", tableHeaderStyle("left"))
  ]);
  rowHeights.push({ hpx: 28 });

  sortedData.forEach((item, index) => {
    const isEven = index % 2 === 1;
    rows.push([
      c(index + 1, dataCellStyle("center", false, isEven)),
      c(item.name || "TANPA NAMA", dataCellStyle("left", true, isEven)),
      c(item.number === "-" ? "" : item.number, dataCellStyle("center", true, isEven)),
      c(item.size, dataCellStyle("center", true, isEven)),
      c(item.notes || "", dataCellStyle("left", false, isEven))
    ]);
    rowHeights.push({ hpx: 22 });
  });

  // Empty Spacer Row
  const preSummarySpacerIdx = rows.length;
  rows.push([c(""), c(""), c(""), c(""), c("")]);
  rowHeights.push({ hpx: 15 });

  // Summary Section Row Header
  const summaryHeaderRowIdx = rows.length;
  rows.push([
    c("RINGKASAN TOTAL UKURAN", sectionHeaderStyle),
    c(""), c(""), c(""), c("")
  ]);
  merges.push({ s: { r: summaryHeaderRowIdx, c: 0 }, e: { r: summaryHeaderRowIdx, c: 4 } });
  rowHeights.push({ hpx: 26 });

  // Calculate size aggregation
  const tallies: Record<string, number> = {};
  sortedData.forEach(item => {
    tallies[item.size] = (tallies[item.size] || 0) + 1;
  });

  // Size lines
  const sortedTallies = Object.entries(tallies).sort(([sizeA], [sizeB]) => {
    return getSizeRank(sizeA) - getSizeRank(sizeB);
  });

  sortedTallies.forEach(([size, qty]) => {
    const rowIdx = rows.length;
    rows.push([
      c(`Ukuran ${size.toUpperCase()}`, summarySizeStyle),
      c(`${qty} Pcs`, summaryQtyStyle),
      c(""), c(""), c("")
    ]);
    merges.push({ s: { r: rowIdx, c: 1 }, e: { r: rowIdx, c: 4 } });
    rowHeights.push({ hpx: 20 });
  });

  // Total Pesanan Line
  const totalRowIdx = rows.length;
  rows.push([
    c("TOTAL PESANAN", totalLabelStyle),
    c(`${data.length} Pcs`, totalValueStyle),
    c(""), c(""), c("")
  ]);
  merges.push({ s: { r: totalRowIdx, c: 1 }, e: { r: totalRowIdx, c: 4 } });
  rowHeights.push({ hpx: 26 });

  // Spacer
  rows.push([c(""), c(""), c(""), c(""), c("")]);
  rowHeights.push({ hpx: 15 });

  // Ref Mockup grid inside Excel
  const mockupHeaderRowIdx = rows.length;
  rows.push([
    c("INFORMASI MOCKUP & SPESIFIKASI DESAIN", sectionHeaderStyle),
    c(""), c(""), c(""), c("")
  ]);
  merges.push({ s: { r: mockupHeaderRowIdx, c: 0 }, e: { r: mockupHeaderRowIdx, c: 4 } });
  rowHeights.push({ hpx: 26 });

  const mockups = config.mockupImages || [];
  
  // Total Mockup count row
  const countRowIdx = rows.length;
  rows.push([
    c("Jumlah File Mockup", summarySizeStyle),
    c(`${mockups.length} file gambar di-upload`, summaryQtyStyle),
    c(""), c(""), c("")
  ]);
  merges.push({ s: { r: countRowIdx, c: 1 }, e: { r: countRowIdx, c: 4 } });
  rowHeights.push({ hpx: 20 });

  // Note Row indicating PDF SPK availability
  const noteRowIdx = rows.length;
  rows.push([
    c("Catatan Visual", summarySizeStyle),
    c("⚠️ Seluruh visual mockup resolusi tinggi tersemat utuh, aman, & jernih di dalam file PDF SPK.", metaValueStyle),
    c(""), c(""), c("")
  ]);
  merges.push({ s: { r: noteRowIdx, c: 1 }, e: { r: noteRowIdx, c: 4 } });
  rowHeights.push({ hpx: 22 });

  if (mockups.length > 0) {
    mockups.forEach((src, idx) => {
      const rowIdx = rows.length;
      rows.push([
        c(`Mockup #${idx + 1}${idx === 0 ? ' (Utama)' : ''}`, summarySizeStyle),
        c(`Terlampir & Terintegrasi di dalam file jspdf / PDF SPK`, metaValueStyle),
        c(""), c(""), c("")
      ]);
      merges.push({ s: { r: rowIdx, c: 1 }, e: { r: rowIdx, c: 4 } });
      rowHeights.push({ hpx: 20 });
    });
  } else {
    const rowIdx = rows.length;
    rows.push([
      c("Status mockup", summarySizeStyle),
      c("Tidak ada file mockup jersey yang di-upload", summaryQtyStyle),
      c(""), c(""), c("")
    ]);
    merges.push({ s: { r: rowIdx, c: 1 }, e: { r: rowIdx, c: 4 } });
    rowHeights.push({ hpx: 20 });
  }

  // Build the book and sheet
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "SPK Jersey");

  // Create second sheet for mockup reference and details explicitly
  const mockupTabRows: any[][] = [];
  const mockupTabMerges: any[] = [];
  const mockupTabRowHeights: any[] = [];

  // Tab Title Panel
  mockupTabRows.push([
    c("LAMPIRAN SPESIFIKASI DESAIN & FILE MOCKUP", titleStyle),
    c(""), c(""), c(""), c("")
  ]);
  mockupTabMerges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } });
  mockupTabRowHeights.push({ hpx: 32 });

  // Details
  mockupTabRows.push([c("Nomor SPK", metaLabelStyle), c(config.spkNumber.toUpperCase(), metaValueStyle), c(""), c(""), c("")]);
  mockupTabMerges.push({ s: { r: 1, c: 1 }, e: { r: 1, c: 4 } });
  mockupTabRowHeights.push({ hpx: 22 });

  mockupTabRows.push([c("Bentuk Kerah", metaLabelStyle), c(config.bentukKerah === "Custom" ? (config.customKerah || "Custom") : config.bentukKerah, metaValueStyle), c(""), c(""), c("")]);
  mockupTabMerges.push({ s: { r: 2, c: 1 }, e: { r: 2, c: 4 } });
  mockupTabRowHeights.push({ hpx: 22 });

  mockupTabRows.push([c("Catatan Model", metaLabelStyle), c(config.catatanModel || "-", metaValueStyle), c(""), c(""), c("")]);
  mockupTabMerges.push({ s: { r: 3, c: 1 }, e: { r: 3, c: 4 } });
  mockupTabRowHeights.push({ hpx: 22 });

  mockupTabRows.push([c("Seksi Produksi", metaLabelStyle), c("Bebas seksi jaminan mutu / QC & finishing terpusat di PDF", metaValueStyle), c(""), c(""), c("")]);
  mockupTabMerges.push({ s: { r: 4, c: 1 }, e: { r: 4, c: 4 } });
  mockupTabRowHeights.push({ hpx: 22 });

  mockupTabRows.push([c("Jumlah File Mockup", metaLabelStyle), c(`${mockups.length} file gambar di-upload`, metaValueStyle), c(""), c(""), c("")]);
  mockupTabMerges.push({ s: { r: 5, c: 1 }, e: { r: 5, c: 4 } });
  mockupTabRowHeights.push({ hpx: 22 });

  mockupTabRows.push([c("Catatan Penting", metaLabelStyle), c("Seluruh file visual mockup resolusi tinggi otomatis tersemat utuh & jernih di dalam file PDF SPK.", metaValueStyle), c(""), c(""), c("")]);
  mockupTabMerges.push({ s: { r: 6, c: 1 }, e: { r: 6, c: 4 } });
  mockupTabRowHeights.push({ hpx: 22 });

  // Spacer
  mockupTabRows.push([c(""), c(""), c(""), c(""), c("")]);
  mockupTabRowHeights.push({ hpx: 15 });

  // Sections
  const detailHeaderIdx = mockupTabRows.length;
  mockupTabRows.push([
    c("DAFTAR DETAIL LAMPIRAN GAMBAR MOCKUP", sectionHeaderStyle),
    c(""), c(""), c(""), c("")
  ]);
  mockupTabMerges.push({ s: { r: detailHeaderIdx, c: 0 }, e: { r: detailHeaderIdx, c: 4 } });
  mockupTabRowHeights.push({ hpx: 26 });

  if (mockups.length > 0) {
    mockups.forEach((src, idx) => {
      const rowIdx = mockupTabRows.length;
      mockupTabRows.push([
        c(`Mockup #${idx + 1}${idx === 0 ? ' (Utama)' : ''}`, summarySizeStyle),
        c(`Tersedia secara utuh & jernih di dalam dokumen cetak PDF SPK`, metaValueStyle),
        c(""), c(""), c("")
      ]);
      mockupTabMerges.push({ s: { r: rowIdx, c: 1 }, e: { r: rowIdx, c: 4 } });
      mockupTabRowHeights.push({ hpx: 22 });
    });
  } else {
    const rowIdx = mockupTabRows.length;
    mockupTabRows.push([
      c("Status mockup", summarySizeStyle),
      c("Tidak ada file mockup jersey yang di-upload", summaryQtyStyle),
      c(""), c(""), c("")
    ]);
    mockupTabMerges.push({ s: { r: rowIdx, c: 1 }, e: { r: rowIdx, c: 4 } });
    mockupTabRowHeights.push({ hpx: 22 });
  }

  const mockupSheet = XLSX.utils.aoa_to_sheet(mockupTabRows);
  XLSX.utils.book_append_sheet(workbook, mockupSheet, "Lampiran Desain Mockup");

  // Style Mockup Sheet columns & options
  mockupSheet["!cols"] = [
    { wch: 20 },
    { wch: 45 },
    { wch: 15 },
    { wch: 12 },
    { wch: 32 }
  ];
  mockupSheet["!merges"] = mockupTabMerges;
  mockupSheet["!rows"] = mockupTabRowHeights;

  // Configure margins & options for the main sheet
  worksheet["!cols"] = [
    { wch: 6 },   // No
    { wch: 28 },  // Nama Pemain
    { wch: 15 },  // No Punggung
    { wch: 12 },  // Ukuran
    { wch: 32 }   // Keterangan
  ];

  worksheet["!merges"] = merges;
  worksheet["!rows"] = rowHeights;

  // Save the polished file
  const sanitizedSpk = config.spkNumber.replace(/[^a-zA-Z0-9]/g, "_");
  XLSX.writeFile(workbook, `SPK_Jersey_${sanitizedSpk || "PRODUKSI"}.xlsx`);
}

/**
 * Draw header layout on page
 */
function drawHeader(doc: jsPDF, config: SPKConfig, titlePrefix: string, qty: number, layoutText: string) {
  // Brand Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(config.vendorName.toUpperCase(), 15, 22);

  // Subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text("SURAT PERINTAH KERJA (SPK) PRODUKSI JERSEY" + (titlePrefix ? ` - ${titlePrefix}` : ""), 15, 27);

  // Big Qty bubble in top right
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42); // slate-900 / black
  doc.text(`${qty} Pcs`, 195, 24, { align: "right" });

  // Thin line
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(15, 31, 195, 31);
  doc.setLineWidth(0.15);
  doc.line(15, 32.2, 195, 32.2);
}

/**
 * Draw metadata block of SPK
 */
function drawMetadata(doc: jsPDF, config: SPKConfig, layoutText: string, sizeSummaryText: string, yStart: number) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // slate-600

  // Left Column
  doc.text("Nomor SPK:", 15, yStart);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(config.spkNumber.toUpperCase(), 40, yStart);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Tanggal:", 15, yStart + 5.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(config.dateStr, 40, yStart + 5.5);

  // Right Column
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Tata Letak:", 105, yStart);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42); // slate-900 / black
  doc.text(layoutText, 132, yStart);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Distribusi:", 105, yStart + 5.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  
  // truncate distribution text if too long
  let truncatedSummary = sizeSummaryText;
  if (truncatedSummary.length > 32) {
    truncatedSummary = truncatedSummary.substring(0, 30) + "...";
  }
  doc.text(truncatedSummary, 132, yStart + 5.5);

  // Dash separator line
  doc.setDrawColor(203, 213, 225); // slate-300
  // Clean dash pattern setting for standard PDF viewers
  doc.setLineDashPattern([2, 1], 0);
  doc.line(15, yStart + 10, 195, yStart + 10);
  doc.setLineDashPattern([], 0); // Reset dash
}

/**
 * Draw table column headers
 */
function drawTableHeaders(doc: jsPDF, y: number) {
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(15, y, 180, 7.5, "F");

  // Draw borders
  doc.setLineWidth(0.15);
  doc.setDrawColor(15, 23, 42);
  doc.rect(15, y, 180, 7.5); // outer limit of row
  
  // vertical inner border lines
  doc.line(25, y, 25, y + 7.5);   // No
  doc.line(85, y, 85, y + 7.5);   // Nama
  doc.line(110, y, 110, y + 7.5); // No Punggung
  doc.line(133, y, 133, y + 7.5); // Ukuran

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);

  doc.text("No", 20, y + 5, { align: "center" });
  doc.text("Nama Punggung", 27, y + 5);
  doc.text("No Punggung", 97.5, y + 5, { align: "center" });
  doc.text("Ukuran", 121.5, y + 5, { align: "center" });
  doc.text("Keterangan", 135, y + 5);
}

/**
 * Draws the jersey number inside custom aligned column, supporting superscript formatting e.g., "16⁰²" or "16 p²"
 */
function drawJerseyNumber(doc: jsPDF, centerX: number, y: number, numberStr: string) {
  const text = String(numberStr).trim();
  if (text === "-") {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("-", centerX, y, { align: "center" });
    return;
  }

  // Regex to extract base and superscript part
  // Matches base numbers and superscripts: e.g. "16⁰²" -> ["16⁰²", "16", "⁰²"]
  const regex = /^(\d+)\s*([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/;
  const match = text.match(regex);
  if (match) {
    const baseNum = match[1];
    const superText = match[2];

    // Convert unicode superscripts to standard digits for standard Helvetica rendering (e.g. "⁰²" -> "02")
    const uniToNormal: Record<string, string> = {
      "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
      "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9"
    };
    let normalSuper = "";
    for (let i = 0; i < superText.length; i++) {
      const ch = superText[i];
      normalSuper += uniToNormal[ch] || ch;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    const wBase = doc.getTextWidth(baseNum);

    doc.setFontSize(5);
    const wSuper = doc.getTextWidth(normalSuper);

    // Total width of base + superscript
    const totalW = wBase + wSuper;
    const xStart = centerX - (totalW / 2);

    // Draw base digits (e.g. "16")
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(baseNum, xStart, y);

    // Draw superscript digits slightly smaller and shifted upwards (e.g. "02")
    doc.setFontSize(5);
    doc.text(normalSuper, xStart + wBase + 0.3, y - 1.4);
    return;
  }

  // Fallback for standard numbers or complex texts
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(text, centerX, y, { align: "center" });
}

/**
 * Draw single Jersey Item row
 */
function drawRow(doc: jsPDF, y: number, displayNo: number, item: PlayerJersey) {
  doc.setLineWidth(0.15);
  doc.setDrawColor(15, 23, 42);
  doc.rect(15, y, 180, 7);

  // Draw vertical inner lines
  doc.line(25, y, 25, y + 7);   // No
  doc.line(85, y, 85, y + 7);   // Nama
  doc.line(110, y, 110, y + 7); // No Punggung
  doc.line(133, y, 133, y + 7); // Ukuran

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);

  // No
  doc.text(String(displayNo), 20, y + 4.5, { align: "center" });

  // Name (bold)
  doc.setFont("helvetica", "bold");
  const nameText = item.name || "-";
  let displayName = nameText;
  if (doc.getTextWidth(displayName) > 56) {
    while (doc.getTextWidth(displayName + "...") > 56 && displayName.length > 2) {
      displayName = displayName.substring(0, displayName.length - 1);
    }
    displayName = displayName + "...";
  }
  doc.text(displayName, 27, y + 4.5);

  // Number (bold, drawing via specialized helper supporting superscripts)
  drawJerseyNumber(doc, 97.5, y + 4.5, item.number);

  // Size (bold & color accented by hex)
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42); // slate-900 / black
  doc.text(String(item.size), 121.5, y + 4.5, { align: "center" });

  // Notes
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105); // slate-600
  const notesText = item.notes || "-";
  let displayNotes = notesText;
  if (doc.getTextWidth(displayNotes) > 56) {
    while (doc.getTextWidth(displayNotes + "...") > 56 && displayNotes.length > 2) {
      displayNotes = displayNotes.substring(0, displayNotes.length - 1);
    }
    displayNotes = displayNotes + "...";
  }
  doc.text(displayNotes, 135, y + 4.5);
}

/**
 * Draw signatures area and footnote box
 */
function drawFooter(doc: jsPDF, config: SPKConfig, y: number) {
  // Additional Notes Box
  if (config.additionalNotes) {
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.setLineWidth(0.15);
    
    const splitNotes = doc.splitTextToSize("📋 Catatan / Instruksi Khusus:\n" + config.additionalNotes, 170);
    const boxHeight = (splitNotes.length * 4) + 6;
    
    doc.rect(15, y, 180, boxHeight, "DF");
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59); // slate-800
    
    for (let k = 0; k < splitNotes.length; k++) {
      if (k === 0) {
        doc.setFont("helvetica", "bold");
      } else {
        doc.setFont("helvetica", "normal");
      }
      doc.text(splitNotes[k], 20, y + 4.5 + (k * 4));
    }
  }
}

/**
 * Draw Jersey Design, Collar reference, design model notes, and base64 mockup gallery inside SPK Production PDF
 */
function drawDesignPreview(doc: jsPDF, config: SPKConfig, y: number): number {
  const cardHeight = 62;
  
  // Outer Box Frame
  doc.setFillColor(250, 250, 250); // very soft neutral
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.15);
  doc.rect(15, y, 180, cardHeight, "DF");

  // Tiny top green decoration bar on the card
  doc.setFillColor(16, 185, 129); // Emerald-500
  doc.rect(15, y, 180, 1.5, "F");

  // SECTION HEADER LABEL
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text("📋 REFERENSI DESAIN JERSEY & SPESIFIKASI MODEL", 18, y + 6);

  // Left Column Content (Collar & Notes)
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42); // slate-900

  // 1. Collar Shape (Kerah)
  doc.setFont("helvetica", "bold");
  doc.text("Bentuk Kerah:", 18, y + 14);
  doc.setFont("helvetica", "normal");
  const collarText = config.bentukKerah === "Custom" 
    ? (config.customKerah || "Custom") 
    : config.bentukKerah;
  doc.text(collarText, 42, y + 14);

  // 2. Model Notes (Catatan Model)
  doc.setFont("helvetica", "bold");
  doc.text("Catatan Model & Variasi Baju:", 18, y + 21);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105); // slate-600

  const specNotesText = config.catatanModel || "- Tidak ada catatan variasi -";
  const notesLines = doc.splitTextToSize(specNotesText, 86);
  let lineY = y + 26;
  for (let l = 0; l < Math.min(notesLines.length, 7); l++) {
    if (l > 0) {
      lineY += 4.5;
    }
    doc.text(notesLines[l], 18, lineY);
  }

  // Right Column Content (Images Frame) - x starts at 110, width 80, height 52
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(110, y + 5, 80, 52, "DF");

  const images = config.mockupImages || [];
  if (images.length > 0) {
    try {
      if (images.length === 1) {
        // Single image is fits beautifully inside the large 80x52 box
        doc.addImage(images[0], "JPEG", 112, y + 7, 76, 48);
      } else {
        // Multi-image grid: Main on left (large), secondary stack on right
        doc.addImage(images[0], "JPEG", 112, y + 7, 46, 48);

        // Secondary images on the right (x from 161 to 189)
        const secondaryPositions = [
          { x: 161, yOffset: 7, w: 26, h: 22 },
          { x: 161, yOffset: 31, w: 26, h: 22 },
        ];

        for (let i = 1; i < Math.min(images.length, 3); i++) {
          const pos = secondaryPositions[i - 1];
          doc.addImage(images[i], "JPEG", pos.x, y + pos.yOffset, pos.w, pos.h);
        }

        // Fill remaining empty slots with dashed grids if less than 3 image
        for (let i = images.length - 1; i < 2; i++) {
          const pos = secondaryPositions[i];
          doc.setDrawColor(203, 213, 225);
          doc.setLineDashPattern([1, 1], 0);
          doc.rect(pos.x, y + pos.yOffset, pos.w, pos.h);
          doc.setLineDashPattern([], 0);
        }
      }
    } catch (e) {
      console.error("Error drawing mockup image inside jsPDF:", e);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(220, 38, 38);
      doc.text("Gagal melukis file mockup", 125, y + 28);
    }
  } else {
    // Placeholder Label
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text("MOCKUP BELUM DIUPLOAD", 122, y + 25);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text("(Harap upload file via Dashboard)", 122, y + 30);
  }

  return cardHeight;
}

/**
 * Programmatically generates a vector PDF file (100% copyable/selectable text) to ensure sharp rendering and file downloads.
 */
export async function exportToPDF(
  jerseys: PlayerJersey[],
  config: SPKConfig
): Promise<void> {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const sanitizedSpk = config.spkNumber.replace(/[^a-zA-Z0-9]/g, "_") || "PRODUKSI";
  const filename = `SPK_Jersey_${sanitizedSpk}.pdf`;

  // Compute distribution string
  const summaryMap: Record<string, number> = {};
  jerseys.forEach((j) => {
    summaryMap[j.size] = (summaryMap[j.size] || 0) + 1;
  });
  const sizeSummaryText = Object.entries(summaryMap)
    .sort(([sizeA], [sizeB]) => sizeA.localeCompare(sizeB))
    .map(([sz, count]) => `${sz}=${count}`)
    .join(", ");

  if (config.layoutMode === "all-in-one") {
    let y = 38;
    drawHeader(pdf, config, "", jerseys.length, "Semua Ukuran Gabung");
    drawMetadata(pdf, config, "Semua Ukuran Gabung", sizeSummaryText, y);
    y += 14;

    const cardHeight = drawDesignPreview(pdf, config, y);
    y += cardHeight + 6;

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(15, 23, 42);
    pdf.text("Daftar Detail Produksi Nama & Nomor:", 15, y);
    y += 4;

    drawTableHeaders(pdf, y);
    y += 7.5;

    for (let i = 0; i < jerseys.length; i++) {
      if (y + 7 > 255) {
        pdf.addPage();
        y = 15;
        // Simple continuation label
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9.5);
        pdf.setTextColor(15, 23, 42);
        pdf.text(`${config.vendorName.toUpperCase()} - SPK ${config.spkNumber} (Lanjutan)`, 15, y);
        pdf.setLineWidth(0.2);
        pdf.line(15, y + 2, 195, y + 2);
        y += 8;

        drawTableHeaders(pdf, y);
        y += 7.5;
      }

      drawRow(pdf, y, i + 1, jerseys[i]);
      y += 7;
    }

    // Footnotes space calculation
    let specHeight = 30;
    if (config.additionalNotes) {
      const splitNotes = pdf.splitTextToSize("📋 Catatan / Instruksi Khusus:\n" + config.additionalNotes, 170);
      specHeight += (splitNotes.length * 4) + 12;
    }

    if (y + specHeight > 280) {
      pdf.addPage();
      y = 15;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`${config.vendorName.toUpperCase()} - SPK ${config.spkNumber} (Lampiran Catatan)`, 15, y);
      pdf.setLineWidth(0.2);
      pdf.line(15, y + 2, 195, y + 2);
      y += 10;
    } else {
      y += 6;
    }

    drawFooter(pdf, config, y);
  } else {
    // Split-by-size Mode
    const grouped: Record<string, PlayerJersey[]> = {};
    jerseys.forEach(item => {
      if (!grouped[item.size]) {
        grouped[item.size] = [];
      }
      grouped[item.size].push(item);
    });

    // Sort the group sizes based on sizing ranking rules: ANAK -> S -> M -> 10XL
    const sizeKeysSorted = Object.keys(grouped).sort((a, b) => {
      // Import ofgetSizeRank isn't easily done globally inside the helper unless it's available, which it is in this file!
      const rA = (typeof getSizeRank === 'function') ? getSizeRank(a) : 99;
      const rB = (typeof getSizeRank === 'function') ? getSizeRank(b) : 99;
      return rA - rB;
    });

    for (let sideIdx = 0; sideIdx < sizeKeysSorted.length; sideIdx++) {
      const sizeKey = sizeKeysSorted[sideIdx];
      const jGroup = grouped[sizeKey];

      if (sideIdx > 0) {
        pdf.addPage();
      }

      let y = 38;
      drawHeader(pdf, config, `UKURAN ${sizeKey}`, jGroup.length, `Terpisah per-Ukuran (${sizeKey})`);
      
      const singleSizeSummary = `${sizeKey}=${jGroup.length}`;
      drawMetadata(pdf, config, "Pisahkan Halaman per Ukuran", singleSizeSummary, y);
      y += 14;

      const cardHeight = drawDesignPreview(pdf, config, y);
      y += cardHeight + 6;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`Daftar Detail Produksi - Khusus Ukuran ${sizeKey}:`, 15, y);
      y += 4;

      drawTableHeaders(pdf, y);
      y += 7.5;

      for (let k = 0; k < jGroup.length; k++) {
        if (y + 7 > 255) {
          pdf.addPage();
          y = 15;
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(9.5);
          pdf.setTextColor(15, 23, 42);
          pdf.text(`${config.vendorName.toUpperCase()} - SPK ${config.spkNumber} (Lanjutan Ukuran ${sizeKey})`, 15, y);
          pdf.setLineWidth(0.2);
          pdf.line(15, y + 2, 195, y + 2);
          y += 8;

          drawTableHeaders(pdf, y);
          y += 7.5;
        }

        drawRow(pdf, y, k + 1, jGroup[k]);
        y += 7;
      }

      // Footnotes
      let sHeight = 30;
      if (config.additionalNotes) {
        const splitNotes = pdf.splitTextToSize("📋 Catatan / Instruksi Khusus:\n" + config.additionalNotes, 170);
        sHeight += (splitNotes.length * 4) + 12;
      }

      if (y + sHeight > 280) {
        pdf.addPage();
        y = 15;
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9.5);
        pdf.setTextColor(15, 23, 42);
        pdf.text(`${config.vendorName.toUpperCase()} - SPK ${config.spkNumber} (Lampiran Catatan Ukuran ${sizeKey})`, 15, y);
        pdf.setLineWidth(0.2);
        pdf.line(15, y + 2, 195, y + 2);
        y += 10;
      } else {
        y += 6;
      }

      drawFooter(pdf, config, y);
    }
  }

  pdf.save(filename);
}
