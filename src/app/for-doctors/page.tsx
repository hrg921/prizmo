import type { Metadata } from "next";
import Link from "next/link";
import { doctorBrief, findDoctorsByName } from "@/lib/queries";
import { AXES, REQUESTER_TYPES, REQUEST_KINDS } from "@/lib/constants";
import { requestCorrection } from "../actions";
import { Header, InfoNote } from "@/components/ui";

export const metadata: Metadata = {
  title: "의료진께 드리는 안내 | 프리즈모 PRIZMO",
  description:
    "프리즈모는 공개된 기록만 정리하고 의료진을 평가하거나 순위를 매기지 않습니다. 가입하지 않아도 내 기록을 확인하고 정정을 요청할 수 있습니다.",
};

const PROMISES = [
  ["공개된 기록만 씁니다", "학술 데이터베이스, 학회 명단, 임상시험 등록 정보, 심평원 평가, 병원 홈페이지처럼 누구나 볼 수 있는 자료만 정리합니다."],
  ["평가하지 않고 순위를 매기지 않습니다", "점수, 등수, 추천 표시가 없습니다. 정렬은 환자가 고른 기준의 순서만 따르고, 광고는 정렬에 반영하지 않습니다."],
  ["가입하지 않아도 고치거나 내릴 수 있습니다", "기록이 사실과 다르면 정정을, 기록이 실리는 것을 원하지 않으면 게재 중단을 이 화면에서 바로 요청하실 수 있습니다. 회원가입은 필요하지 않습니다."],
];

const ERRORS: Record<string, string> = {
  doctor: "의료진을 다시 선택해 주세요.",
  input: "요청 종류, 요청 내용(10자 이상), 이메일 주소를 확인해 주세요.",
};

type Search = { q?: string; doctor?: string; axis?: string; done?: string; error?: string };

/** 의료진용 안내 — 로그인 없이 열리는 공개 화면 */
export default async function ForDoctorsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 20);
  const found = q ? await findDoctorsByName(q) : [];
  const picked = sp.doctor ? await doctorBrief(Number(sp.doctor)) : null;
  const axis = AXES.some((a) => a.key === sp.axis) ? sp.axis : undefined;

  return (
    <>
      <Header back="/" title="의료진께 드리는 안내" />
      <main id="main" className="content">
        <p className="lead-text">
          프리즈모는 대장암 환자와 가족이 공개 기록을 보고 스스로 의료진을 고르도록 돕는 서비스입니다. 의료진께 세 가지를 약속드립니다.
        </p>

        <ol className="promises">
          {PROMISES.map(([title, body], i) => (
            <li key={title}>
              <span className="n" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h2>{title}</h2>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>

        {sp.done && (
          <div className="done-box" role="status">
            요청을 접수했어요. 접수 번호는 <b>C-{String(Number(sp.done) || 0).padStart(5, "0")}</b>이에요. 접수 확인은 1영업일 이내에, 검토 결과는
            2영업일 이내에 적어 주신 이메일로 알려 드릴게요.
          </div>
        )}

        <section className="find" aria-labelledby="find-title">
          <h2 id="find-title">내 기록 찾기</h2>
          <p className="hint">이름을 입력하면 프리즈모에 정리된 의료진 가운데 이름과 소속이 일치하는 분을 찾아 드려요.</p>
          <form action="/for-doctors" method="get" className="input-row">
            <input className="input" name="q" defaultValue={q} placeholder="이름 (예: 김)" aria-label="의료진 이름" maxLength={20} />
            <button className="btn-sm btn-navy" type="submit">
              찾기
            </button>
          </form>
          {q && found.length === 0 && <p className="hint">일치하는 의료진이 없어요. 아직 기록이 정리되지 않았을 수 있어요.</p>}
          {found.length > 0 && (
            <ul className="found">
              {found.map((d) => (
                <li key={d.id}>
                  <span>
                    <b>{d.name} 교수</b>
                    <small>
                      {d.hospital} · {d.department}
                    </small>
                  </span>
                  <Link href={`/for-doctors?q=${encodeURIComponent(q)}&doctor=${d.id}#request`} className="btn-sm btn-ghost">
                    선택
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {picked && (
          <section className="request" id="request" aria-labelledby="request-title">
            <h2 id="request-title">기록 정정 · 게재 중단 요청</h2>
            <p className="picked">
              <b>{picked.name} 교수</b> · {picked.hospital} {picked.department}
            </p>
            <form action={requestCorrection}>
              <input type="hidden" name="doctorId" value={picked.id} />

              <label className="form-label" htmlFor="req-kind">
                무엇을 요청하시나요
              </label>
              <select id="req-kind" name="kind" className="input select" defaultValue={REQUEST_KINDS[0]}>
                {REQUEST_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k === "게재 중단" ? "게재 중단 (내 기록을 내려 주세요)" : "기록 정정 (사실과 다른 내용을 고쳐 주세요)"}
                  </option>
                ))}
              </select>

              <label className="form-label" htmlFor="req-axis">
                어느 기록인가요
              </label>
              <select id="req-axis" name="axis" className="input select" defaultValue={axis ?? AXES[0].key}>
                {AXES.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label}
                  </option>
                ))}
              </select>

              <label className="form-label" htmlFor="req-who">
                요청하시는 분
              </label>
              <select id="req-who" name="requester" className="input select" defaultValue={REQUESTER_TYPES[0]}>
                {REQUESTER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <label className="form-label" htmlFor="req-body">
                요청 내용을 적어 주세요
              </label>
              <textarea
                id="req-body"
                name="body"
                className="input textarea"
                rows={4}
                minLength={10}
                maxLength={1000}
                required
                placeholder="예: 외래 진료 요일이 바뀌었습니다. 병원 홈페이지 안내 주소는 ..."
              />

              <label className="form-label" htmlFor="req-email">
                병원 공식 이메일
              </label>
              <input id="req-email" name="email" type="email" className="input" required maxLength={120} autoComplete="email" />

              {sp.error && <div className="error">{ERRORS[sp.error] ?? "입력 내용을 확인해 주세요."}</div>}

              <button className="btn" type="submit" style={{ marginTop: 16 }}>
                요청 보내기
              </button>
            </form>
            <div style={{ marginTop: 12 }}>
              <InfoNote>
                실제 서비스에서는 병원 공식 이메일로 본인 확인을 마친 뒤 요청을 처리합니다. 지금은 데모 환경이라 본인 확인 없이 접수만 됩니다.
              </InfoNote>
            </div>
          </section>
        )}

        <p className="fine">공개 기록을 정리한 결과이며, 추천이나 순위가 아닙니다.</p>
      </main>
    </>
  );
}
