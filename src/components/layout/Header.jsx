import React, { useEffect, useState } from 'react';
import { Menu, Calendar, Wifi, WifiOff, User, Download } from 'lucide-react';
import { format } from 'date-fns';
import { useSettings } from '../../hooks/useSettings.jsx';

export default function Header({ onOpenMobile, title }) {
  const { settings } = useSettings();
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-brand-border bg-white px-4 shadow-sm lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-brand-text hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-navy lg:text-lg">
            {title || settings.labName || 'Royals Aqua Lab'}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {installPrompt && (
          <button type="button" onClick={handleInstall} className="btn-secondary hidden py-1.5 text-xs sm:inline-flex">
            <Download className="h-3.5 w-3.5" />
            Install App
          </button>
        )}

        <div
          className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:flex ${
            online
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
          title={online ? 'Browser online — data still stored locally' : 'Working offline — IndexedDB active'}
        >
          {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          <span>{online ? 'Local DB' : 'Offline'}</span>
        </div>

        <div className="hidden items-center gap-1.5 text-xs text-brand-muted md:flex">
          <Calendar className="h-3.5 w-3.5" />
          <span>{format(new Date(), 'dd MMM yyyy')}</span>
        </div>

        <div className="flex items-center gap-2 border-l border-brand-border pl-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-brand-blue">
            <User className="h-4 w-4" />
          </div>
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-xs font-semibold text-brand-text">
              {settings.operatorName || 'Lab Technician'}
            </div>
            <div className="text-[10px] text-brand-muted">Local Operator</div>
          </div>
        </div>
      </div>
    </header>
  );
}
