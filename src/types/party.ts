import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'agent';
export type AgentStatus = 'active' | 'suspended';
export type Gender = 'Female' | 'Male' | 'Other';
export type AgeGroup = '18-25' | '26-35' | '36-50' | '51+';
export type MembershipTier = 'ordinary' | 'youth' | 'women_league' | 'life';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export type AuditAction =
  | 'member_created'
  | 'member_verified'
  | 'member_rejected'
  | 'member_updated'
  | 'member_deleted'
  | 'role_changed'
  | 'status_changed';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  assignedCounty: string;
  status: AgentStatus;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  nationalId?: string;
  updatedAt?: Timestamp | Date | null;
}

export interface PartyMember {
  memberId: string;
  membershipNumber: string;
  fullName: string;
  nationalId: string;
  phone: string;
  email?: string;
  county: string;
  constituency: string;
  ward: string;
  gender: Gender;
  ageGroup: AgeGroup;
  membershipTier: MembershipTier;
  verificationStatus: VerificationStatus;
  registeredByUid: string;
  registeredByName: string;
  offlineCapturedAt?: string;
  notes?: string;
  verifiedByUid?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface AuditLog {
  logId: string;
  action: AuditAction;
  targetId: string;
  actorUid: string;
  actorName: string;
  summary: string;
  createdAt?: Timestamp | Date | null;
}

export interface OfflineQueuedMember {
  queueId: string;
  memberId: string;
  membershipNumber: string;
  fullName: string;
  nationalId: string;
  phone: string;
  email: string;
  county: string;
  constituency: string;
  ward: string;
  gender: Gender;
  ageGroup: AgeGroup;
  membershipTier: MembershipTier;
  notes: string;
  offlineCapturedAt: string;
  ownerUid: string;
  ownerName: string;
  syncError?: string;
}

export const MEMBERSHIP_TIER_LABELS: Record<MembershipTier, string> = {
  ordinary: 'Ordinary Member',
  youth: 'Youth Vanguard',
  women_league: "Women's League",
  life: 'Life Patron',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  pending: 'Pending Review',
  verified: 'Verified',
  rejected: 'Rejected',
};

export const KENYA_COUNTIES: { name: string; code: string; constituencies: string[] }[] = [
  { name: 'Nairobi', code: 'NRB', constituencies: ['Westlands', 'Dagoretti North', 'Langata', 'Kibra', 'Embakasi East', 'Kasarani', 'Starehe', 'Makadara'] },
  { name: 'Mombasa', code: 'MSA', constituencies: ['Mvita', 'Nyali', 'Kisauni', 'Likoni', 'Changamwe', 'Jomvu'] },
  { name: 'Kisumu', code: 'KSM', constituencies: ['Kisumu Central', 'Kisumu East', 'Kisumu West', 'Seme', 'Nyando', 'Muhoroni'] },
  { name: 'Nakuru', code: 'NKU', constituencies: ['Nakuru Town East', 'Nakuru Town West', 'Naivasha', 'Gilgil', 'Molo', 'Bahati'] },
  { name: 'Kiambu', code: 'KBU', constituencies: ['Thika Town', 'Ruiru', 'Juja', 'Kiambu', 'Kikuyu', 'Limuru', 'Gatundu South'] },
  { name: 'Uasin Gishu', code: 'UGS', constituencies: ['Ainabkoi', 'Kapseret', 'Kesses', 'Moiben', 'Soy', 'Turbo'] },
  { name: 'Machakos', code: 'MCK', constituencies: ['Machakos Town', 'Mavoko', 'Kangundo', 'Kathiani', 'Masinga', 'Yatta'] },
  { name: 'Kilifi', code: 'KLF', constituencies: ['Kilifi North', 'Kilifi South', 'Malindi', 'Magarini', 'Kaloleni', 'Rabai'] },
  { name: 'Kakamega', code: 'KKG', constituencies: ['Lurambi', 'Shinyalu', 'Mumias West', 'Butere', 'Lugari', 'Likuyani'] },
  { name: 'Bungoma', code: 'BGM', constituencies: ['Kanduyi', 'Webuye East', 'Kimilili', 'Bumula', 'Sirisia', 'Mt. Elgon'] },
  { name: 'Meru', code: 'MRU', constituencies: ['Imenti North', 'Imenti South', 'Imenti Central', 'Tigania East', 'Igembe South'] },
  { name: 'Nyeri', code: 'NYR', constituencies: ['Nyeri Town', 'Tetu', 'Othaya', 'Mathira', 'Kieni', 'Mukurweini'] },
  { name: 'Kajiado', code: 'KJD', constituencies: ['Kajiado North', 'Kajiado East', 'Kajiado Central', 'Kajiado West', 'Kajiado South'] },
  { name: 'Muranga', code: 'MRG', constituencies: ['Kiharu', 'Kandara', 'Gatanga', 'Maragua', 'Kangema', 'Mathioya'] },
  { name: 'Kisii', code: 'KSI', constituencies: ['Kitutu Chache South', 'Nyaribari Chache', 'Bobasi', 'Bomachoge Borabu', 'South Mugirango'] },
  { name: 'Turkana', code: 'TRK', constituencies: ['Turkana Central', 'Turkana North', 'Turkana South', 'Turkana West', 'Loima'] },
  { name: 'Garissa', code: 'GRS', constituencies: ['Garissa Township', 'Balambala', 'Lagdera', 'Dadaab', 'Fafi', 'Ijara'] },
  { name: 'Kwale', code: 'KWL', constituencies: ['Msambweni', 'Matuga', 'Kinango', 'Lunga Lunga'] },
  { name: 'Embu', code: 'EMB', constituencies: ['Manyatta', 'Runyenjes', 'Mbeere North', 'Mbeere South'] },
  { name: 'Kirinyaga', code: 'KYG', constituencies: ['Kirinyaga Central', 'Mwea', 'Gichugu', 'Ndia'] },
  { name: 'Laikipia', code: 'LKP', constituencies: ['Laikipia East', 'Laikipia West', 'Laikipia North'] },
  { name: 'Migori', code: 'MGR', constituencies: ['Suna East', 'Suna West', 'Awendo', 'Rongo', 'Kuria West'] },
  { name: 'Homa Bay', code: 'HMB', constituencies: ['Homa Bay Town', 'Rangwe', 'Karachuonyo', 'Suba North', 'Ndhiwa'] },
  { name: 'Siaya', code: 'SYA', constituencies: ['Alego Usonga', 'Bondo', 'Gem', 'Rarieda', 'Ugenya'] },
  { name: 'Kericho', code: 'KRC', constituencies: ['Ainamoi', 'Belgut', 'Bureti', 'Kipkelion East', 'Soin Sigowet'] },
  { name: 'Bomet', code: 'BMT', constituencies: ['Bomet Central', 'Bomet East', 'Chepalungu', 'Sotik', 'Konoin'] },
  { name: 'Nandi', code: 'NND', constituencies: ['Emgwen', 'Chesumei', 'Aldai', 'Mosop', 'Tinderet'] },
  { name: 'Trans Nzoia', code: 'TNZ', constituencies: ['Saboti', 'Kiminini', 'Cherangany', 'Endebess', 'Kwanza'] },
  { name: 'Narok', code: 'NRK', constituencies: ['Narok North', 'Narok South', 'Narok East', 'Narok West', 'Emurua Dikirr'] },
  { name: 'Makueni', code: 'MKN', constituencies: ['Makueni', 'Kibwezi West', 'Kibwezi East', 'Kaiti', 'Kilome'] },
  { name: 'Kitui', code: 'KTU', constituencies: ['Kitui Central', 'Kitui West', 'Mwingi Central', 'Mwingi North', 'Kitui South'] },
  { name: 'Nyandarua', code: 'NYD', constituencies: ['Ol Kalou', 'Kinangop', 'Kipipiri', 'Ndaragwa', 'Ol Jorok'] },
  { name: 'Nyamira', code: 'NYM', constituencies: ['West Mugirango', 'North Mugirango', 'Kitutu Masaba', 'Borabu'] },
  { name: 'Busia', code: 'BSA', constituencies: ['Matayos', 'Nambale', 'Teso North', 'Teso South', 'Funyula'] },
  { name: 'Vihiga', code: 'VHG', constituencies: ['Vihiga', 'Sabatia', 'Hamisi', 'Emuhaya', 'Luanda'] },
  { name: 'Baringo', code: 'BRG', constituencies: ['Baringo Central', 'Baringo North', 'Baringo South', 'Eldama Ravine', 'Mogotio'] },
  { name: 'Elgeyo Marakwet', code: 'EMK', constituencies: ['Keiyo North', 'Keiyo South', 'Marakwet East', 'Marakwet West'] },
  { name: 'West Pokot', code: 'WPK', constituencies: ['Kapenguria', 'Sigor', 'Kacheliba', 'Pokot South'] },
  { name: 'Samburu', code: 'SBR', constituencies: ['Samburu West', 'Samburu North', 'Samburu East'] },
  { name: 'Isiolo', code: 'ISL', constituencies: ['Isiolo North', 'Isiolo South'] },
  { name: 'Marsabit', code: 'MBT', constituencies: ['Saku', 'Moyale', 'North Horr', 'Laisamis'] },
  { name: 'Wajir', code: 'WJR', constituencies: ['Wajir East', 'Wajir West', 'Wajir North', 'Wajir South'] },
  { name: 'Mandera', code: 'MDR', constituencies: ['Mandera East', 'Mandera North', 'Mandera South', 'Mandera West'] },
  { name: 'Tana River', code: 'TNR', constituencies: ['Galole', 'Garsen', 'Bura'] },
  { name: 'Lamu', code: 'LMU', constituencies: ['Lamu East', 'Lamu West'] },
  { name: 'Taita Taveta', code: 'TTV', constituencies: ['Voi', 'Wundanyi', 'Mwatate', 'Taveta'] },
  { name: 'Tharaka Nithi', code: 'TNT', constituencies: ['Chuka Igambangombe', 'Maara', 'Tharaka'] },
];

export const BOOTSTRAP_ADMIN_EMAIL = 'mutheeevan@gmail.com';

// Verbatim validation rules synchronized with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  idRegex: /^[a-zA-Z0-9_-]+$/,
  membershipNumberRegex: /^LMP-[A-Z0-9-]+$/,
  nationalIdRegex: /^[a-zA-Z0-9-]+$/,
  phoneRegex: /^[+0-9\-\s]+$/,
  fullNameMin: 2,
  fullNameMax: 120,
  nationalIdMin: 5,
  nationalIdMax: 20,
  phoneMin: 7,
  phoneMax: 20,
  emailMax: 160,
  countyMin: 2,
  countyMax: 64,
  constituencyMin: 2,
  constituencyMax: 64,
  wardMin: 2,
  wardMax: 64,
  notesMax: 500,
  displayNameMin: 2,
  displayNameMax: 100,
};

