"use client";

import { useState } from "react";

/**
 * 리포트를 본 뒤 예약으로 이어지는 버튼 (모의 구현).
 * 예시 의료진은 가명이라 실제 전화번호·예약 페이지가 없어서, 누르면 준비 중이라는 안내만 보여 줍니다.
 * 실제 서비스에서는 병원 대표번호(tel:)와 병원 공식 예약 페이지로 연결합니다.
 */

export function CallButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-outline" onClick={() => setOpen(true)} aria-describedby={open ? "call-soon" : undefined}>
        병원에 전화하기 <span className="soon-badge">준비 중</span>
      </button>
      {open && (
        <p id="call-soon" className="soon" role="status">
          전화 연결은 아직 열리지 않았어요. 지금은 병원 홈페이지에서 대표번호를 확인해 주세요.
        </p>
      )}
    </>
  );
}

export function ReservePageButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-outline" onClick={() => setOpen(true)} aria-describedby={open ? "reserve-soon" : undefined}>
        병원 예약 페이지 열기 <span className="soon-badge">준비 중</span>
      </button>
      {open && (
        <p id="reserve-soon" className="soon" role="status">
          병원 예약 페이지 연결은 아직 열리지 않았어요. 곧 병원 공식 예약 페이지로 바로 이어 드릴게요.
        </p>
      )}
    </>
  );
}
