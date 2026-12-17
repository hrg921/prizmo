"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export default function PurchaseButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn" type="submit" disabled={pending}>
      {pending ? "처리 중이에요" : children}
    </button>
  );
}
