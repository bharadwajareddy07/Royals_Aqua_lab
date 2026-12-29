import React, { useEffect, useState } from 'react';
import { Droplets, RotateCcw, Check, Download } from 'lucide-react';
import { ToastProvider, useToast } from './hooks/useToast.jsx';
import LandingView from './components/workflow/LandingView.jsx';
import StepCustomer from './components/workflow/StepCustomer.jsx';
import StepReadings from './components/workflow/StepReadings.jsx';
import StepReview from './components/workflow/StepReview.jsx';
import StepPreview from './components/workflow/StepPreview.jsx';
import ConfirmDialog from './components/common/ConfirmDialog.jsx';

const STEPS = [
  { num: 1, label: 'Customer Details' },
  { num: 2, label: 'Enter Readings' },
  { num: 3, label: 'Review & Edit' },
  { num: 4, label: 'Preview & PDF' },
];

const INITIAL_CUSTOMER = () => ({
  name: '',
  village: '',
  phone: '',
  analysisDate: new Date().toISOString().slice(0, 10),
  remarks: '',
});

function SessionApp() {
  const toast = useToast();

  // Strictly in-memory React state only — zero localStorage / sessionStorage / IndexedDB
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState(INITIAL_CUSTOMER);
  const [samples, setSamples] = useState([]);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.navigator.standalone === true
    );
  });

  useEffect(() => {
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');

    const onDisplayModeChange = (e) => {
      if (e.matches) {
        setIsInstalled(true);
        setInstallPrompt(null);
      }
    };

    const onBeforeInstall = (e) => {
      e.preventDefault();
      if (!isInstalled) {
        setInstallPrompt(e);
      }
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    standaloneQuery.addEventListener?.('change', onDisplayModeChange);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      standaloneQuery.removeEventListener?.('change', onDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [isInstalled]);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setInstallPrompt(null);
  };

  const handleClearSession = () => {
    setCustomer(INITIAL_CUSTOMER());
    setSamples([]);
    setStep(1);
    setStarted(false);
    setClearConfirmOpen(false);
    toast.info('Temporary session cleared.');
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-brand-border bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-6">
          <button
            type="button"
            onClick={() => setStarted(false)}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-white">
              <Droplets className="h-5 w-5 text-[#f1e5e5]" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide text-navy">ROYALS AQUA LAB</div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {!isInstalled && installPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="btn-secondary py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            )}
            {started && (
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                className="btn-secondary py-1.5 text-xs text-brand-error"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Session
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
        {!started ? (
          <LandingView onStart={() => setStarted(true)} />
        ) : (
          <div className="space-y-6">
            {/* Stepper */}
            <nav aria-label="Progress" className="card px-3 py-3 sm:px-6">
              <ol className="flex items-center justify-between gap-2">
                {STEPS.map((item, idx) => {
                  const isActive = step === item.num;
                  const isDone = step > item.num;
                  const canJump =
                    item.num === 1 ||
                    (item.num === 2 && customer.name) ||
                    (item.num >= 3 && samples.length > 0);
                  return (
                    <React.Fragment key={item.num}>
                      <li className="flex items-center">
                        <button
                          type="button"
                          disabled={!canJump}
                          onClick={() => canJump && setStep(item.num)}
                          className="flex items-center gap-2 whitespace-nowrap text-left disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                              isActive
                                ? 'bg-brand-blue text-white'
                                : isDone
                                ? 'bg-navy text-white'
                                : 'bg-[#f1e5e5] text-navy'
                            }`}
                          >
                            {isDone ? <Check className="h-3.5 w-3.5" /> : item.num}
                          </span>
                          <span
                            className={`hidden text-xs font-semibold sm:inline ${
                              isActive ? 'text-navy' : 'text-brand-muted'
                            }`}
                          >
                            {item.label}
                          </span>
                        </button>
                      </li>
                      {idx < STEPS.length - 1 && (
                        <li aria-hidden="true" className="h-px flex-1 bg-brand-border" />
                      )}
                    </React.Fragment>
                  );
                })}
              </ol>
            </nav>

            {step === 1 && (
              <StepCustomer
                value={customer}
                onSaveNext={(data) => {
                  setCustomer(data);
                  setStep(2);
                }}
              />
            )}

            {step === 2 && (
              <StepReadings
                initialSamples={samples}
                onBack={() => setStep(1)}
                onCalculateNext={(computedSamples) => {
                  setSamples(computedSamples);
                  setStep(3);
                }}
              />
            )}

            {step === 3 && (
              <StepReview
                samples={samples}
                onChangeSamples={setSamples}
                onBack={() => setStep(2)}
                onNext={() => setStep(4)}
              />
            )}

            {step === 4 && (
              <StepPreview
                customer={customer}
                onUpdateRemarks={(remarks) => setCustomer((prev) => ({ ...prev, remarks }))}
                samples={samples}
                onBack={() => setStep(3)}
              />
            )}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear Temporary Session?"
        confirmLabel="Clear All Data"
        variant="danger"
        message="This will immediately remove all entered customer details, uploaded Excel readings, and calculated results from memory. Make sure you have downloaded the PDF if you need it."
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={handleClearSession}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <SessionApp />
    </ToastProvider>
  );
}
