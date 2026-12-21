import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { CommandPalette } from './CommandPalette';
import { DevStatePanel } from './DevStatePanel';
import { ToastViewport } from '../ui/Toast';
import { DesktopRequiredBanner } from './DesktopRequiredBanner';
import { TransferPopupHost } from '../explorer/TransferPopupHost';
import { useUiStore } from '../../store/ui';
import { applyThemeToDocument, useSettingsStore } from '../../store/settings';
import { useActionLogStore } from '../../store/actionLog';
import { useTransferStore } from '../../store/transfers';
import { startLiveTicker, stopLiveTicker } from '../../store/ticker';

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const theme = useSettingsStore((s) => s.theme);
  const density = useSettingsStore((s) => s.density);
  const accent = useSettingsStore((s) => s.accent);
  const fontSize = useSettingsStore((s) => s.fontSize);
  const hydrateFromDesktop = useSettingsStore((s) => s.hydrateFromDesktop);
  const hydrateActionLog = useActionLogStore((s) => s.hydrate);
  const initTransferSubscription = useTransferStore((s) => s.initSubscription);

  useEffect(() => {
    applyThemeToDocument(theme, density, accent, fontSize);
  }, [theme, density, accent, fontSize]);

  useEffect(() => {
    hydrateFromDesktop().catch(() => undefined);
    hydrateActionLog().catch(() => undefined);
    initTransferSubscription();
    startLiveTicker();
    return () => stopLiveTicker();
  }, [hydrateFromDesktop, hydrateActionLog, initTransferSubscription]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        navigate('/settings/diagnostics');
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        navigate(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setCommandPaletteOpen, navigate]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto px-6 pb-10 min-w-0">
          <div className="mx-auto w-full max-w-[var(--content-max-width)]">
            <DesktopRequiredBanner />
            {children}
          </div>
        </main>
      </div>
      <CommandPalette />
      <DevStatePanel />
      <TransferPopupHost />
      <ToastViewport />
    </div>
  );
}
