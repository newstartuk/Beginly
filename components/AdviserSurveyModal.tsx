"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

const OpenSurveyContext = createContext<(() => void) | null>(null);

/**
 * Holds the adviser survey's pop-up. Wrap the page in it, then put a
 * SurveyButton anywhere inside. All the buttons open the same pop-up.
 */
export function AdviserSurveyProvider({ formUrl, children }: { formUrl: string | null; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  // The form loads the first time it's opened, then stays loaded so closing
  // the pop-up by accident doesn't lose anyone's answers.
  const [loaded, setLoaded] = useState(false);

  const openSurvey = () => {
    setLoaded(true);
    setOpen(true);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  // Stop the page behind from scrolling while the pop-up is open.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = previous; };
  }, [open]);

  return (
    <OpenSurveyContext.Provider value={formUrl ? openSurvey : null}>
      {children}
      {formUrl && (
        // Full screen on phones. `open:flex` because a plain `flex` would show the dialog while closed.
        <dialog ref={dialogRef} aria-label="Adviser survey"
          onClose={() => setOpen(false)}
          onClick={(e) => { if (e.target === e.currentTarget) close(); }}
          className="m-auto p-0 border-0 bg-white open:flex flex-col overflow-hidden backdrop:bg-black/60 w-full h-dvh max-w-none max-h-none sm:rounded-2xl sm:w-[720px] sm:h-[650px] sm:max-w-[calc(100vw-2rem)] sm:max-h-[calc(100dvh-2rem)]">
          <div className="flex items-center justify-between pl-5 pr-2 py-2 border-b shrink-0"
            style={{ borderColor: "var(--color-border)" }}>
            <p className="text-sm font-bold" style={{ color: "var(--color-navy)" }}>Adviser survey</p>
            <button type="button" onClick={close} aria-label="Close survey"
              className="p-2.5 rounded-full transition-colors hover:bg-black/5" style={{ color: "var(--color-navy)" }}>
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative flex-1 min-h-0">
            {/* Sits behind the form and is covered once it appears. */}
            <p className="absolute inset-0 flex items-center justify-center text-sm" style={{ color: "var(--color-muted)" }}>
              Loading the survey…
            </p>
            {loaded && <iframe src={formUrl} title="Adviser survey form" className="relative w-full h-full border-0" />}
          </div>
        </dialog>
      )}
    </OpenSurveyContext.Provider>
  );
}

/** Opens the adviser survey. Shows nothing when no form is configured. */
export function SurveyButton({ className, children }: { className?: string; children: ReactNode }) {
  const openSurvey = useContext(OpenSurveyContext);
  if (!openSurvey) return null;
  return (
    <button type="button" onClick={openSurvey} aria-haspopup="dialog" className={className}>
      {children}
    </button>
  );
}
