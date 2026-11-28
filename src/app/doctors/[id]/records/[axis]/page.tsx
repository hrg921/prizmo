import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { AXES, axisSummary, records, requireProfile, requireViewed, trials } from "@/lib/queries";
import { Header, InfoNote } from "@/components/ui";
import { RECORDS_AS_OF } from "@/lib/constants";

const VALID = ["credential", "trials", "hospital", "condition"] as const;

export default async function AxisPage({ params }: { params: Promise<{ id: string; axis: string }> }) {
  const { id, axis } = await params;
  if (!(VALID as readonly string[]).includes(axis)) notFound();
  const user = await requireUser();
  const profile = await requireProfile(user);
  const d = await requireViewed(user, Number(id), profile);

  const label = AXES.find((a) => a.key === axis)!.label;
  const summary = axisSummary(d, profile.site)[axis as (typeof VALID)[number]];

  return (
    <>
      <Header back={`/doctors/${d.id}`} eyebrow={`${d.name} 교수 · ${label} 공개 기록`} title={summary.title} />
      <main id="main" className="content records-bg">
        {axis === "trials" ? (
          <TrialList doctorId={d.id} />
        ) : (
          (await records(d.id, axis)).map((r) => (
            <article className="record" key={r.id}>
              <div className="tags">
                <span className="tag gray">{r.source}</span>
              </div>
              <h3>{r.title}</h3>
              <p>{r.detail}</p>
            </article>
          ))
        )}
        {axis === "condition" && (
          <div style={{ marginTop: 16 }}>
            <InfoNote>
              기록 기준일 {RECORDS_AS_OF}. 진료 시간과 예약 접수 여부는 바뀔 수 있어요. 예약 전에 병원에 직접 확인하세요.
            </InfoNote>
          </div>
        )}
        <div style={{ marginTop: 16 }}>
          <InfoNote>공개 기록 기준이며 진료 능력을 평가하지 않습니다. 예시 데이터입니다.</InfoNote>
        </div>
        <p className="fine">
          기록이 사실과 다른가요?{" "}
          <Link href={`/for-doctors?doctor=${d.id}&axis=${axis}#request`} className="text-link">
            이 기록 수정 요청하기
          </Link>
        </p>
      </main>
    </>
  );
}

async function TrialList({ doctorId }: { doctorId: number }) {
  const items = await trials(doctorId);
  if (items.length === 0) return <p className="fine">공개된 임상시험 참여 기록이 없어요.</p>;
  return items.map((t) => (
    <article className="record" key={t.id}>
      <div className="tags">
        <span className="tag">{t.phase}</span>
        <span className="tag gray">{t.role}</span>
        <span className="tag gray">{t.status}</span>
      </div>
      <h3>{t.title_ko}</h3>
      <p>
        {t.source} · {t.year}년 등록
      </p>
    </article>
  ));
}
