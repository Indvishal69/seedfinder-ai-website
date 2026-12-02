'use client';

import { exportSeeds, type ExportFormat } from '../lib/seedLibrary';
import type { SeedResult } from '../lib/seedTypes';

const FORMATS: { format: ExportFormat; label: string; title: string }[] = [
  { format: 'txt', label: 'TXT', title: 'Plain text list' },
  { format: 'csv', label: 'CSV', title: 'Spreadsheet (Excel, Google Sheets)' },
  { format: 'json', label: 'JSON', title: 'Raw data' },
];

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Download a list of seeds as TXT, CSV or JSON. Everything happens in the browser. */
export default function ExportButtons({
  seeds,
  filename,
  onDone,
}: {
  seeds: SeedResult[];
  /** File name without extension; today's date is added. */
  filename: string;
  onDone?: (message: string) => void;
}) {
  function run(format: ExportFormat) {
    if (!seeds.length) return;
    const { content, mime, extension } = exportSeeds(seeds, format);
    const day = new Date().toISOString().slice(0, 10);
    // The byte-order mark lets Excel open UTF-8 CSV files correctly.
    download(`${filename}-${day}.${extension}`, format === 'csv' ? `﻿${content}` : content, mime);
    onDone?.(`⬇️ Downloaded ${seeds.length} seed${seeds.length === 1 ? '' : 's'} as ${extension.toUpperCase()}`);
  }

  return (
    <span className="export-buttons" role="group" aria-label="Download seeds">
      <span className="export-label">⬇️ Download</span>
      {FORMATS.map(({ format, label, title }) => (
        <button key={format} type="button" className="chip-btn" title={title} disabled={!seeds.length} onClick={() => run(format)}>
          {label}
        </button>
      ))}
    </span>
  );
}
