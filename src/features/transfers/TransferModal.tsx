"use client";

import { useUI } from "@/store/ui";
import { useI18n } from "@/store/prefs";
import { Overlay } from "@/components/ui/Overlay";
import { TransferWizard } from "./TransferWizard";

export function TransferModal() {
  const ui = useUI();
  const { t } = useI18n();
  return (
    <Overlay open={ui.transfer.open} onClose={ui.closeTransfer} variant="drawer" size="lg" title={t("transfer.title")} eyebrow={t("demo.simulated")}>
      {ui.transfer.open && <TransferWizard initialFrom={ui.transfer.fromId} initialTo={ui.transfer.toId} onClose={ui.closeTransfer} />}
    </Overlay>
  );
}
