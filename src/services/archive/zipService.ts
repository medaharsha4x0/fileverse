import type JSZip from 'jszip';

async function loadJSZip() {
  const mod = await import('jszip');
  return mod.default;
}

export interface ArchiveEntryInfo {
  id: string;
  rawPath: string;
  safePath: string;
  isDirectory: boolean;
  compressedSize: number;
  uncompressedSize: number;
  date: Date | null;
  unsafe: boolean;
  unsafeReason?: string;
}

/**
 * Validates a ZIP entry path to prevent directory traversal (Zip Slip) attacks.
 * Blocks `..` segments, absolute paths, Windows drive letters, backslashes escaping,
 * and null bytes.
 */
export function validateArchivePath(rawPath: string): {
  safe: boolean;
  normalized: string;
  reason?: string;
} {
  if (!rawPath || rawPath.includes('\0')) {
    return { safe: false, normalized: '', reason: 'Contains null byte or empty path' };
  }

  const unified = rawPath.replace(/\\/g, '/');

  if (unified.startsWith('/') || /^[a-zA-Z]:/.test(unified)) {
    return {
      safe: false,
      normalized: unified,
      reason: 'Absolute path is blocked for safety',
    };
  }

  const segments = unified.split('/');
  if (segments.some((seg) => seg === '..')) {
    return {
      safe: false,
      normalized: unified,
      reason: 'Directory traversal sequence (../) detected and blocked',
    };
  }

  const cleanedSegments = segments.filter((seg) => seg !== '' && seg !== '.');
  return {
    safe: true,
    normalized: cleanedSegments.join('/'),
  };
}

/**
 * Reads a ZIP archive and audits every entry path for safety before preview or extraction.
 */
export async function inspectZipArchive(file: File): Promise<{
  zip: JSZip;
  entries: ArchiveEntryInfo[];
  unsafeCount: number;
}> {
  const JSZip = await loadJSZip();
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const entries: ArchiveEntryInfo[] = [];
  let unsafeCount = 0;

  zip.forEach((relativePath, entry) => {
    const check = validateArchivePath(relativePath);
    if (!check.safe) {
      unsafeCount += 1;
    }

    const internal = entry as unknown as {
      _data?: { compressedSize?: number; uncompressedSize?: number };
    };

    entries.push({
      id: `${relativePath}-${entries.length}`,
      rawPath: relativePath,
      safePath: check.normalized || relativePath,
      isDirectory: entry.dir,
      compressedSize: internal._data?.compressedSize ?? 0,
      uncompressedSize: internal._data?.uncompressedSize ?? 0,
      date: entry.date ?? null,
      unsafe: !check.safe,
      unsafeReason: check.reason,
    });
  });

  // Sort directories first, then alphabetically by path
  entries.sort((a, b) => {
    if (a.unsafe !== b.unsafe) return a.unsafe ? -1 : 1;
    if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
    return a.rawPath.localeCompare(b.rawPath);
  });

  return { zip, entries, unsafeCount };
}

/**
 * Creates a real compressed ZIP Blob from user-selected files.
 */
export async function createZipArchive(
  files: File[],
  compressionLevel: number,
  onProgress?: (percent: number) => void,
): Promise<{ blob: Blob; entryCount: number }> {
  const JSZip = await loadJSZip();
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const file of files) {
    // Strip any accidental path prefixes
    const baseName = file.name.replace(/\\/g, '/').split('/').pop() || 'file';
    const check = validateArchivePath(baseName);
    const safeName = check.safe && check.normalized ? check.normalized : 'file';

    const count = usedNames.get(safeName);
    let finalName = safeName;
    if (count !== undefined) {
      const dot = safeName.lastIndexOf('.');
      const stem = dot > 0 ? safeName.slice(0, dot) : safeName;
      const ext = dot > 0 ? safeName.slice(dot) : '';
      finalName = `${stem} (${count + 1})${ext}`;
      usedNames.set(safeName, count + 1);
    } else {
      usedNames.set(safeName, 1);
    }

    zip.file(finalName, file);
  }

  const blob = await zip.generateAsync(
    {
      type: 'blob',
      compression: compressionLevel === 0 ? 'STORE' : 'DEFLATE',
      compressionOptions: compressionLevel === 0 ? undefined : { level: compressionLevel },
    },
    (metadata) => {
      onProgress?.(Math.round(metadata.percent));
    },
  );

  return { blob, entryCount: files.length };
}

/**
 * Extracts one safe file entry as a Blob. Throws if path validation fails.
 */
export async function extractSingleZipEntry(
  zip: JSZip,
  entry: ArchiveEntryInfo,
): Promise<{ blob: Blob; downloadName: string }> {
  const check = validateArchivePath(entry.rawPath);
  if (!check.safe) {
    throw new Error(`Blocked unsafe entry "${entry.rawPath}": ${check.reason}`);
  }
  const zipEntry = zip.file(entry.rawPath);
  if (!zipEntry) {
    throw new Error(`File "${entry.rawPath}" could not be read from archive.`);
  }
  const blob = await zipEntry.async('blob');
  const downloadName = check.normalized.split('/').pop() || 'extracted-file';
  return { blob, downloadName };
}

/**
 * Re-packages selected safe entries into a clean, traversal-free ZIP download.
 */
export async function repackSafeZipEntries(
  zip: JSZip,
  entries: ArchiveEntryInfo[],
  onProgress?: (percent: number) => void,
): Promise<Blob> {
  const JSZip = await loadJSZip();
  const safeOut = new JSZip();
  let added = 0;

  for (const entry of entries) {
    if (entry.isDirectory || entry.unsafe) continue;
    const check = validateArchivePath(entry.rawPath);
    if (!check.safe || !check.normalized) continue;
    const zipEntry = zip.file(entry.rawPath);
    if (!zipEntry) continue;
    const data = await zipEntry.async('uint8array');
    safeOut.file(check.normalized, data);
    added += 1;
  }

  if (added === 0) {
    throw new Error('No safe files selected to extract.');
  }

  return safeOut.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (metadata) => onProgress?.(Math.round(metadata.percent)),
  );
}
