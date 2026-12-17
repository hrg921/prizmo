import "server-only";
import { redirect } from "next/navigation";
import { all, one, run } from "./db";
import type { User } from "./session";

/* ---------------- 도메인 상수 ---------------- */

import { AXES, CONCERNS, CRITERIA_KEYS, PACKAGES, REGIONS, SITES, SITE_UNKNOWN, STAGES, type Axis } from "./constants";
export { AXES, CONCERNS, CRITERIA_KEYS, PACKAGES, REGIONS, SITES, STAGES, type Axis };

/**
 * 환자가 고른 기준 → 정렬 키. 점수를 합산하지 않고,
 * 고른 순서대로 ORDER BY 키를 이어 붙여 정렬만 합니다(가중치/순위 없음).
 */
export const CRITERIA: Record<(typeof CRITERIA_KEYS)[number], { axis: Axis; orderBy: string }> = {
  "연구 경력": { axis: "research", orderBy: "research_n DESC" },
  "자격·경력": { axis: "credential", orderBy: "(cert_short = '세부전문의') DESC, career_years DESC" },
  임상시험: { axis: "trials", orderBy: "trials_n DESC" },
  "병원 평가": { axis: "hospital", orderBy: "hospital_grade ASC, multidisciplinary DESC" },
  거리: { axis: "condition", orderBy: "distance_km ASC" }, // 진료 조건 — 가까운 병원부터
};

/* ---------------- 타입 ---------------- */

export type Profile = {
  user_id: number;
  site: string;
  stage: string;
  concerns: string[];
  region: string;
  criteria: string[];
};

export type DoctorRow = {
  id: number;
  name: string;
  initial: string;
  hospital: string;
  department: string;
  region: string;
  certification: string;
  cert_short: string;
  career_years: number;
  hospital_grade: number;
  multidisciplinary: boolean;
  clinic_days: string;
  distance_km: number;
  accepts_new: boolean;
  research_n: number;
  trials_n: number;
  viewed: boolean;
};

/* ---------------- 프로필 ---------------- */

export async function getProfile(userId: number) {
  return one<Profile>(
    "SELECT user_id, site, stage, concerns, region, criteria FROM profiles WHERE user_id = $1",
    [userId],
  );
}

export async function requireProfile(user: User): Promise<Profile> {
  const p = await getProfile(user.id);
  if (!p) redirect("/situation");
  return p;
}

/* ---------------- 의료진 ---------------- */

/** '최근 5년' = 올해를 뺀 직전 5개 연도 (2026년이면 2021~2025) */
const RECENT_5Y = "BETWEEN extract(year FROM current_date)::int - 5 AND extract(year FROM current_date)::int - 1";

/** 주소에서 온 값이 숫자가 아니거나 INTEGER 범위를 넘으면 쿼리가 오류를 내므로 먼저 거릅니다. */
const isDoctorId = (id: number) => Number.isInteger(id) && id > 0 && id <= 2_147_483_647;

/** $1 = 사용자 id, $2 = 부위. where/orderBy 에서는 $3부터 씁니다. */
function doctorSql(where: string, orderBy = "d.id") {
  return `
    SELECT d.id, d.name, d.initial, d.hospital, d.department, d.region,
           d.certification, d.cert_short, d.career_years, d.hospital_grade,
           d.multidisciplinary, d.clinic_days, d.distance_km, d.accepts_new,
           (SELECT count(*) FROM publications p
             WHERE p.doctor_id = d.id AND ($2 = '잘 모르겠어요' OR p.cancer_site = $2)
               AND p.year ${RECENT_5Y})::int AS research_n,
           (SELECT count(*) FROM trials t
             WHERE t.doctor_id = d.id AND t.role = '책임연구자')::int AS trials_n,
           EXISTS (SELECT 1 FROM views v WHERE v.user_id = $1 AND v.doctor_id = d.id) AS viewed
      FROM doctors d
     WHERE ${where}
     ORDER BY ${orderBy}`;
}

