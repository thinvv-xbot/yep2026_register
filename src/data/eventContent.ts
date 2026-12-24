/**
 * Centralized event and editorial copy (Vietnamese).
 * Brand names such as XBOT, YEP, THE ICONS ISSUE, and VOL. 2026 are preserved.
 */
export const EVENT_CONFIG = {
  magazineTitle: 'XBOT MAGAZINE',
  issueTitle: 'THE ICONS ISSUE',
  edition: 'VOL. 2026',
  editionLabel: 'ẤN BẢN ĐẶC BIỆT',
  tagline: 'Mỗi người một câu chuyện. Một người lên trang bìa.',
  eventName: 'YEAR END PARTY 2026',
  theme: 'THE ICONS ISSUE',
  date: '[NGÀY SỰ KIỆN]',
  time: '[GIỜ SỰ KIỆN]',
  venue: '[ĐỊA ĐIỂM]',
  dressCode: '[TRANG PHỤC]',
  contactEmail: 'events@xbot-magazine.com',
  contactSite: 'www.xbot-yep2026.com',
  /** URL được mã hóa trong mã QR trên trang bìa (đổi link thật tại đây) */
  barcodeUrl: 'https://www.xbot-yep2026.com',
  barcodeDigits: '100 10000 00101 000011',
} as const;

export const EDITORS_NOTE = {
  headline: 'MỘT NĂM ĐÁNG NHỚ.',
  subhead: '365 ngày, vô số thử thách, những ký ức khó quên.',
  paragraphs: [
    'Một năm qua là chuyến du hành vào những điều mới mẻ. Mười hai tháng bứt phá táo bạo và những đêm miệt mài đã đưa chúng ta về đích.',
    'Ấn bản sưu tầm này tôn vinh những con người phía sau từng chiến thắng. Mỗi thành viên thắp sáng ý tưởng đều xứng đáng sở hữu một trang trong 2026.',
  ],
  pullQuote: 'Mỗi dự án, mỗi cú chạy nước rút, mỗi chiến thắng lặng thầm đều viết nên trang nhất 2026.',
  signOff: 'Ban Biên Tập',
  signOffMeta: 'XBOT Magazine · Lưu trữ thường niên',
  figCaption: 'Ảnh 01 — Khai màn sân khấu chính, YEP 2026',
} as const;

export const INVITATION_COPY = {
  headline: 'BẠN LÀ MỘT PHẦN CÂU CHUYỆN.',
  intro:
    'Bạn không chỉ tham dự một buổi tiệc — bạn đang bước lên trang ấn bản sưu tầm dành cho những người làm nên 2026.',
  body:
    'Chân dung ánh xanh, lễ vinh danh, âm nhạc sống động và hội ngộ những gương mặt quen thuộc trong đêm chụp bìa của năm.',
  highlights: [
    { index: '01', label: 'Thảm đỏ', detail: 'Studio chụp chân dung' },
    { index: '02', label: 'Sân khấu chính', detail: 'Vinh danh Icons 2026' },
    { index: '03', label: 'Afterparty', detail: 'DJ trực tiếp & nâng ly' },
  ],
} as const;

export const DEPARTMENTS = [
  'Ban Lãnh đạo',
  'Chăm sóc khách hàng',
  'Dev',
  'Khối văn phòng',
  'Kinh doanh',
  'Triển khai',
  'Khác',
] as const;

export const ICONIC_TITLE_SUGGESTIONS = [
  'Kiến trúc sư đêm khuya',
  'Đạo diễn cú twist',
  'Trưởng phòng năng lượng',
  'Phù thủy điểm ảnh',
  'Chốt đơn thần tốc',
  'Huyền thoại bảng tính',
] as const;
