export type AssetSlotStatus = 'ready' | 'placeholder' | 'optional';

export interface EditorialAssetSlot {
  /** Unique slot identifier for easy tracking and replacement */
  id: string;
  /** Magazine page where this visual belongs */
  pageNumber: string;
  /** Human-readable section title */
  section: string;
  /** Short editorial label displayed in placeholder frames */
  placeholderTitle: string;
  /** Guidance on what real XBOT employee photo to provide */
  placeholderHint: string;
  /** Aspect ratio of the container */
  aspectRatio: '2:3' | '3:4' | '16:9' | '1:1';
  /** Current readiness state */
  status: AssetSlotStatus;
  /** Final processed editorial image URL (null when awaiting photo) */
  src: string | null;
  /** Original unedited employee photo path for reference/re-grading */
  originalSource: string | null;
  /** Subject label (only filled for provided employee assets) */
  subjectLabel?: string;
  /** Descriptive alt text for accessibility */
  alt: string;
  /** CSS object-position value tuned for container crop */
  objectPosition?: string;
}

/**
 * Centralized Editorial Visual Asset Registry for THE ICONS ISSUE — XBOT MAGAZINE.
 *
 * Guidelines:
 * - Replace or add real XBOT employee photos ONLY here (never hardcode image URLs in page components).
 * - Do not reuse the same employee photo across multiple pages unless intentional.
 * - Any slot with `src: null` renders an on-brand editorial placeholder marking where a photo is needed.
 */
export const EDITORIAL_ASSETS = {
  /**
   * Page 01 — Front Cover (Primary Hero Portrait)
   * Assigned employee photo #1 (provided via /assets/aistudio/image_b5bcda6e.png),
   * retouched into high-fashion deep-navy & electric-blue studio lighting.
   */
  coverPortrait: {
    id: 'cover-portrait',
    pageNumber: '01',
    section: 'Trang bìa',
    placeholderTitle: 'Ảnh bìa',
    placeholderHint: 'Chân dung người bí ẩn trang bìa XBOT (2:3)',
    aspectRatio: '2:3',
    status: 'ready',
    src: '/src/assets/images/mystery_cover_icon_1798186419458.jpg',
    originalSource: '/src/assets/images/xbot_cover_portrait_1798083994898.jpg',
    subjectLabel: 'Gương mặt bí ẩn · Trang nhất 2026',
    alt: 'Hình tượng người bí ẩn với dấu chấm hỏi phát sáng trên khuôn mặt cho trang bìa XBOT Magazine 2026',
    objectPosition: '50% 14%',
  },

  /**
   * Page 02 — Editor's Note (Group / Storytelling Moment)
   * Currently keeps the architectural stage backdrop with a subtle pending marker.
   * Add a real team photo URL to `src` and set `status: 'ready'` to display it.
   */
  editorsNoteFeature: {
    id: 'editors-note-feature',
    pageNumber: '02',
    section: 'Lời ngỏ',
    placeholderTitle: 'Cần ảnh tập thể',
    placeholderHint: 'Ảnh tập thể hoặc khoảnh khắc XBOT (16:9)',
    aspectRatio: '16:9',
    status: 'placeholder',
    src: '/src/assets/images/xbot_all.jpg',
    originalSource: null,
    alt: 'Khoảnh khắc tập thể XBOT cho trang Lời ngỏ YEP 2026',
    objectPosition: '50% 35%',
  },

  /**
   * Reserved for separate Invitation Card (Event Details — previously Page 03)
   * Existing layout is typographic; reserved here for centralized tracking.
   */
  eventDetailsMoment: {
    id: 'event-details-moment',
    pageNumber: '03',
    section: 'Chi tiết sự kiện',
    placeholderTitle: 'Khoảnh khắc tập thể',
    placeholderHint: 'Ảnh sự kiện / tập thể XBOT tùy chọn (16:9)',
    aspectRatio: '16:9',
    status: 'optional',
    src: null,
    originalSource: null,
    alt: 'Khoảnh khắc đáng nhớ của XBOT cho trang Chi tiết sự kiện',
    objectPosition: '50% 50%',
  },

  /**
   * Reserved for separate Invitation Card (The Invitation — previously Page 04)
   * Previously reused the old AI/stock flyer crop (image_f5edc027.png).
   * Kept as a clean marked placeholder until a second distinct XBOT employee photo is supplied.
   */
  invitationPortrait: {
    id: 'invitation-portrait',
    pageNumber: '04',
    section: 'Thư mời',
    placeholderTitle: 'Chờ bổ sung ảnh',
    placeholderHint: 'Gán chân dung nhân viên XBOT #02 (2:3)',
    aspectRatio: '2:3',
    status: 'placeholder',
    src: null,
    originalSource: null,
    alt: 'Vị trí ảnh chân dung nhân viên XBOT thứ hai trên trang Thư mời',
    objectPosition: '50% 20%',
  },

  /**
   * Page 03 & 04 — Registration Success / Back Cover Icon Pass
   * Existing layout uses a typographic digital pass + QR emblem; reserved for future visual.
   */
  registrationSuccessVisual: {
    id: 'icons-club-visual',
    pageNumber: '03–04',
    section: 'Icons Club / Thẻ Icon',
    placeholderTitle: 'Hình ảnh Icons Club',
    placeholderHint: 'Biểu tượng hoặc chân dung Icons Club tùy chọn (1:1)',
    aspectRatio: '1:1',
    status: 'optional',
    src: null,
    originalSource: null,
    alt: 'Hình ảnh thành viên XBOT Icons Club',
    objectPosition: '50% 30%',
  },
} as const satisfies Record<string, EditorialAssetSlot>;

export type EditorialAssetKey = keyof typeof EDITORIAL_ASSETS;
