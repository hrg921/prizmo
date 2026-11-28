import Link from "next/link";
import { requireUser } from "@/lib/session";
import { AXES, CRITERIA, axisSummary, logEvent, requireProfile, requireViewed } from "@/lib/queries";
import { Chevron, Header, InfoNote, RecordsAsOf } from "@/components/ui";
import { AXIS_HELP, RECORDS_AS_OF } from "@/lib/constants";
import { CallButton, ReservePageButton } from "./NextSteps";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const profile = await requireProfile(user);
  const d = await requireViewed(user, Number(id), profile);
  await logEvent(user.id, "report", d.id);

  const summary = axisSummary(d, profile.site);
  const focus = CRITERIA[profile.criteria[0] as keyof typeof CRITERIA]?.axis;

  return (
    <>
      <Header back="/results" title="의료진 리포트" />
      <main id="main" className="content">
        <RecordsAsOf date={RECORDS_AS_OF} />
        <div className="report-head">
          <div>
            <div className="org">
              {d.hospital} · {d.department}
            </div>
            <div className="doc-name">{d.name} 교수</div>
          </div>
          <span className="pill">공개 기록</span>
        </div>

        {AXES.map(({ key, label }) => (
          <div key={key} className="axis-block">
            <Link
              href={key === "research" ? `/doctors/${d.id}/research` : `/doctors/${d.id}/records/${key}`}
              className={`axis-card${key === focus ? " focus" : ""}`}
            >
              <span className="axis">{label}</span>
              <span className="body">
                <div className="t">{summary[key].title}</div>
                <div className="s">{summary[key].sub}</div>
              </span>
              <span className="chev">
                <Chevron />
              </span>
            </Link>
            <details className="axis-help">
              <summary>{AXIS_HELP[key].question}</summary>
              <p>{AXIS_HELP[key].answer}</p>
            </details>
          </div>
        ))}

        <InfoNote>공개 기록 기준이며 진료 능력을 평가하지 않습니다.</InfoNote>

        <section className="next-steps" aria-labelledby="next-steps-title">
          <h2 id="next-steps-title">진료 예약으로 이어가기</h2>
          <p className="lead">
            {d.accepts_new
              ? "이 의료진은 새 환자의 외래 예약을 받고 있다고 안내되어 있어요."
              : "병원 안내 기준으로 지금은 새 환자의 외래 예약이 접수되지 않고 있어요."}{" "}
            접수 여부와 대기 기간은 바뀔 수 있으니 병원에 직접 확인하세요.
          </p>
          <details className="prep">
            <summary>첫 진료 준비물 보기</summary>
            <ul>
              <li>진료의뢰서 (처음 진단받은 병원에서 발급)</li>
              <li>조직검사 결과지와 검사 슬라이드</li>
              <li>CT·MRI 등 영상 검사 자료 (CD 또는 영상 전송)</li>
              <li>신분증, 복용 중인 약 목록</li>
            </ul>
            <p>병원마다 준비물이 다를 수 있어요. 예약할 때 한 번 더 확인하세요.</p>
          </details>
          <ReservePageButton />
        </section>

        <p className="fine">
          의료진이신가요?{" "}
          <Link href={`/for-doctors?doctor=${d.id}#request`} className="text-link">
            내 기록 확인하고 수정 요청하기
          </Link>
        </p>
      </main>
      <div className="cta-bar">
        <div className="cta-row">
          <CallButton />
          <Link href="/compare" className="btn">
            비교하기 <Chevron />
          </Link>
        </div>
      </div>
    </>
  );
}
