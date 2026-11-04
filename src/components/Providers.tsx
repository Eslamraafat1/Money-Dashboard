"use client";

import { DataProvider } from "@/store/data";
import { PrefsProvider } from "@/store/prefs";
import { UIProvider } from "@/store/ui";
import { ToastProvider } from "@/components/ui/Toast";
import { AppShell } from "@/components/shell/AppShell";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrefsProvider>
      <DataProvider>
        <UIProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </UIProvider>
      </DataProvider>
    </PrefsProvider>
  );
}
