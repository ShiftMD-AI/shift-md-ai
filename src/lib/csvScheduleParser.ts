// CSV Schedule Parser — auto-detects format and extracts names, locations, shifts

export interface ParsedPerson {
  id: string;
  name: string;
  role: "MD" | "PA" | "NP" | "MA" | "Front Desk" | "Unknown";
  locations: string[];
  selected: boolean;
}

export interface ParsedScheduleResult {
  people: ParsedPerson[];
  locations: string[];
  format: "rows-providers" | "one-per-shift" | "unknown";
  rawHeaders: string[];
  rowCount: number;
}

function guessRole(name: string): ParsedPerson["role"] {
  const lower = name.toLowerCase();
  if (lower.startsWith("dr.") || lower.startsWith("dr ") || lower.includes(", md")) return "MD";
  if (lower.includes(" pa ") || lower.includes("pa ") || lower.startsWith("pa ") || lower.includes(", pa")) return "PA";
  if (lower.includes(" np ") || lower.includes("np ") || lower.startsWith("np ") || lower.includes(", np")) return "NP";
  if (lower.includes(" ma ") || lower.includes("ma ") || lower.startsWith("ma ")) return "MA";
  return "Unknown";
}

function isDateLike(val: string): boolean {
  // Check if header looks like a date: numbers, month names, slashes, dashes
  return /^\d{1,2}[\/\-]\d{1,2}/.test(val) ||
    /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(val) ||
    /^\d{1,2}$/.test(val) ||
    /^(mon|tue|wed|thu|fri|sat|sun)/i.test(val);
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
    return { people: [], locations: [], format: "unknown", rawHeaders: [], rowCount: 0 };
  }

  const headers = parseCSVLine(lines[0]);
  const dataRows = lines.slice(1).map(parseCSVLine);

  // Detect format
  const headersLower = headers.map((h) => h.toLowerCase());
  const hasNameCol = headersLower.some((h) => h.includes("name") || h.includes("provider") || h.includes("staff") || h.includes("employee"));
  const hasDateCol = headersLower.some((h) => h.includes("date"));
  const hasShiftCol = headersLower.some((h) => h.includes("shift"));
  const hasLocationCol = headersLower.some((h) => h.includes("location") || h.includes("site") || h.includes("clinic"));

  // Many date-like headers = rows-providers format
  const dateLikeHeaders = headers.filter(isDateLike).length;
  const isRowsProviders = dateLikeHeaders >= 5;

  const peopleMap = new Map<string, ParsedPerson>();
  const locationSet = new Set<string>();
  let format: ParsedScheduleResult["format"] = "unknown";

  if (isRowsProviders) {
    // Format: First column = provider name, rest = dates with shift values
    format = "rows-providers";
    const nameColIdx = 0;
    const locColIdx = headers.findIndex((h) => h.toLowerCase().includes("location") || h.toLowerCase().includes("site"));

    for (const row of dataRows) {
      const name = row[nameColIdx]?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!peopleMap.has(key)) {
        const loc = locColIdx >= 0 ? row[locColIdx]?.trim() : "";
        if (loc) locationSet.add(loc);
        peopleMap.set(key, {
          id: `csv-${peopleMap.size}`,
          name,
          role: guessRole(name),
          locations: loc ? [loc] : [],
          selected: true,
        });
      }
    }
  } else if (hasNameCol || hasDateCol || hasShiftCol) {
    // Format: One row per shift
    format = "one-per-shift";
    const nameIdx = headersLower.findIndex((h) => h.includes("name") || h.includes("provider") || h.includes("staff") || h.includes("employee"));
    const locIdx = headersLower.findIndex((h) => h.includes("location") || h.includes("site") || h.includes("clinic"));
    const roleIdx = headersLower.findIndex((h) => h.includes("role") || h.includes("title") || h.includes("position"));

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
          const rl = roleStr.toUpperCase();
          if (rl.includes("MD") || rl.includes("DOCTOR") || rl.includes("PHYSICIAN")) role = "MD";
          else if (rl.includes("PA")) role = "PA";
          else if (rl.includes("NP")) role = "NP";
          else if (rl.includes("MA")) role = "MA";
        }
        peopleMap.set(key, {
          id: `csv-${peopleMap.size}`,
          name,
          role,
          locations: loc ? [loc] : [],
          selected: true,
        });
      } else if (loc) {
        const existing = peopleMap.get(key)!;
        if (!existing.locations.includes(loc)) {
          existing.locations.push(loc);
        }
      }
    }
  } else {
    // Fallback: try first column as names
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
    format,
    rawHeaders: headers,
    rowCount: dataRows.length,
  };
}
