export interface ImageMetadataEntry {
  key: string;
  label: string;
  value: string;
  sensitive?: boolean;
}

export interface ImageMetadataReport {
  format: "JPEG" | "PNG" | "WebP" | "OTHER";
  hasMetadata: boolean;
  hasGps: boolean;
  gpsSummary: string | null;
  entries: ImageMetadataEntry[];
}

function readAscii(view: DataView, offset: number, length: number): string {
  if (offset < 0 || length <= 0 || offset + length > view.byteLength) return "";
  let out = "";
  for (let i = 0; i < length; i++) {
    const ch = view.getUint8(offset + i);
    if (ch === 0) break;
    if (ch >= 32 && ch <= 126) out += String.fromCharCode(ch);
  }
  return out.trim();
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number | null {
  if (offset < 0 || offset + 8 > view.byteLength) return null;
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (den === 0) return null;
  return num / den;
}

function readDms(view: DataView, offset: number, littleEndian: boolean): number | null {
  const d = readRational(view, offset, littleEndian);
  const m = readRational(view, offset + 8, littleEndian);
  const s = readRational(view, offset + 16, littleEndian);
  if (d === null || m === null || s === null) return null;
  return d + m / 60 + s / 3600;
}

function parseTiffExif(
  view: DataView,
  tiffStart: number,
  entries: ImageMetadataEntry[],
): { hasGps: boolean; gpsSummary: string | null } {
  if (tiffStart + 8 > view.byteLength) return { hasGps: false, gpsSummary: null };
  const byteOrder = readAscii(view, tiffStart, 2);
  const littleEndian = byteOrder === "II";
  if (!littleEndian && byteOrder !== "MM") return { hasGps: false, gpsSummary: null };
  const magic = view.getUint16(tiffStart + 2, littleEndian);
  if (magic !== 42) return { hasGps: false, gpsSummary: null };

  const ifd0Offset = view.getUint32(tiffStart + 4, littleEndian);
  const readTagString = (valueOffset: number, count: number): string => {
    if (count <= 0 || count > 256) return "";
    const abs = count <= 4 ? valueOffset : tiffStart + view.getUint32(valueOffset, littleEndian);
    return readAscii(view, abs, count);
  };

  let exifIfdOffset = 0;
  let gpsIfdOffset = 0;

  const parseIfd = (
    relOffset: number,
    handler: (tag: number, type: number, count: number, valuePos: number) => void,
  ) => {
    const abs = tiffStart + relOffset;
    if (relOffset <= 0 || abs + 2 > view.byteLength) return;
    const count = Math.min(128, view.getUint16(abs, littleEndian));
    for (let i = 0; i < count; i++) {
      const entryPos = abs + 2 + i * 12;
      if (entryPos + 12 > view.byteLength) break;
      const tag = view.getUint16(entryPos, littleEndian);
      const type = view.getUint16(entryPos + 2, littleEndian);
      const valCount = view.getUint32(entryPos + 4, littleEndian);
      handler(tag, type, valCount, entryPos + 8);
    }
  };

  const pushUnique = (key: string, label: string, value: string, sensitive = false) => {
    if (!value || entries.some((e) => e.key === key)) return;
    entries.push({ key, label, value, sensitive });
  };

  parseIfd(ifd0Offset, (tag, type, count, valuePos) => {
    if (tag === 0x010f && type === 2) pushUnique("Make", "Hãng thiết bị", readTagString(valuePos, count));
    else if (tag === 0x0110 && type === 2) pushUnique("Model", "Model thiết bị", readTagString(valuePos, count), true);
    else if (tag === 0x0131 && type === 2) pushUnique("Software", "Phần mềm", readTagString(valuePos, count));
    else if (tag === 0x0132 && type === 2) pushUnique("DateTime", "Thời gian sửa", readTagString(valuePos, count));
    else if (tag === 0x013b && type === 2) pushUnique("Artist", "Tác giả", readTagString(valuePos, count), true);
    else if (tag === 0x0112 && type === 3) {
      const orient = view.getUint16(valuePos, littleEndian);
      if (orient >= 1 && orient <= 8) pushUnique("Orientation", "Hướng xoay EXIF", String(orient));
    } else if (tag === 0x8769) {
      exifIfdOffset = view.getUint32(valuePos, littleEndian);
    } else if (tag === 0x8825) {
      gpsIfdOffset = view.getUint32(valuePos, littleEndian);
    }
  });

  if (exifIfdOffset > 0) {
    parseIfd(exifIfdOffset, (tag, type, count, valuePos) => {
      if (tag === 0x9003 && type === 2) pushUnique("DateTimeOriginal", "Thời gian chụp", readTagString(valuePos, count), true);
      else if (tag === 0xa434 && type === 2) pushUnique("LensModel", "Ống kính", readTagString(valuePos, count));
    });
  }

  let hasGps = false;
  let gpsSummary: string | null = null;
  if (gpsIfdOffset > 0) {
    let latRef = "N";
    let lonRef = "E";
    let lat: number | null = null;
    let lon: number | null = null;
    parseIfd(gpsIfdOffset, (tag, type, count, valuePos) => {
      hasGps = true;
      if (tag === 0x0001 && type === 2) latRef = readTagString(valuePos, count) || "N";
      else if (tag === 0x0003 && type === 2) lonRef = readTagString(valuePos, count) || "E";
      else if (tag === 0x0002 && type === 5 && count >= 3) {
        lat = readDms(view, tiffStart + view.getUint32(valuePos, littleEndian), littleEndian);
      } else if (tag === 0x0004 && type === 5 && count >= 3) {
        lon = readDms(view, tiffStart + view.getUint32(valuePos, littleEndian), littleEndian);
      }
    });
    if (lat !== null && lon !== null) {
      const signedLat = latRef.toUpperCase() === "S" ? -lat : lat;
      const signedLon = lonRef.toUpperCase() === "W" ? -lon : lon;
      gpsSummary = `${signedLat.toFixed(5)}, ${signedLon.toFixed(5)}`;
      pushUnique("GPS", "Tọa độ GPS", gpsSummary, true);
    } else if (hasGps) {
      gpsSummary = "Có khối dữ liệu GPS";
      pushUnique("GPS", "Dữ liệu vị trí GPS", "Có trong tệp gốc", true);
    }
  }

  return { hasGps, gpsSummary };
}

export function inspectImageMetadata(buffer: ArrayBuffer): ImageMetadataReport {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const entries: ImageMetadataEntry[] = [];

  if (bytes.length < 12) {
    return { format: "OTHER", hasMetadata: false, hasGps: false, gpsSummary: null, entries };
  }

  // JPEG: FF D8
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    let hasGps = false;
    let gpsSummary: string | null = null;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) break;
      while (offset < bytes.length && bytes[offset] === 0xff) offset++;
      if (offset >= bytes.length) break;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) break; // SOS / EOI
      if (offset + 2 > bytes.length) break;
      const segmentLen = view.getUint16(offset, false);
      if (segmentLen < 2 || offset + segmentLen > bytes.length) break;

      if (marker === 0xe1 && segmentLen > 8 && readAscii(view, offset + 2, 4) === "Exif") {
        const gps = parseTiffExif(view, offset + 8, entries);
        if (gps.hasGps) {
          hasGps = true;
          gpsSummary = gps.gpsSummary;
        }
      }
      offset += segmentLen;
    }
    return {
      format: "JPEG",
      hasMetadata: entries.length > 0 || hasGps,
      hasGps,
      gpsSummary,
      entries,
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    let offset = 8;
    let hasGps = false;
    let gpsSummary: string | null = null;
    const decoder = new TextDecoder("utf-8", { fatal: false });
    while (offset + 12 <= bytes.length) {
      const length = view.getUint32(offset, false);
      const chunkType = readAscii(view, offset + 4, 4);
      const dataStart = offset + 8;
      if (dataStart + length + 4 > bytes.length) break;

      if (chunkType === "tEXt" && length > 0 && length < 4096) {
        const chunkBytes = bytes.subarray(dataStart, dataStart + length);
        const nullIdx = chunkBytes.indexOf(0);
        if (nullIdx > 0 && nullIdx < length - 1) {
          const key = decoder.decode(chunkBytes.subarray(0, nullIdx)).trim();
          const value = decoder.decode(chunkBytes.subarray(nullIdx + 1)).trim().slice(0, 140);
          if (key && value && !entries.some((e) => e.key === key)) {
            entries.push({
              key,
              label: key,
              value,
              sensitive: /author|gps|location|camera|serial|device/i.test(key),
            });
          }
        }
      } else if (chunkType === "eXIf" && length >= 8) {
        const gps = parseTiffExif(view, dataStart, entries);
        if (gps.hasGps) {
          hasGps = true;
          gpsSummary = gps.gpsSummary;
        }
      } else if (chunkType === "IEND") {
        break;
      }
      offset = dataStart + length + 4;
    }
    return {
      format: "PNG",
      hasMetadata: entries.length > 0 || hasGps,
      hasGps,
      gpsSummary,
      entries,
    };
  }

  // WebP: RIFF .... WEBP
  if (readAscii(view, 0, 4) === "RIFF" && readAscii(view, 8, 4) === "WEBP") {
    let offset = 12;
    let hasGps = false;
    let gpsSummary: string | null = null;
    while (offset + 8 <= bytes.length) {
      const chunkType = readAscii(view, offset, 4);
      const chunkSize = view.getUint32(offset + 4, true);
      const dataStart = offset + 8;
      if (dataStart + chunkSize > bytes.length) break;
      if (chunkType === "EXIF" && chunkSize >= 8) {
        const tiffStart = readAscii(view, dataStart, 4) === "Exif" ? dataStart + 6 : dataStart;
        const gps = parseTiffExif(view, tiffStart, entries);
        if (gps.hasGps) {
          hasGps = true;
          gpsSummary = gps.gpsSummary;
        }
      }
      offset = dataStart + chunkSize + (chunkSize % 2);
    }
    return {
      format: "WebP",
      hasMetadata: entries.length > 0 || hasGps,
      hasGps,
      gpsSummary,
      entries,
    };
  }

  return { format: "OTHER", hasMetadata: false, hasGps: false, gpsSummary: null, entries };
}
