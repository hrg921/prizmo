import Link from "next/link";
import { requireUser } from "@/lib/session";
import { criterionValue, listDoctors, logEvent, newPatientLabel, requireProfile } from "@/lib/queries";
import { PACKAGES, SITE_UNKNOWN } from "@/lib/constants";
import { unlockDoctor } from "../actions";
import { Header, TicketIcon } from "@/components/ui";

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const user = await requireUser();
  const profile = await requireProfile(user);
  const newOnly = (await searchParams).new === "1";
  const doctors = await listDoctors(user.id, profile, { newOnly });
  await logEvent(user.id, "results");

  return (
    <>
      <Header
        back="/situation"
        title="내 기준 정렬 결과"
        right={
          <Link href="/settings" aria-label="설정">
            설정
          </Link>
        }
      />
      <main id="main" className="content">
        <div className="criteria-line">
          <span>내가 고른 기준</span>
          <b>{profile.criteria.join(" · ")}</b>
        </div>

        <div className={`ticket${user.view_credits === 0 ? " empty" : ""}`}>
          <TicketIcon />
          <div>
            <div className="k">{user.purchased ? "열람권" : "무료 열람권"}</div>
            <div className="v">{user.view_credits}회 남았어요</div>
            <div className="h">
              열람권 1회로 의료진 1명의 리포트를 열어요. 이미 연 리포트는 다시 차감하지 않아요.
              {!user.purchased && ` 무료 열람권을 다 쓰면 ${PACKAGES.pack5.credits}회 ${PACKAGES.pack5.amount.toLocaleString()}원이에요.`}
            </div>
          </div>
        </div>

        {profile.site === SITE_UNKNOWN && (
          <p className="site-hint">
            암 부위를 고르지 않아서 대장암 전체 기준으로 정리했어요.{" "}
            <Link href="/situation" className="text-link">
              부위를 알면 더 맞춘 결과를 볼 수 있어요
            </Link>
          </p>
        )}

        <div className="list-head">
          <h2>의료진 {doctors.length}명</h2>
        </div>
        <p className="sort-rule">
          고르신 <b>{profile.criteria[0]}</b>, <b>{profile.criteria[1]}</b> 순서대로만 정렬했어요. 점수나 순위는 매기지 않아요.
        </p>

        <Link
          href={newOnly ? "/results" : "/results?new=1"}
          className="filter-toggle"
          role="switch"
          aria-checked={newOnly}
          scroll={false}
        >
          <span className="box" aria-hidden="true">
            {newOnly && "✓"}
          </span>
          새 환자 예약을 받는 의료진만 보기
        </Link>
        {newOnly && <p className="filter-rule">목록에서 빼기만 하고, 남은 의료진의 순서는 바꾸지 않아요.</p>}

        {doctors.length === 0 && (
          <p className="fine" style={{ textAlign: "left" }}>
            {newOnly
              ? "선택한 지역에는 새 환자 예약을 받는다고 안내된 의료진이 아직 없어요. 위의 선택을 꺼 보세요."
              : "선택한 지역에 공개 기록이 정리된 의료진이 아직 없어요. 지역을 바꿔 보세요."}
          </p>
        )}

        {doctors.map((d) => (
          <div className="doc-row" key={d.id}>
            <div className="avatar">{d.initial}</div>
            <div className="who">
              <div className="name">{d.name} 교수</div>
              <div className="meta">
                {d.hospital}
                <br />
                {d.department}
              </div>
              <div className="sort-values">
                {profile.criteria.map((c) => criterionValue(d, c)).filter(Boolean).join(" · ")}
              </div>
              <div className={`new-patient${d.accepts_new ? "" : " off"}`}>{newPatientLabel(d)}</div>
            </div>
            {d.viewed ? (
              <Link href={`/doctors/${d.id}`} className="btn-sm btn-ghost">
                열람함
              </Link>
            ) : user.view_credits > 0 ? (
              <form action={unlockDoctor}>
                <input type="hidden" name="doctorId" value={d.id} />
                <button className="btn-sm btn-navy" type="submit">
                  열람
                </button>
              </form>
            ) : (
              <Link href={`/purchase?doctor=${d.id}`} className="btn-sm btn-blue">
                열람권 구매
              </Link>
            )}
          </div>
        ))}

        <div className="sponsor" role="complementary" aria-label="광고">
          <b>[스폰서]</b> 광고 영역 · 정렬과 무관
        </div>
        <p className="fine">의료진의 공개 기록을 정리한 결과이며, 추천이나 순위가 아닙니다.</p>
      </main>
    </>
  );
}
