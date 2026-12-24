import type { SubmittedRegistration } from '../types/magazine';

export type SheetSyncResult =
  | { status: 'synced'; action?: 'created' | 'updated' }
  | { status: 'skipped' }
  | { status: 'error'; message: string };

const REQUEST_TIMEOUT_MS = 12000;

function getConfiguredSheetUrl(): string | null {
  const raw = (import.meta.env.VITE_GOOGLE_SHEET_URL ?? '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isGoogleSheetsConfigured(): boolean {
  return getConfiguredSheetUrl() !== null;
}

export async function submitRegistrationToSheet(
  record: SubmittedRegistration
): Promise<SheetSyncResult> {
  const endpoint = getConfiguredSheetUrl();
  if (!endpoint) {
    return { status: 'skipped' };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // Use text/plain to avoid CORS preflight OPTIONS requests against Google Apps Script.
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        submittedAt: record.submittedAt,
        passId: record.passId,
        email: record.email ?? '',
        fullName: record.fullName,
        department: record.department,
        attendance: record.attendance,
        guestCount: record.guestCount ? Number(record.guestCount) : 0,
        guestNames: record.guestNames,
        declineReason: record.declineReason,
        iconicTitle: record.iconicTitle,
        signatureQuote: record.signatureQuote,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        status: 'error',
        message: 'Không thể kết nối tới Google Sheets. Vui lòng thử lại.',
      };
    }

    const result = (await response.json().catch(() => null)) as {
      ok?: boolean;
      action?: 'created' | 'updated';
      error?: string;
    } | null;

    if (result && result.ok === false) {
      return {
        status: 'error',
        message: result.error || 'Google Sheets từ chối lưu dữ liệu.',
      };
    }

    return {
      status: 'synced',
      action: result?.action,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        status: 'error',
        message: 'Gửi dữ liệu quá lâu. Vui lòng kiểm tra mạng và thử lại.',
      };
    }
    return {
      status: 'error',
      message: 'Không thể lưu lên Google Sheets. Vui lòng thử lại.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
