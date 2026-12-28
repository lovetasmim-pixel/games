export type MfsProviderId =
  | 'bkash_app'
  | 'bkash_priyo'
  | 'nagad_app'
  | 'nagad_ussd'
  | 'rocket'
  | 'upay_app';

export interface MfsProviderOption {
  id: MfsProviderId;
  label: string;
  ratePercent: number;
  note: string;
}

export const MFS_PROVIDERS: readonly MfsProviderOption[] = [
  {
    id: 'bkash_app',
    label: 'বিকাশ (সাধারণ এজেন্ট / অ্যাপ)',
    ratePercent: 1.85,
    note: 'প্রতি হাজারে ১৮.৫০ টাকা',
  },
  {
    id: 'bkash_priyo',
    label: 'বিকাশ (প্রিয় এজেন্ট)',
    ratePercent: 1.49,
    note: 'প্রতি হাজারে ১৪.৯০ টাকা',
  },
  {
    id: 'nagad_app',
    label: 'নগদ (অ্যাপ ক্যাশ-আউট)',
    ratePercent: 1.25,
    note: 'প্রতি হাজারে ১২.৫০ টাকা',
  },
  {
    id: 'nagad_ussd',
    label: 'নগদ (*১৬৭# ইউএসএসডি)',
    ratePercent: 1.5,
    note: 'প্রতি হাজারে ১৫.০০ টাকা',
  },
  {
    id: 'rocket',
    label: 'রকেট (DBBL এজেন্ট)',
    ratePercent: 1.67,
    note: 'প্রতি হাজারে ১৬.৭০ টাকা',
  },
  {
    id: 'upay_app',
    label: 'উপায় (অ্যাপ ক্যাশ-আউট)',
    ratePercent: 1.4,
    note: 'প্রতি হাজারে ১৪.০০ টাকা',
  },
] as const;

export interface MfsFeeResult {
  amount: number;
  ratePercent: number;
  fee: number;
  totalRequired: number;
  netIfDeducted: number;
  feePerThousand: number;
}

export function calculateMfsCashOut(
  rawAmount: number,
  providerId: MfsProviderId,
): MfsFeeResult {
  const provider =
    MFS_PROVIDERS.find((p) => p.id === providerId) || MFS_PROVIDERS[0];
  const amount =
    Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;
  const fee = Math.round(amount * (provider.ratePercent / 100) * 100) / 100;
  const totalRequired = Math.round((amount + fee) * 100) / 100;
  const netIfDeducted = Math.max(0, Math.round((amount - fee) * 100) / 100);
  const feePerThousand = Math.round(provider.ratePercent * 10 * 100) / 100;

  return {
    amount,
    ratePercent: provider.ratePercent,
    fee,
    totalRequired,
    netIfDeducted,
    feePerThousand,
  };
}

export type LandUnit = 'decimal' | 'katha' | 'bigha' | 'acre' | 'sqft';

export interface LandUnitOption {
  id: LandUnit;
  label: string;
  sqFtPerUnit: number;
}

export const LAND_UNITS: readonly LandUnitOption[] = [
  { id: 'decimal', label: 'শতাংশ (ডিসিমাল)', sqFtPerUnit: 435.6 },
  { id: 'katha', label: 'কাঠা (৭২০ বর্গফুট)', sqFtPerUnit: 720 },
  { id: 'bigha', label: 'বিঘা (২০ কাঠা)', sqFtPerUnit: 14400 },
  { id: 'acre', label: 'একর (১০০ শতাংশ)', sqFtPerUnit: 43560 },
  { id: 'sqft', label: 'বর্গফুট (Sq Ft)', sqFtPerUnit: 1 },
] as const;

export type LandConversionResult = Record<LandUnit, number>;

