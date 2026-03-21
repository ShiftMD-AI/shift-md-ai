// CSV Schedule Parser — auto-detects format and extracts names, locations, shifts, AND schedule data

export interface ParsedPerson {
  id: string;
  name: string;
  role: "MD" | "PA" | "NP" | "MA" | "Front Desk" | "Unknown";
  locations: string[];
  selected: boolean;
  employmentType?: "FT" | "PT";
}

export interface ParsedShiftEntry {
  personName: string; // links back to ParsedPerson.name (lowercase key)
  day: number; // 1-31
  month: number; // 1-12
  year: number;
  shift: string; // "Morning", "Mid", "Evening", "On-Call", or raw value from CSV
}

export interface ParsedScheduleResult {
  people: ParsedPerson[];
  locations: string[];
  shifts: ParsedShiftEntry[];
  format: "rows-providers" | "one-per-shift" | "unknown";
  rawHeaders: string[];
  rowCount: number;
  detectedMonth: number | null; // 1-12 if detected
  detectedYear: number | null;
}

function guessRole(name: string): ParsedPerson["role"] {
  const lower = name.toLowerCase();
  if (lower.startsWith("dr.") || lower.startsWith("dr ") || lower.includes(", md")) return "MD";
  if (lower.includes(" pa ") || lower.includes("pa ") || lower.startsWith("pa ") || lower.includes(", pa")) return "PA";
  if (lower.includes(" np ") || lower.includes("np ") || lower.startsWith("np ") || lower.includes(", np")) return "NP";
  if (lower.includes(" ma ") || lower.includes("ma ") || lower.startsWith("ma ")) return "MA";
  return "Unknown";
}

function guessRoleFromString(roleStr: string): ParsedPerson["role"] {
  const rl = roleStr.toUpperCase();
  if (rl.includes("MD") || rl.includes("DOCTOR") || rl.includes("PHYSICIAN")) return "MD";
  if (rl.includes("PA") || rl.includes("ASSISTANT")) return "PA";
  if (rl.includes("NP") || rl.includes("NURSE PRACT")) return "NP";
  if (rl.includes("MA") || rl.includes("MEDICAL ASSIST")) return "MA";
  if (rl.includes("FRONT") || rl.includes("DESK") || rl.includes("RECEPTION")) return "Front Desk";
  return "Unknown";
}

function normalizeShift(raw: string): string {
  const lower = raw.toLowerCase().trim();
  if (!lower || lower === "off" || lower === "x" || lower === "-" || lower === "n/a") return "";
  if (lower.includes("morning") || lower.includes("am") || lower === "a" || lower === "m" || lower.startsWith("6a") || lower.startsWith("7a") || lower.startsWith("8a")) return "Morning";
  if (lower.includes("mid") || lower.includes("swing") || lower.startsWith("10a") || lower.startsWith("11a") || lower.startsWith("12p")) return "Mid";
  if (lower.includes("evening") || lower.includes("eve") || lower.includes("pm") || lower === "e" || lower === "p" || lower.startsWith("2p") || lower.startsWith("3p") || lower.startsWith("4p")) return "Evening";
  if (lower.includes("call") || lower.includes("night") || lower === "oc" || lower.startsWith("10p") || lower.startsWith("11p")) return "On-Call";
  // Return original if we can't classify (e.g. "8:00-16:00")
  return raw.trim();
}

function isDateLike(val: string): boolean {
  return /^\d{1,2}[\/\-]\d{1,2}/.test(val) ||
    /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(val) ||
    /^\d{1,2}$/.test(val) ||
    /^(mon|tue|wed|thu|fri|sat|sun)/i.test(val);
}

