export interface TeamMember {
  id: string;
  full_name_en: string;
  full_name_ar: string;
  role_title_en: string;
  role_title_ar: string;
  is_global: boolean;
  location_slugs: string[];
  category_slugs: string[];
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "abdullah",
    full_name_en: "Abdullah Fatani",
    full_name_ar: "عبدالله فطاني",
    role_title_en: "Head of Office",
    role_title_ar: "رئيس المكتب",
    is_global: true,
    location_slugs: [],
    category_slugs: [],
  },
  {
    id: "basim",
    full_name_en: "Basim Salamah",
    full_name_ar: "باسم سلامةالله",
    role_title_en: "VP of Holy Sites Services",
    role_title_ar: "نائب الرئيس لخدمات المشاعر المقدسة",
    is_global: false,
    location_slugs: ["arafat", "mina"],
    category_slugs: [],
  },
  {
    id: "abdulaziz",
    full_name_en: "Abdulaziz Alzahrani",
    full_name_ar: "عبدالعزيز الزهراني",
    role_title_en: "Arafat Housing Specialist",
    role_title_ar: "أخصائي تسكين مشعر عرفات",
    is_global: false,
    location_slugs: ["arafat"],
    category_slugs: [],
  },
  {
    id: "hassan",
    full_name_en: "Hassan Fatani",
    full_name_ar: "حسن فطاني",
    role_title_en: "Mina Housing Specialist",
    role_title_ar: "أخصائي تسكين مشعر منى",
    is_global: false,
    location_slugs: ["mina"],
    category_slugs: [],
  },
  {
    id: "khaled",
    full_name_en: "Khaled Sulaimani",
    full_name_ar: "خالد سليماني",
    role_title_en: "Tech Engineer & Super Admin",
    role_title_ar: "مهندس تقني - مشرف عام",
    is_global: true,
    location_slugs: [],
    category_slugs: [],
  },
  {
    id: "faiq",
    full_name_en: "Faiq Fatani",
    full_name_ar: "فائق فطاني",
    role_title_en: "VP of Makkah Services",
    role_title_ar: "نائب الرئيس لخدمات مكة المكرمة",
    is_global: false,
    location_slugs: ["makkah"],
    category_slugs: [],
  },
  {
    id: "wissal",
    full_name_en: "Wissal Fatani",
    full_name_ar: "وصال فطاني",
    role_title_en: "Reception & Makkah Housing Specialist",
    role_title_ar: "أخصائية الاستقبال وإسكان مكة المكرمة",
    is_global: false,
    location_slugs: ["makkah"],
    category_slugs: [],
  },
  {
    id: "amani",
    full_name_en: "Amani Felfelan",
    full_name_ar: "اماني فلفلان",
    role_title_en: "Passports & Nusuk Cards Specialist",
    role_title_ar: "أخصائية جوازات وبطاقات نسك",
    is_global: false,
    location_slugs: [],
    category_slugs: ["passports", "lost_nusuk_card", "missing_nusuk_card"],
  },
  {
    id: "azza",
    full_name_en: "Azza Mumena",
    full_name_ar: "عزه مؤمنه",
    role_title_en: "Central Support and Tawaf Specialist",
    role_title_ar: "اخصائي المساندة والتطويف المركزي",
    is_global: false,
    location_slugs: [],
    category_slugs: ["deaths", "patients"],
  },
  {
    id: "rawad",
    full_name_en: "Rawad Khayyat",
    full_name_ar: "رواد خياط",
    role_title_en: "Customer Service Agent",
    role_title_ar: "موظف خدمة عملاء",
    is_global: true,
    location_slugs: [],
    category_slugs: [],
  },
  {
    id: "alaa",
    full_name_en: "Alaa Nakhal",
    full_name_ar: "علاء نخال",
    role_title_en: "Transport & Escalation Specialist",
    role_title_ar: "أخصائي النقل والتصعيد",
    is_global: false,
    location_slugs: [],
    category_slugs: ["transport"],
  },
];

/** IDs of the female managers who share a joint queue */
const FEMALE_TEAM_IDS = new Set(["wissal", "amani", "azza"]);

/**
 * Computes the Action Team for a given ticket.
 * Rules:
 *  1. All is_global members are always included.
 *  2. Members whose location_slugs include the ticket's location are included.
 *  3. Members whose category_slugs include the ticket's category are included.
 *  4. If ANY of the female team (Wissal, Amani, Azza) would be assigned,
 *     ALL THREE are assigned (shared visibility queue).
 */
export function getActionTeam(
  locationSlug: string,
  categorySlug: string
): TeamMember[] {
  const direct = TEAM_MEMBERS.filter((member) => {
    if (member.is_global) return true;
    if (member.location_slugs.includes(locationSlug)) return true;
    if (member.category_slugs.includes(categorySlug)) return true;
    return false;
  });

  // If at least one female team member is in the direct set, add all three
  const hasFemale = direct.some((m) => FEMALE_TEAM_IDS.has(m.id));
  if (hasFemale) {
    const existing = new Set(direct.map((m) => m.id));
    const extras = TEAM_MEMBERS.filter(
      (m) => FEMALE_TEAM_IDS.has(m.id) && !existing.has(m.id)
    );
    return [...direct, ...extras];
  }

  return direct;
}