export function convertBdLandArea(
  rawValue: number,
  fromUnit: LandUnit,
): LandConversionResult {
  const safeVal = Number.isFinite(rawValue) && rawValue > 0 ? rawValue : 0;
  const source = LAND_UNITS.find((u) => u.id === fromUnit) || LAND_UNITS[0];
  const totalSqFt = safeVal * source.sqFtPerUnit;

  return {
    decimal: Math.round((totalSqFt / 435.6) * 10000) / 10000,
    katha: Math.round((totalSqFt / 720) * 10000) / 10000,
    bigha: Math.round((totalSqFt / 14400) * 10000) / 10000,
    acre: Math.round((totalSqFt / 43560) * 10000) / 10000,
    sqft: Math.round(totalSqFt * 100) / 100,
  };
}

export interface DocChecklistGroup {
  id: string;
  title: string;
  portalUrl: string;
  items: { id: string; label: string }[];
}

export const BD_DOC_CHECKLISTS: readonly DocChecklistGroup[] = [
  {
    id: 'epassport',
    title: 'ই-পাসপোর্ট আবেদন',
    portalUrl: 'https://www.epassport.gov.bd/',
    items: [
      { id: 'ep-1', label: 'মূল জাতীয় পরিচয়পত্র (NID) বা অনলাইন জন্ম নিবন্ধন সনদ' },
      { id: 'ep-2', label: 'বর্তমান ও স্থায়ী ঠিকানার প্রমাণপত্র (বিদ্যুৎ/গ্যাস বিল)' },
      { id: 'ep-3', label: 'অনলাইনে আবেদন ফরম পূরণ ও A-Challan / ব্যাংক ফি রসিদ' },
      { id: 'ep-4', label: 'আগের পাসপোর্ট থাকলে মূল কপি ও ফটোকপি (নবায়নের ক্ষেত্রে)' },
      { id: 'ep-5', label: 'পেশার প্রমাণপত্র বা এনওসি (সরকারি/চাকরিজীবী হলে)' },
    ],
  },
  {
    id: 'nid',
    title: 'এনআইডি ও তথ্য সংশোধন',
    portalUrl: 'https://services.nidw.gov.bd/',
    items: [
      { id: 'nid-1', label: 'এসএসসি বা সমমান পরীক্ষার সনদ (নাম/জন্মতারিখ সংশোধনে)' },
      { id: 'nid-2', label: 'অনলাইন ১৭-সংখ্যার জন্ম নিবন্ধন সনদ (BDRIS যাচাইকৃত)' },
      { id: 'nid-3', label: 'পিতা-মাতার এনআইডি কপি ও পাসপোর্ট/কাবিননামা (প্রযোজ্য ক্ষেত্রে)' },
      { id: 'nid-4', label: 'বিকাশ/রকেটের মাধ্যমে নির্ধারিত সংশোধন ফি পরিশোধ রসিদ' },
    ],
  },
  {
    id: 'bdris',
    title: 'জন্ম নিবন্ধন সনদ',
    portalUrl: 'https://bdris.gov.bd/',
    items: [
      { id: 'bd-1', label: 'ইপিআই টিকা কার্ড বা হাসপাতালের জন্ম সনদ / ছাড়পত্র' },
      { id: 'bd-2', label: 'পিতা ও মাতার অনলাইন জন্ম নিবন্ধন ও এনআইডি কপি' },
      { id: 'bd-3', label: 'স্থায়ী ঠিকানার হোল্ডিং ট্যাক্স বা ইউটিলিটি বিল পরিশোধের রসিদ' },
      { id: 'bd-4', label: 'ইউনিয়ন পরিষদ / পৌরসভা / সিটি কর্পোরেশনে আবেদন প্রিন্ট জমা' },
    ],
  },
  {
    id: 'brta',
    title: 'ড্রাইভিং লাইসেন্স (BRTA)',
    portalUrl: 'https://bsp.brta.gov.bd/',
    items: [
      { id: 'br-1', label: 'জাতীয় পরিচয়পত্র (NID) ও সর্বনিম্ন ৮ম শ্রেণি পাসের সনদ' },
      { id: 'br-2', label: 'রেজিস্টার্ড ডাক্তার কর্তৃক স্বাক্ষরিত মেডিকেল সার্টিফিকেট ও রক্তের গ্রুপ' },
      { id: 'br-3', label: 'সদ্য তোলা পাসপোর্ট ও স্ট্যাম্প সাইজের রঙিন ছবি' },
      { id: 'br-4', label: 'BSP পোর্টালে লার্নার ফি জমা ও বায়োমেট্রিক/ড্রাইভিং টেস্ট স্লিপ' },
    ],
  },
  {
    id: 'pcc',
    title: 'পুলিশ ক্লিয়ারেন্স (PCC)',
    portalUrl: 'https://pcc.police.gov.bd/',
    items: [
      { id: 'pcc-1', label: 'কমপক্ষে ৩ মাস মেয়াদ থাকা বৈধ পাসপোর্টের স্ক্যান কপি' },
      { id: 'pcc-2', label: 'সোনালী ব্যাংক বা অনলাইন এ-চালানে ৫০০ টাকা সরকারি ফি রসিদ' },
      { id: 'pcc-3', label: 'পাসপোর্টের ঠিকানা ও বর্তমান থানার সঠিক তথ্য যাচাই' },
    ],
  },
] as const;

