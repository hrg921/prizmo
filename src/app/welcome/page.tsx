import Link from "next/link";
import { requireUser } from "@/lib/session";
import { Chevron } from "@/components/ui";
import { PACKAGES } from "@/lib/constants";

export default async function WelcomePage() {
  const user = await requireUser();
  return (
    <>
      <main id="main" className="center-stack">
        <div className="check-badge">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1>가입이 끝났어요</h1>
        <p>
          무료 열람권 <span className="accent">{user.view_credits}회</span>를 드렸어요.
          <br />내 상황을 알려 주시면 기준에 맞춰 정리해 드릴게요.
        </p>
        <p className="credit-guide">
          열람권 1회로 의료진 1명의 리포트를 열 수 있어요. 한 번 연 리포트는 다시 볼 때 차감되지 않아요. 무료 열람권을 다 쓴 뒤에는{" "}
          {PACKAGES.pack5.credits}회 {PACKAGES.pack5.amount.toLocaleString()}원, {PACKAGES.pack10.credits}회{" "}
          {PACKAGES.pack10.amount.toLocaleString()}원으로 살 수 있어요.
        </p>
      </main>
      <div className="cta-bar">
        <Link href="/situation" className="btn">
          내 상황 알려주기 <Chevron />
        </Link>
      </div>
    </>
  );
}