function parseDateHeader(header: string): { day: number; month: number; year: number } | null {
  // Try "3/15" or "03/15" or "3-15"
  const slashMatch = header.match(/^(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/);
  if (slashMatch) {
    const a = parseInt(slashMatch[1]);
    const b = parseInt(slashMatch[2]);
    const yr = slashMatch[3] ? parseInt(slashMatch[3]) : new Date().getFullYear();
    const year = yr < 100 ? 2000 + yr : yr;
    // If a > 12, it's day/month. If b > 12, it's month/day. Default to month/day (US format).
    if (a > 12) return { day: a, month: b, year };
    return { day: b, month: a, year };
  }
  // Try plain number (day of month)
  const numMatch = header.match(/^(\d{1,2})$/);
  if (numMatch) {
    return { day: parseInt(numMatch[1]), month: 0, year: 0 }; // month/year unknown
  }
  // Try "Mar 15" or "March 15"
  const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const monthMatch = header.match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s*(\d{1,2})?/i);
  if (monthMatch) {
    const month = monthNames.indexOf(monthMatch[1].toLowerCase().slice(0, 3)) + 1;
    const day = monthMatch[2] ? parseInt(monthMatch[2]) : 0;
    return { day, month, year: new Date().getFullYear() };
  }
  return null;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseScheduleCSV(csvText: string): ParsedScheduleResult {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) {
    return { people: [], locations: [], shifts: [], format: "unknown", rawHeaders: [], rowCount: 0, detectedMonth: null, detectedYear: null };
  }

  const headers = parseCSVLine(lines[0]);
  const dataRows = lines.slice(1).map(parseCSVLine);

  const headersLower = headers.map((h) => h.toLowerCase());
  const hasNameCol = headersLower.some((h) => h.includes("name") || h.includes("provider") || h.includes("staff") || h.includes("employee"));
  const hasDateCol = headersLower.some((h) => h.includes("date"));
  const hasShiftCol = headersLower.some((h) => h.includes("shift"));

  const dateLikeHeaders = headers.filter(isDateLike).length;
  const isRowsProviders = dateLikeHeaders >= 5;

  const peopleMap = new Map<string, ParsedPerson>();
  const locationSet = new Set<string>();
  const shifts: ParsedShiftEntry[] = [];
  let format: ParsedScheduleResult["format"] = "unknown";
  let detectedMonth: number | null = null;
  let detectedYear: number | null = null;

  if (isRowsProviders) {
    // Format: First column = provider name, date columns = shift values
    format = "rows-providers";
    const nameColIdx = 0;
    const locColIdx = headers.findIndex((h) => h.toLowerCase().includes("location") || h.toLowerCase().includes("site"));
    const roleColIdx = headers.findIndex((h) => h.toLowerCase().includes("role") || h.toLowerCase().includes("title") || h.toLowerCase().includes("position"));
    const typeColIdx = headers.findIndex((h) => h.toLowerCase().includes("type") || h.toLowerCase().includes("ft") || h.toLowerCase().includes("pt") || h.toLowerCase().includes("full") || h.toLowerCase().includes("part"));

    // Parse date columns
    const dateColumns: { colIdx: number; day: number; month: number; year: number }[] = [];
    for (let i = 0; i < headers.length; i++) {
      if (i === nameColIdx || i === locColIdx || i === roleColIdx || i === typeColIdx) continue;
      const parsed = parseDateHeader(headers[i]);
      if (parsed && parsed.day > 0 && parsed.day <= 31) {
        dateColumns.push({ colIdx: i, ...parsed });
      }
    }

    // Detect month/year from date columns
    const months = dateColumns.filter((d) => d.month > 0).map((d) => d.month);
    const years = dateColumns.filter((d) => d.year > 0).map((d) => d.year);
    if (months.length > 0) detectedMonth = months[Math.floor(months.length / 2)]; // most common
    if (years.length > 0) detectedYear = years[Math.floor(years.length / 2)];
    if (!detectedYear) detectedYear = new Date().getFullYear();
    if (!detectedMonth) detectedMonth = new Date().getMonth() + 1;

    // Fill in missing months on plain-number date columns
    for (const dc of dateColumns) {
      if (dc.month === 0) dc.month = detectedMonth!;
      if (dc.year === 0) dc.year = detectedYear!;
    }

    for (const row of dataRows) {
      const name = row[nameColIdx]?.trim();
      if (!name) continue;
      const key = name.toLowerCase();

      if (!peopleMap.has(key)) {
        const loc = locColIdx >= 0 ? row[locColIdx]?.trim() : "";
        if (loc) locationSet.add(loc);
        let role = guessRole(name);
        if (role === "Unknown" && roleColIdx >= 0 && row[roleColIdx]) {
          role = guessRoleFromString(row[roleColIdx]);
        }
        let employmentType: "FT" | "PT" | undefined;
        if (typeColIdx >= 0 && row[typeColIdx]) {
          const t = row[typeColIdx].toUpperCase();
          if (t.includes("FT") || t.includes("FULL")) employmentType = "FT";
          else if (t.includes("PT") || t.includes("PART")) employmentType = "PT";
        }
        peopleMap.set(key, {
          id: `csv-${peopleMap.size}`,
          name,
          role,
          locations: loc ? [loc] : [],
          selected: true,
          employmentType,
        });
      }

      // Extract shift data from date columns
      for (const dc of dateColumns) {
        const cellValue = row[dc.colIdx]?.trim();
        if (!cellValue) continue;
        const shift = normalizeShift(cellValue);
        if (!shift) continue; // "off" or empty
        shifts.push({
          personName: key,
          day: dc.day,
          month: dc.month,
          year: dc.year,
          shift,
        });
      }
    }
  } else if (hasNameCol || hasDateCol || hasShiftCol) {
    // Format: One row per shift entry
    format = "one-per-shift";
    const nameIdx = headersLower.findIndex((h) => h.includes("name") || h.includes("provider") || h.includes("staff") || h.includes("employee"));
    const locIdx = headersLower.findIndex((h) => h.includes("location") || h.includes("site") || h.includes("clinic"));
    const roleIdx = headersLower.findIndex((h) => h.includes("role") || h.includes("title") || h.includes("position"));
    const dateIdx = headersLower.findIndex((h) => h.includes("date"));
    const shiftIdx = headersLower.findIndex((h) => h.includes("shift") || h.includes("time"));
    const typeIdx = headersLower.findIndex((h) => h.includes("type") || h === "ft/pt" || h.includes("full") || h.includes("part"));

    const effectiveNameIdx = nameIdx >= 0 ? nameIdx : 0;

    for (const row of dataRows) {
      const name = row[effectiveNameIdx]?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const loc = locIdx >= 0 ? row[locIdx]?.trim() : "";
      const roleStr = roleIdx >= 0 ? row[roleIdx]?.trim() : "";

      if (loc) locationSet.add(loc);

      if (!peopleMap.has(key)) {
        let role = guessRole(name);
        if (role === "Unknown" && roleStr) {
          role = guessRoleFromString(roleStr);
        }
        let employmentType: "FT" | "PT" | undefined;
        if (typeIdx >= 0 && row[typeIdx]) {
          const t = row[typeIdx].toUpperCase();
          if (t.includes("FT") || t.includes("FULL")) employmentType = "FT";
          else if (t.includes("PT") || t.includes("PART")) employmentType = "PT";
        }
        peopleMap.set(key, {
          id: `csv-${peopleMap.size}`,
          name,
          role,
          locations: loc ? [loc] : [],
          selected: true,
          employmentType,
        });
      } else if (loc) {
        const existing = peopleMap.get(key)!;
        if (!existing.locations.includes(loc)) {
          existing.locations.push(loc);
        }
      }

      // Extract shift assignment from this row
      if (dateIdx >= 0 && row[dateIdx]) {
        const parsed = parseDateHeader(row[dateIdx]);
        if (parsed && parsed.day > 0 && parsed.day <= 31) {
          const shiftRaw = shiftIdx >= 0 ? row[shiftIdx]?.trim() : "";
          const shift = normalizeShift(shiftRaw) || "Morning"; // default to Morning if shift column missing
          const month = parsed.month || new Date().getMonth() + 1;
          const year = parsed.year || new Date().getFullYear();
          if (!detectedMonth) detectedMonth = month;
          if (!detectedYear) detectedYear = year;
          shifts.push({
            personName: key,
            day: parsed.day,
            month,
            year,
            shift,
          });
        }
      }
    }
  } else {
    // Fallback: try first column as names (no schedule data)
    format = "unknown";
    for (const row of dataRows) {
      const name = row[0]?.trim();
      if (!name || /^\d+$/.test(name)) continue;
      const key = name.toLowerCase();
      if (!peopleMap.has(key)) {
        peopleMap.set(key, {
          id: `csv-${peopleMap.size}`,
          name,
          role: guessRole(name),
          locations: [],
          selected: true,
        });
      }
    }
  }

  return {
    people: Array.from(peopleMap.values()),
    locations: Array.from(locationSet),
    shifts,
    format,
    rawHeaders: headers,
    rowCount: dataRows.length,
    detectedMonth,
    detectedYear,
  };
}
