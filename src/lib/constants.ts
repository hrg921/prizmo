// 클라이언트·서버 공용 상수

/** 암 부위를 모르는 사용자를 위한 선택지. 이 값이면 부위로 거르지 않고 대장암 전체 기준으로 집계합니다. */
export const SITE_UNKNOWN = "잘 모르겠어요";
export const SITES = ["결장", "직장", SITE_UNKNOWN] as const;
export const STAGES = ["1기", "2기", "3기", "모름"] as const;
export const CONCERNS = ["항문 보존", "로봇 수술", "항암 병행"] as const;
export const REGIONS = ["서울", "경기", "기타"] as const;
export const CRITERIA_KEYS = ["연구 경력", "자격·경력", "임상시험", "병원 평가", "거리"] as const;

/** 예전 기준 이름 → 지금 이름 (저장된 상황 정보 이전용) */
export const LEGACY_CRITERIA: Record<string, (typeof CRITERIA_KEYS)[number]> = { "최신 치료": "임상시험", 조건: "거리" };

/** 리포트·비교표에 표시하는 공개 기록 기준일 (예시 데이터 기준) */
export const RECORDS_AS_OF = "2026.10.30";

export type Axis = "research" | "credential" | "trials" | "hospital" | "condition";

export const AXES: { key: Axis; label: string }[] = [
  { key: "research", label: "연구" },
  { key: "credential", label: "자격" },
  { key: "trials", label: "임상시험" },
  { key: "hospital", label: "병원" },
  { key: "condition", label: "진료 조건" },
];

/** 축 이름 옆에 붙이는 쉬운 설명 (리포트의 "~란?" 버튼) */
export const AXIS_HELP: Record<Axis, { question: string; answer: string }> = {
  research: {
    question: "연구 기록이란?",
    answer: "의사가 최근 5년 동안 학술지나 학회에 발표한 논문 기록이에요. 건수는 연구 활동의 양을 보여 줄 뿐이고, 수술 실력을 뜻하지 않아요.",
  },
  credential: {
    question: "자격 기록이란?",
    answer: "학회가 공개한 전문의 명단과 병원이 공개한 진료 경력이에요. 세부전문의는 특정 분야의 수련을 마치고 학회 인증을 받은 전문의를 말해요.",
  },
  trials: {
    question: "임상시험이란?",
    answer: "새로운 치료법이 안전하고 효과가 있는지 사람을 대상으로 확인하는 연구예요. 책임연구자는 그 연구를 이끄는 의사를 말해요. 건수가 많다고 치료 결과가 더 좋다는 뜻은 아니고, 이 의료진에게 진료받는다고 임상시험에 참여하게 되는 것도 아니에요.",
  },
  hospital: {
    question: "병원 평가란?",
    answer: "건강보험심사평가원이 병원 단위로 공개하는 대장암 진료 평가 결과예요. 의사 개인에 대한 평가가 아니에요.",
  },
  condition: {
    question: "진료 조건이란?",
    answer: "외래 진료 요일, 새 환자의 예약 접수 여부, 병원까지의 거리처럼 실제로 진료를 받기 위한 조건이에요.",
  },
};

/** 기준을 고를 때 보여 주는 정렬 방식 설명. queries.ts의 CRITERIA.orderBy와 같은 내용이어야 합니다. */
export const CRITERIA_HELP: Record<(typeof CRITERIA_KEYS)[number], string> = {
  "연구 경력": "최근 5년 논문·발표 기록이 많은 순서",
  "자격·경력": "세부전문의 여부, 그다음 진료 경력이 긴 순서",
  임상시험: "책임연구자로 참여한 임상시험이 많은 순서",
  "병원 평가": "심평원 대장암 평가 등급이 높은 병원 순서",
  거리: "선택한 지역에서 병원이 가까운 순서",
};

/** 정정 요청을 보내는 사람의 유형 */
export const REQUESTER_TYPES = ["의료진 본인", "병원 담당자", "기타"] as const;

/** 의료진·병원이 보낼 수 있는 요청의 종류 */
export const REQUEST_KINDS = ["기록 정정", "게재 중단"] as const;

/** 열람권 상품 (가격은 프로토타입용 예시) */
export const PACKAGES = {
  pack5: { label: "5회 열람권", credits: 5, amount: 4900 },
  pack10: { label: "10회 열람권", credits: 10, amount: 8900 },
} as const;
