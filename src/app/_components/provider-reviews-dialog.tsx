"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export function ProviderReviewsDialog({
  title,
  children,
  backHref,
  backLabel,
  replaceBack = false,
}: {
  title: string;
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  replaceBack?: boolean;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector("[data-reviews-scroll]")?.scrollTo({ top: 0 });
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

  const closeButton = (
    <button
      type="button"
      onClick={() => router.back()}
      aria-label="Close reviews"
      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-3 hover:bg-selected hover:text-fg focus-visible:outline-2"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="provider-reviews-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        router.back();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && window.matchMedia("(min-width: 768px)").matches) {
          router.back();
        }
      }}
      className="m-auto flex max-h-[min(88dvh,64rem)] w-[min(780px,calc(100vw-3rem))] max-w-none flex-col overflow-hidden rounded-xl border border-line-strong bg-panel p-0 text-fg shadow-[0_24px_80px_rgb(0_0_0/0.6)] backdrop:bg-[rgb(5_6_8/0.7)] open:flex max-md:mt-auto max-md:mb-0 max-md:h-[calc(100dvh-0.75rem)] max-md:max-h-none max-md:w-full max-md:rounded-t-2xl max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0 max-md:shadow-none"
    >
      <div className="shrink-0 border-b border-line py-1 px-1 sm:px-2">
        {backHref ? (
          <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
            <Link
              href={backHref}
              replace={replaceBack}
              aria-label={backLabel ?? "Back to reviews"}
              className="flex size-11 items-center justify-center rounded-lg text-fg-3 hover:bg-selected hover:text-fg focus-visible:outline-2"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5m7 7-7-7 7-7" />
              </svg>
            </Link>
            <h2 id="provider-reviews-dialog-title" className="truncate text-center text-[17px] leading-tight font-[590] tracking-[-0.01em] text-fg">
              {title}
            </h2>
            {closeButton}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 pl-3">
            <h2 id="provider-reviews-dialog-title" className="min-w-0 truncate text-[17px] leading-tight font-[590] tracking-[-0.01em] text-fg">
              {title}
            </h2>
            {closeButton}
          </div>
        )}
      </div>
      <div data-reviews-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
    </dialog>
  );
}
