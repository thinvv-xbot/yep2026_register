/**
 * Google Apps Script — XBOT Magazine YEP 2026 RSVP Receiver
 *
 * Cách cài đặt:
 * 1. Mở file Google Sheets của bạn → Tiện ích mở rộng (Extensions) → Apps Script.
 * 2. Xóa mã mặc định và dán toàn bộ nội dung file này vào Code.gs → Lưu (Ctrl/Cmd + S).
 * 3. Bấm Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment):
 *    - Chọn loại: Ứng dụng web (Web app)
 *    - Thực thi dưới tên (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 4. Cấp quyền khi được hỏi → sao chép URL kết thúc bằng `/exec`.
 * 5. Dán URL đó vào biến môi trường `VITE_GOOGLE_SHEET_URL` trong project web-app.
 */

var SHEET_NAME = 'RSVP';
var HEADERS = [
  'submittedAt',
  'passId',
  'fullName',
  'department',
  'attendance',
  'guestCount',
  'guestNames',
  'declineReason',
  'iconicTitle',
  'signatureQuote',
];

function sanitizeCell_(value) {
  var str = String(value == null ? '' : value).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getTargetSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return jsonResponse_({
    ok: true,
    message: 'XBOT YEP 2026 RSVP endpoint is ready.',
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonResponse_({
      ok: false,
      error: 'Hệ thống đang bận, vui lòng thử lại sau giây lát.',
    });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'Không có dữ liệu gửi lên.' });
    }

    var data = JSON.parse(e.postData.contents);
    var passId = String(data.passId || '').trim();
    var fullName = String(data.fullName || '').trim();
    var department = String(data.department || '').trim();
    var attendanceRaw = String(data.attendance || '').trim();
    var declineReason = String(data.declineReason || '').trim();

    if (!passId || !fullName || !department) {
      return jsonResponse_({ ok: false, error: 'Thiếu thông tin bắt buộc.' });
    }
    if (attendanceRaw !== 'yes' && attendanceRaw !== 'no') {
      return jsonResponse_({ ok: false, error: 'Trạng thái tham dự không hợp lệ.' });
    }
    if (attendanceRaw === 'no' && !declineReason) {
      return jsonResponse_({ ok: false, error: 'Thiếu lí do không thể tham dự.' });
    }

    var isAttending = attendanceRaw === 'yes';
    var parsedGuests = isAttending ? Number(data.guestCount || 0) : 0;
    if (!isFinite(parsedGuests) || parsedGuests < 0) parsedGuests = 0;
    if (parsedGuests > 10) parsedGuests = 10;
    parsedGuests = Math.floor(parsedGuests);

    var guestNamesStr = '';
    if (isAttending) {
      if (Array.isArray(data.guestNames)) {
        guestNamesStr = data.guestNames
          .map(function (name) {
            return String(name || '').trim();
          })
          .filter(Boolean)
          .join(', ');
      } else if (typeof data.guestNames === 'string') {
        guestNamesStr = data.guestNames.trim();
      }
    }

    var rowValues = [
      sanitizeCell_(data.submittedAt || new Date().toISOString()),
      sanitizeCell_(passId),
      sanitizeCell_(fullName),
      sanitizeCell_(department),
      isAttending ? 'Tham dự' : 'Không tham dự',
      isAttending && parsedGuests > 0 ? parsedGuests : 0,
      sanitizeCell_(guestNamesStr),
      sanitizeCell_(isAttending ? '' : declineReason),
      sanitizeCell_(data.iconicTitle || ''),
      sanitizeCell_(data.signatureQuote || ''),
    ];

    var sheet = getTargetSheet_();
    var lastRow = sheet.getLastRow();
    var existingRow = -1;

    if (lastRow > 1) {
      var passIds = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
      for (var i = 0; i < passIds.length; i++) {
        if (String(passIds[i][0]).trim() === passId) {
          existingRow = i + 2;
          break;
        }
      }
    }

    if (existingRow !== -1) {
      sheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
      return jsonResponse_({ ok: true, action: 'updated', passId: passId });
    }

    sheet.appendRow(rowValues);
    return jsonResponse_({ ok: true, action: 'created', passId: passId });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'Không thể ghi dữ liệu vào Google Sheets.',
    });
  } finally {
    lock.releaseLock();
  }
}
