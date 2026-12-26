import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BusinessProfileSettings } from '../types/domain';

export function formatDate(
  value: string | null | undefined,
  pattern: string = 'dd MMM yyyy'
): string {
  if (!value) return '—';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return value;
  return format(parsed, pattern);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = parseISO(value);
  if (!isValid(parsed)) return value;
  return format(parsed, 'dd MMM yyyy, HH:mm');
}

export function formatInr(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function daysUntilDate(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return null;
  return differenceInCalendarDays(parsed, new Date());
}

export type ExpiryFlag = 'expired' | 'expiring_soon' | 'ok' | 'unknown';

export function getExpiryFlag(
  expiryDateEntered: string | null | undefined,
  warningDays: number = 7
): ExpiryFlag {
  const days = daysUntilDate(expiryDateEntered);
  if (days === null) return 'unknown';
  if (days < 0) return 'expired';
  if (days <= warningDays) return 'expiring_soon';
  return 'ok';
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const time = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix.toLowerCase()}_${time}${rand}`;
}

export function nextReferenceCode(prefix: string, existingRefs: string[]): string {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`, 'i');
  let maxNum = 0;
  for (const ref of existingRefs) {
    const match = ref.match(pattern);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = String(maxNum + 1).padStart(4, '0');
  return `${prefix}-${year}-${next}`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportToPdf(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
  profile: BusinessProfileSettings
): void {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Burgundy header bar
  doc.setFillColor(122, 28, 51);
  doc.rect(0, 0, pageWidth, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`LEO BloodConnect — ${profile.organizationName}`, 14, 11.5);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('DEMO — SYNTHETIC DATA ONLY', pageWidth - 14, 11.5, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 28);

  doc.setTextColor(71, 85, 105);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(subtitle, 14, 34);
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}  |  Powered by Legendary One`, 14, 39);

  autoTable(doc, {
    startY: 44,
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [122, 28, 51],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `${profile.demoWatermarkText} • Page ${data.pageNumber} of ${pageCount}`,
        14,
        doc.internal.pageSize.getHeight() - 8
      );
      doc.text(
        'Powered by Legendary One • www.legendaryone.in',
        pageWidth - 14,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'right' }
      );
    },
  });

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
