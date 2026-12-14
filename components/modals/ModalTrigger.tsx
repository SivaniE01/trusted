"use client";

import type { ComponentPropsWithoutRef } from "react";
import { useModals } from "@/components/modals/ModalProvider";

type Props = Omit<ComponentPropsWithoutRef<"button">, "onClick" | "type"> & { action: "assessment" | "portal" };

/** A real <button> that opens one of the site modals, so server components can place modal CTAs. */
export function ModalTrigger({ action, ...buttonProps }: Props) {
  const { openAssessment, openPortal } = useModals();
  return <button type="button" {...buttonProps} onClick={action === "assessment" ? openAssessment : openPortal} />;
}
