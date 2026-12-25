export type AttendanceOption = 'yes' | 'no' | '';

export interface RegistrationFormData {
  fullName: string;
  department: string;
  attendance: AttendanceOption;
  guestCount: string;
  guestNames: string[];
  declineReason: string;
  iconicTitle: string;
  signatureQuote: string;
  photoDataUrl: string;
}

export interface SubmittedRegistration extends RegistrationFormData {
  passId: string;
  submittedAt: string;
  email?: string;
}

export type ValidationErrors = Partial<Record<keyof RegistrationFormData, string>>;

export const TOTAL_PAGES = 4;
export const TOTAL_SPREADS = 3; // 0: Cover(1), 1: 2-3, 2: Back(4)
