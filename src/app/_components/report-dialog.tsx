"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Report opened from the listing: a desktop dialog or a bottom sheet on phones. */
export function ReportDialog({
  title,
  shortSummary,
  children,
}: {
  title: ReactNode;
  shortSummary?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector("[data-report-scroll]")?.scrollTo({ top: 0 });
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
      requestAnimationFrame(() => {
        if (previousFocus?.isConnected) previousFocus.focus();
      });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="report-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        router.back();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && window.matchMedia("(min-width: 768px)").matches) {
          router.back();
        }
      }}
      className="m-auto flex max-h-[min(88dvh,64rem)] w-[min(640px,calc(100vw-2rem))] max-w-none flex-col overflow-hidden rounded-xl border border-line-strong bg-panel p-0 text-fg shadow-[0_24px_80px_rgb(0_0_0/0.6)] backdrop:bg-[rgb(5_6_8/0.7)] open:flex max-md:mt-auto max-md:mb-0 max-md:h-[calc(100dvh-0.75rem)] max-md:max-h-none max-md:w-full max-md:rounded-t-2xl max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0 max-md:shadow-none"
    >
      <div className="shrink-0 border-b border-line px-4 py-1 sm:px-7">
        <div className="flex items-center justify-between gap-3">
          <h2 id="report-dialog-title" className="flex min-w-0 items-center gap-2 text-[17px] leading-tight font-[590] tracking-[-0.01em] text-fg">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Close report"
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-3 hover:bg-selected hover:text-fg focus-visible:outline-2"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {shortSummary ? <div className="hidden pb-2 text-[11px] leading-snug text-fg-3 short:block">{shortSummary}</div> : null}
      </div>
      <div data-report-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
    </dialog>
  );
}