/**
 * 내 기준 정렬 목록: 지역·부위로 거른 뒤, 고른 기준 순서대로 정렬.
 * newOnly(초진 예약을 받는 의료진만 보기)는 WHERE에만 들어가고 ORDER BY에는 들어가지 않습니다.
 * 필터를 켜도 남은 의료진끼리의 순서는 그대로입니다.
 */
export async function listDoctors(userId: number, p: Profile, { newOnly = false }: { newOnly?: boolean } = {}) {
  const keys = p.criteria
    .filter((c): c is keyof typeof CRITERIA => c in CRITERIA)
    .map((c) => CRITERIA[c].orderBy);
  const orderBy = [...keys, "d.id"].join(", ");
  // 부위를 모르는 경우($2 = '잘 모르겠어요')에는 부위로 거르지 않습니다.
  const where = `d.region = $3 AND ($2 = '잘 모르겠어요' OR $2 = ANY(d.sites))${newOnly ? " AND d.accepts_new" : ""}`;
  return all<DoctorRow>(doctorSql(where, orderBy), [userId, p.site, p.region]);
}

/** 초진 접수 여부를 한 줄로 적은 문장 (목록·리포트 공용) */
export const newPatientLabel = (d: Pick<DoctorRow, "accepts_new">) =>
  d.accepts_new ? "새 환자 예약 접수 · 병원 안내 기준" : "신규 예약 미접수 · 병원 안내 기준";

/** 목록에 함께 보여 주는, 정렬에 쓰인 값. CRITERIA.orderBy와 같은 값을 보여 줍니다. */
export function criterionValue(d: DoctorRow, criterion: string): string | null {
  switch (criterion) {
    case "연구 경력": return `논문·발표 ${d.research_n}건`;
    case "자격·경력": return `${d.cert_short} · 경력 ${d.career_years}년`;
    case "임상시험": return `책임연구자 ${d.trials_n}건`;
    case "병원 평가": return `병원 평가 ${d.hospital_grade}등급`;
    case "거리": return `약 ${d.distance_km}km`;
    default: return null;
  }
}

/* ---------------- 의료진용 안내 · 정정 요청 (로그인 없이 사용) ---------------- */

export type DoctorBrief = { id: number; name: string; hospital: string; department: string };

/** 이름으로 의료진 찾기. 공개 기록 내용은 돌려주지 않고 이름·소속만 돌려줍니다. */
export async function findDoctorsByName(name: string) {
  // LIKE 와일드카드를 걷어낸 뒤 남는 글자가 없으면 전체 목록이 나오지 않도록 빈 결과를 돌려줍니다.
  const prefix = name.replace(/[%_\\]/g, "").trim();
  if (!prefix) return [];
  return all<DoctorBrief>(
    `SELECT id, name, hospital, department FROM doctors
      WHERE name LIKE $1 || '%' ORDER BY name, id LIMIT 20`,
    [prefix],
  );
}

export async function doctorBrief(id: number) {
  if (!isDoctorId(id)) return null;
  return one<DoctorBrief>("SELECT id, name, hospital, department FROM doctors WHERE id = $1", [id]);
}

export async function getDoctor(userId: number, doctorId: number, p: Profile) {
  if (!isDoctorId(doctorId)) return null;
  return one<DoctorRow>(doctorSql("d.id = $3"), [userId, p.site, doctorId]);
}

/** 열람한 의료진만 (열람 순서대로) */
export async function viewedDoctors(userId: number, p: Profile) {
  return all<DoctorRow>(
    doctorSql(
      "d.id IN (SELECT doctor_id FROM views WHERE user_id = $1)",
      "(SELECT viewed_at FROM views v2 WHERE v2.user_id = $1 AND v2.doctor_id = d.id)",
    ),
    [userId, p.site],
  );
}

export async function requireViewed(user: User, doctorId: number, p: Profile) {
  const d = await getDoctor(user.id, doctorId, p);
  if (!d || !d.viewed) redirect("/results");
  return d;
}

