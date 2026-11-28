"use client";

import { useState } from "react";
import { saveSituation } from "../actions";
import { CONCERNS, CRITERIA_HELP, CRITERIA_KEYS, REGIONS, SITES, STAGES } from "@/lib/constants";
import { Chevron } from "@/components/ui";

type Initial = { site: string; stage: string; concerns: string[]; region: string; criteria: string[] } | null;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" className="chip chip-lg" aria-pressed={on} onClick={onClick}>
      {on && "✓ "}
      {children}
    </button>
  );
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** 한 화면에 질문 하나씩 묻는 단계 목록 */
const STEPS = [
  { key: "site", title: "암이 생긴 부위는 어디인가요?", hint: "진단서나 검사 결과지에 적혀 있어요." },
  { key: "stage", title: "병기는 어떻게 되나요?", hint: "아직 모르면 ‘모름’을 골라 주세요." },
  { key: "concerns", title: "가장 큰 고민은 무엇인가요?", hint: "여러 개를 골라도 돼요." },
  { key: "region", title: "어느 지역의 병원을 찾으시나요?", hint: "지금은 서울·경기의 병원을 중심으로 정리되어 있어요." },
  { key: "first", title: "첫 번째로 볼 기준을 골라 주세요", hint: "이 기준의 순서대로 가장 먼저 정리해요." },
  { key: "second", title: "두 번째로 볼 기준을 골라 주세요", hint: "첫 번째 기준이 같을 때 이 기준의 순서를 따라요." },
] as const;

export default function SituationForm({ initial, error }: { initial: Initial; error: boolean }) {
  const [site, setSite] = useState(initial?.site ?? "");
  const [stage, setStage] = useState(initial?.stage ?? "");
  const [concerns, setConcerns] = useState<string[]>(initial?.concerns ?? []);
  const [region, setRegion] = useState(initial?.region ?? "");
  const [first, setFirst] = useState(initial?.criteria[0] ?? "");
  const [second, setSecond] = useState(initial?.criteria[1] ?? "");
  const [step, setStep] = useState(0);

  const cur = STEPS[step];
  const last = step === STEPS.length - 1;
  const answered = {
    site: !!site,
    stage: !!stage,
    concerns: concerns.length > 0,
    region: !!region,
    first: !!first,
    second: !!second && second !== first,
  }[cur.key];
  const ready = site && stage && region && concerns.length > 0 && first && second && first !== second;

  // 첫 번째 기준을 바꿨는데 두 번째와 같아지면 두 번째를 비웁니다.
  const pickFirst = (c: string) => {
    setFirst(c);
    if (c === second) setSecond("");
  };

  const single = (options: readonly string[], value: string, onChange: (v: string) => void) => (
    <div className="chips" role="group" aria-labelledby="step-title">
      {options.map((o) => (
        <Chip key={o} on={value === o} onClick={() => onChange(o)}>
          {o}
        </Chip>
      ))}
    </div>
  );

  const criteria = (value: string, onChange: (v: string) => void, exclude?: string) => (
    <div className="options" role="group" aria-labelledby="step-title">
      {CRITERIA_KEYS.filter((c) => c !== exclude).map((c) => (
        <button key={c} type="button" className="option" aria-pressed={value === c} onClick={() => onChange(c)}>
          <span className="t">
            {value === c && "✓ "}
            {c}
          </span>
          <span className="d">{CRITERIA_HELP[c]}</span>
        </button>
      ))}
    </div>
  );

  return (
    <form action={saveSituation} style={{ display: "contents" }}>
      <main id="main" className="content">
        <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label="질문 진행 상황">
          <span className="count">
            {step + 1} / {STEPS.length}
          </span>
          <span className="track">
            <span className="fill" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </span>
        </div>

        <h2 id="step-title" className="step-title">
          {cur.title}
        </h2>
        <p className="step-hint">{cur.hint}</p>

        {cur.key === "site" && single(SITES, site, setSite)}
        {cur.key === "stage" && single(STAGES, stage, setStage)}
        {cur.key === "concerns" && (
          <div className="chips" role="group" aria-labelledby="step-title">
            {CONCERNS.map((c) => (
              <Chip key={c} on={concerns.includes(c)} onClick={() => setConcerns(toggle(concerns, c))}>
                {c}
              </Chip>
            ))}
          </div>
        )}
        {cur.key === "region" && single(REGIONS, region, setRegion)}
        {cur.key === "first" && criteria(first, pickFirst)}
        {cur.key === "second" && (
          <>
            <p className="picked-first">
              첫 번째 기준 <b>{first}</b>
            </p>
            {criteria(second, setSecond, first)}
          </>
        )}

        {(cur.key === "first" || cur.key === "second") && (
          <p className="step-note">점수를 매기지 않고, 고르신 기준의 순서대로만 정리해요.</p>
        )}

        {error && last && <div className="error">항목을 모두 골라 주세요.</div>}

        <input type="hidden" name="site" value={site} />
        <input type="hidden" name="stage" value={stage} />
        <input type="hidden" name="region" value={region} />
        {concerns.map((c) => (
          <input key={c} type="hidden" name="concerns" value={c} />
        ))}
        {/* 서버는 받은 순서를 정렬 우선순위로 씁니다: 첫 번째 기준, 두 번째 기준 */}
        {first && <input type="hidden" name="criteria" value={first} />}
        {second && <input type="hidden" name="criteria" value={second} />}
      </main>

      <div className="cta-bar">
        <div className="cta-row">
          {step > 0 && (
            <button type="button" className="btn-outline prev" onClick={() => setStep(step - 1)}>
              이전
            </button>
          )}
          {last ? (
            <button className="btn" type="submit" disabled={!ready}>
              내 기준으로 정리하기 <Chevron />
            </button>
          ) : (
            <button
              key={`next-${step}`}
              className="btn"
              type="button"
              disabled={!answered}
              onClick={() => setStep(step + 1)}
            >
              다음 <Chevron />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
