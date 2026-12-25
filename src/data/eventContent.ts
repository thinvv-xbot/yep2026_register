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

export interface QuotePromptItem {
  id: string;
  question: string;
  starter: string;
}

export interface QuotePromptSection {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  questions: QuotePromptItem[];
}

export const QUOTE_PROMPT_SECTIONS: QuotePromptSection[] = [
  {
    id: 'rewind-2026',
    index: '01',
    title: 'Nhìn lại 2026',
    subtitle: 'Chọn 1–2 ý về dấu ấn cá nhân',
    questions: [
      {
        id: 'highlight',
        question: 'Khoảnh khắc nào trong năm 2026 khiến bạn tự hào hoặc nhớ mãi nhất?',
        starter: 'Khoảnh khắc đáng nhớ nhất của mình trong 2026 là ...',
      },
      {
        id: 'challenge',
        question: 'Thử thách lớn nhất bạn đã vượt qua trong năm qua là gì?',
        starter: 'Thử thách lớn nhất mình từng vượt qua là ...',
      },
      {
        id: 'growth',
        question: 'Bài học hoặc bước trưởng thành rõ nhất của bạn sau một năm?',
        starter: 'Điều khiến mình trưởng thành hơn cả trong năm qua là ...',
      },
    ],
  },
  {
    id: 'team-xbot',
    index: '02',
    title: 'Đồng đội & Dấu ấn XBOT',
    subtitle: 'Chọn 1–2 ý về tập thể & công việc',
    questions: [
      {
        id: 'teamwork',
        question: 'Điều gì ở đồng đội hoặc XBOT đã tiếp năng lượng cho bạn?',
        starter: 'Điều mình trân trọng nhất ở đồng đội XBOT là ...',
      },
      {
        id: 'sprint',
        question: 'Một kỷ niệm "chạy nước rút" hay dự án đáng nhớ cùng team?',
        starter: 'Kỷ niệm khó quên nhất cùng team là lúc ...',
      },
      {
        id: 'thanks',
        question: 'Bạn muốn gửi lời cảm ơn nhanh tới ai hoặc team nào trong 2026?',
        starter: 'Cảm ơn ... vì đã luôn đồng hành trong suốt năm qua.',
      },
    ],
  },
  {
    id: 'what-if',
    index: '03',
    title: 'Nếu như...',
    subtitle: 'Chọn 1–2 ý để kể những điều thú vị',
    questions: [
      {
        id: 'self-lookback',
        question: 'Nếu có thể gửi một tin nhắn cho bản thân vào ngày đầu tiên đi làm, bạn sẽ nhắn gì',
        starter: 'Hãy ...',
      },
      {
        id: 'job-switch',
        question: 'Nếu được đổi công việc với bất kỳ ai trong công ty trong một tuần, bạn chọn ai?',
        starter: 'Mình sẽ chọn đổi với ...',
      },
      {
        id: 'giving-title',
        question: 'Nếu được trao danh hiệu cho một đồng nghiệp, bạn sẽ trao danh hiệu gì và cho ai?',
        starter: '... xứng đáng với danh hiệu ...',
      },
    ],
  },
  {
    id: 'ahead-2027',
    index: '04',
    title: 'Chốt hạ & Hướng tới 2027',
    subtitle: 'Chọn 1–2 ý để khép lại lời chia sẻ',
    questions: [
      {
        id: 'summary',
        question: 'Nếu tóm gọn cả năm 2026 trong một câu hoặc vài từ khóa, đó là gì?',
        starter: 'Tóm gọn 2026 của mình: ...',
      },
      {
        id: 'wish2027',
        question: 'Bạn đặt kỳ vọng hoặc lời chúc nào cho bản thân và XBOT năm 2027?',
        starter: 'Bước sang 2027, mình chúc XBOT và mọi người ...',
      },
      {
        id: 'yep-vibe',
        question: 'Cảm xúc của bạn trước đêm tiệc Year End Party 2026 lúc này?',
        starter: 'Hẹn gặp cả nhà tại YEP 2026 để cùng ...',
      },
    ],
  },
];