/* ---------------- 공개 기록 ---------------- */

export type Publication = {
  id: number;
  year: number;
  venue: string;
  title_ko: string;
  summary_ko: string;
  title_en: string;
  tags: string[];
  url: string;
};

export async function publications(doctorId: number, site: string, tag: string | null) {
  return all<Publication>(
    `SELECT id, year, venue, title_ko, summary_ko, title_en, tags, url
       FROM publications
      WHERE doctor_id = $1 AND ($2 = '잘 모르겠어요' OR cancer_site = $2)
        AND year ${RECENT_5Y}
        AND ($3::text = '' OR $3::text = ANY(tags))
      ORDER BY year DESC, id`,
    [doctorId, site, tag ?? ""],
  );
}

export type Trial = { id: number; phase: string; title_ko: string; role: string; source: string; status: string; year: number };

export async function trials(doctorId: number) {
  return all<Trial>(
    `SELECT id, phase, title_ko, role, source, status, year FROM trials
      WHERE doctor_id = $1 ORDER BY role = '책임연구자' DESC, year DESC`,
    [doctorId],
  );
}

export type RecordRow = { id: number; source: string; title: string; detail: string };

export async function records(doctorId: number, axis: string) {
  return all<RecordRow>(
    "SELECT id, source, title, detail FROM records WHERE doctor_id = $1 AND axis = $2 ORDER BY id",
    [doctorId, axis],
  );
}

/* ---------------- 진료 준비 질문 ---------------- */

export async function questionsFor(p: Profile) {
  // 고민(선택 순서) → 병기 → 부위 → 공통 순서
  const rows = await all<{ question: string }>(
    `SELECT question
       FROM question_templates
      WHERE (trigger_kind = 'concern' AND trigger_value = ANY($1::text[]))
         OR (trigger_kind = 'stage'   AND trigger_value = $2)
         OR (trigger_kind = 'site'    AND trigger_value = $3)
         OR  trigger_kind = 'always'
      ORDER BY sort / 10, coalesce(array_position($1::text[], trigger_value), 0), sort, id`,
    [p.concerns, p.stage, p.site],
  );
  return rows.map((x) => x.question);
}

/* ---------------- 이벤트 ---------------- */

export async function logEvent(userId: number | null, name: string, doctorId: number | null = null) {
  try {
    await run("INSERT INTO events (user_id, name, doctor_id) VALUES ($1, $2, $3)", [userId, name, doctorId]);
  } catch {
    // 분석 로그 실패는 사용자 흐름을 막지 않습니다.
  }
}

/* ---------------- 표시용 헬퍼 ---------------- */

export const siteLabel = (site: string) => (site === SITE_UNKNOWN ? "대장암" : `${site}암`);

export function axisSummary(d: DoctorRow, site: string) {
  return {
    research: { title: `${siteLabel(site)} 관련 논문·발표 ${d.research_n}건`, sub: "최근 5년 공개 기록" },
    credential: { title: `${d.certification} · 경력 ${d.career_years}년`, sub: "학회·병원 공개 기록" },
    trials: { title: `대장암 임상시험 책임연구자 ${d.trials_n}건`, sub: "국가 임상시험 공개 기록" },
    hospital: {
      title: `심평원 대장암 평가 ${d.hospital_grade}등급${d.multidisciplinary ? " · 다학제" : ""}`,
      sub: "병원 단위 공개 정보",
    },
    condition: {
      title: `${d.clinic_days} 진료 · ${d.distance_km}km`,
      sub: `${newPatientLabel(d)} · 병원 안내·선택 지역 기준`,
    },
  } satisfies Record<Axis, { title: string; sub: string }>;
}

export const maskName = (name: string) => (name.length <= 1 ? name : name[0] + "○".repeat(Math.max(2, name.length - 1)));
export const formatPhone = (p: string) =>
  p.length === 11 ? `${p.slice(0, 3)}-${p.slice(3, 7)}-${p.slice(7)}` : `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;