export function generateMemberId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 8);
  return `mem_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateLogId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 7);
  return `log_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateMembershipNumber(countyName: string): string {
  const found = KENYA_COUNTIES.find((c) => c.name.toLowerCase() === countyName.toLowerCase());
  const code = found ? found.code : countyName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X') || 'KEN';
  const suffix = Math.floor(100000 + Math.random() * 899999).toString();
  return `LMP-${code}-${suffix}`;
}

export interface MemberFormInput {
  fullName: string;
  nationalId: string;
  phone: string;
  email: string;
  county: string;
  constituency: string;
  ward: string;
  gender: Gender;
  ageGroup: AgeGroup;
  membershipTier: MembershipTier;
  notes: string;
}

export function validateMemberInput(input: MemberFormInput): string | null {
  const fullName = input.fullName.trim();
  const nationalId = input.nationalId.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();
  const county = input.county.trim();
  const constituency = input.constituency.trim();
  const ward = input.ward.trim();
  const notes = input.notes.trim();

  if (fullName.length < FIELD_LIMITS.fullNameMin || fullName.length > FIELD_LIMITS.fullNameMax) {
    return `Full name must be between ${FIELD_LIMITS.fullNameMin} and ${FIELD_LIMITS.fullNameMax} characters.`;
  }
  if (nationalId.length < FIELD_LIMITS.nationalIdMin || nationalId.length > FIELD_LIMITS.nationalIdMax || !FIELD_LIMITS.nationalIdRegex.test(nationalId)) {
    return 'National ID / Passport must be 5-20 alphanumeric characters (hyphens allowed).';
  }
  if (phone.length < FIELD_LIMITS.phoneMin || phone.length > FIELD_LIMITS.phoneMax || !FIELD_LIMITS.phoneRegex.test(phone)) {
    return 'Phone number must be 7-20 characters using digits, spaces, +, or hyphens.';
  }
  if (email.length > FIELD_LIMITS.emailMax) {
    return `Email cannot exceed ${FIELD_LIMITS.emailMax} characters.`;
  }
  if (email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a valid email address or leave it blank.';
  }
  if (county.length < FIELD_LIMITS.countyMin || county.length > FIELD_LIMITS.countyMax) {
    return 'Please select or enter a valid county.';
  }
  if (constituency.length < FIELD_LIMITS.constituencyMin || constituency.length > FIELD_LIMITS.constituencyMax) {
    return 'Constituency must be at least 2 characters.';
  }
  if (ward.length < FIELD_LIMITS.wardMin || ward.length > FIELD_LIMITS.wardMax) {
    return 'Ward must be at least 2 characters.';
  }
  if (notes.length > FIELD_LIMITS.notesMax) {
    return `Remarks cannot exceed ${FIELD_LIMITS.notesMax} characters.`;
  }
  return null;
}