export function getChecklistProgress(
  checkedIds: string[],
  items: readonly { id: string }[],
): { completed: number; total: number; percent: number } {
  const total = items.length;
  if (total === 0) return { completed: 0, total: 0, percent: 0 };
  const set = new Set(checkedIds);
  const completed = items.filter((item) => set.has(item.id)).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export interface BdGradeOption {
  label: string;
  letter: string;
  point: number;
}

export const BD_GRADE_OPTIONS: readonly BdGradeOption[] = [
  { label: 'A+ (৮০–১০০%) · ৫.০০', letter: 'A+', point: 5.0 },
  { label: 'A (৭০–৭৯%) · ৪.০০', letter: 'A', point: 4.0 },
  { label: 'A- (৬০–৬৯%) · ৩.৫০', letter: 'A-', point: 3.5 },
  { label: 'B (৫০–৫৯%) · ৩.০০', letter: 'B', point: 3.0 },
  { label: 'C (৪০–৪৯%) · ২.০০', letter: 'C', point: 2.0 },
  { label: 'D (৩৩–৩৯%) · ১.০০', letter: 'D', point: 1.0 },
  { label: 'F (০–৩২%) · ০.০০', letter: 'F', point: 0.0 },
] as const;

export interface BdGpaResult {
  gpa: number;
  letterGrade: string;
  isFailed: boolean;
  isGoldenAPlus: boolean;
  optionalBonus: number;
}

export function calculateBdBoardGpa(
  compulsoryPoints: number[],
  optionalPoint: number | null = null,
): BdGpaResult {
  const valid = compulsoryPoints.filter((p) => Number.isFinite(p) && p >= 0);
  if (valid.length === 0) {
    return {
      gpa: 0,
      letterGrade: 'F',
      isFailed: true,
      isGoldenAPlus: false,
      optionalBonus: 0,
    };
  }

  if (valid.some((p) => p < 1)) {
    return {
      gpa: 0,
      letterGrade: 'F',
      isFailed: true,
      isGoldenAPlus: false,
      optionalBonus: 0,
    };
  }

  const optionalBonus =
    optionalPoint !== null && Number.isFinite(optionalPoint) && optionalPoint > 2
      ? Math.round((optionalPoint - 2) * 100) / 100
      : 0;

  const totalSum = valid.reduce((sum, p) => sum + p, 0) + optionalBonus;
  const gpa = Math.min(5, Math.round((totalSum / valid.length) * 100) / 100);
  const isGoldenAPlus =
    valid.every((p) => p === 5) && (optionalPoint === null || optionalPoint === 5);

  const letterGrade =
    gpa >= 5
      ? 'A+'
      : gpa >= 4
        ? 'A'
        : gpa >= 3.5
          ? 'A-'
          : gpa >= 3
            ? 'B'
            : gpa >= 2
              ? 'C'
              : gpa >= 1
                ? 'D'
                : 'F';

  return {
    gpa,
    letterGrade,
    isFailed: false,
    isGoldenAPlus,
    optionalBonus,
  };
}

