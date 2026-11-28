"use client";

import { useState, useTransition } from "react";
import { DecisionMark, type StatusTone } from "./queue-parts";

/**
 * The shared queue for reviews and reports (docs/design.md, Admin).
 * Each row has its own two buttons until anything is ticked; then every
 * row's buttons hide and one bar pinned to the bottom acts on the ticked
 * rows, so only one set of buttons is ever on screen. After a decision a
 * one-line status with Undo appears above the list.
 *
 * The rows' content is rendered on the server; this component only handles
 * ticking, the buttons and Undo. The server actions check the admin again.
 */

export interface QueueItem {
  id: string;
  /** What the selection bar names ("DITO · Signal"). */
  label: string;
  /** Who the status line names ("DITO"). */
  subject: string;
  status: string;
  statusLabel: string;
  tone: StatusTone;
  sent: string;
  lead: React.ReactNode;
  body: React.ReactNode;
}

export interface QueueOption<S extends string> {
  status: S;
  /** "Accept", "Mark fixed". */
  label: string;
  /** "Accept {count}" when several are ticked; defaults to the label plus the count. */
  bulkLabel?: string;
  /** Outlined button; the other is a plain text button. */
  outlined: boolean;
  /** "Review accepted. It now shows in {subject}'s reviews." */
  doneOne: string;
  /** "{count} reviews accepted." */
  doneMany: string;
}

type DecisionResult<U> = { ok: true; undo: U[] } | { ok: false; message: string };

export function DecisionQueue<S extends string, U>({
  items,
  options,
  decide,
  undo,
  emptyText,
  columns,
}: {
  items: QueueItem[];
  options: [QueueOption<S>, QueueOption<S>];
  decide: (ids: string[], status: S) => Promise<DecisionResult<U>>;
  undo: (previous: U[]) => Promise<{ ok: boolean }>;
  emptyText: string;
  columns: { lead: string; body: string };
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState<{ text: string; undo: U[] | null } | null>(null);
  const [pending, startTransition] = useTransition();

  // Rows can leave the list after a decision; drop them from the selection too.
  const visibleSelected = selected.filter((id) => items.some((item) => item.id === id));
  const ticking = visibleSelected.length > 0;

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  function run(ids: string[], option: QueueOption<S>) {
    const subject = items.find((item) => item.id === ids[0])?.subject ?? "";
    startTransition(async () => {
      const result = await decide(ids, option.status);
      if (!result.ok) {
        setMessage({ text: result.message, undo: null });
        return;
      }
      setSelected([]);
      const text =
        ids.length === 1
          ? option.doneOne.replace("{subject}", subject)
          : option.doneMany.replace("{count}", String(ids.length));
      setMessage({ text, undo: result.undo });
    });
  }

  function runUndo(previous: U[]) {
    startTransition(async () => {
      const result = await undo(previous);
      setMessage({ text: result.ok ? "Undone." : "That couldn't be undone. Please try again.", undo: result.ok ? null : previous });
    });
  }

  const allTicked = items.length > 0 && visibleSelected.length === items.length;

  return (
    <div className={ticking ? "pb-36 lg:pb-28" : undefined}>
      <div role="status" aria-live="polite" className="min-h-6">
        {message ? (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm text-fg-2">
            <span>{message.text}</span>
            {message.undo ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => runUndo(message.undo!)}
                className="-my-2 h-11 rounded-lg px-2 font-[590] text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg focus-visible:outline-2 disabled:text-fg-4"
              >
                Undo
              </button>
            ) : null}
          </p>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className="border-t border-line-soft py-10 text-sm text-fg-3">{emptyText}</p>
      ) : (
        <>
          {/* Column headings: desktop only; phones and tablets get cards. */}
          <div className="hidden grid-cols-[2.75rem_13rem_minmax(0,1fr)_7rem_7.5rem_11rem] items-center gap-x-4 border-b border-line py-2 text-xs text-fg-4 lg:grid">
            <label className="flex size-11 items-center justify-center">
              <input
                type="checkbox"
                checked={allTicked}
                onChange={() => setSelected(allTicked ? [] : items.map((item) => item.id))}
                aria-label="Select all shown"
                className="size-4 accent-fg"
              />
            </label>
            <span>{columns.lead}</span>
            <span>{columns.body}</span>
            <span>Sent</span>
            <span>Status</span>
            <span className="sr-only">Actions</span>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 lg:block">
            {items.map((item) => {
              const ticked = visibleSelected.includes(item.id);
              const rowOptions = options.filter((option) => option.status !== item.status);
              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-4 lg:grid lg:grid-cols-[2.75rem_13rem_minmax(0,1fr)_7rem_7.5rem_11rem] lg:items-start lg:gap-x-4 lg:rounded-none lg:border-0 lg:border-b lg:border-line-soft lg:px-0 lg:py-3 ${
                    ticked ? "border-line-strong bg-selected/40 lg:bg-selected/30" : "border-line bg-surface lg:bg-transparent"
                  }`}
                >
                  <div className="flex items-start gap-3 lg:contents">
                    <label className="-m-2 flex size-11 shrink-0 items-center justify-center lg:m-0">
                      <input
                        type="checkbox"
                        checked={ticked}
                        onChange={() => toggle(item.id)}
                        aria-label={`Select ${item.label}`}
                        className="size-4 accent-fg"
                      />
                    </label>
                    <div className="min-w-0 flex-1 lg:pt-2.5">{item.lead}</div>
                  </div>
                  <div className="mt-3 min-w-0 lg:mt-0 lg:pt-2.5">{item.body}</div>
                  <p className="mt-3 text-sm text-fg-3 tabular-nums lg:mt-0 lg:pt-2.5">
                    <span className="text-fg-4 lg:hidden">Sent </span>
                    {item.sent}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-fg-2 lg:mt-0 lg:pt-2.5">
                    <DecisionMark tone={item.tone} />
                    {item.statusLabel}
                  </p>
                  {/* Row buttons hide while anything is ticked: the bottom bar acts instead. */}
                  <div className={`mt-4 flex gap-2 lg:mt-0 lg:justify-end ${ticking ? "invisible" : ""}`} aria-hidden={ticking || undefined}>
                    {rowOptions.map((option) => (
                      <QueueButton key={option.status} option={option} disabled={pending || ticking} onClick={() => run([item.id], option)}>
                        {option.label}
                      </QueueButton>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {ticking ? (
        <div
          role="region"
          aria-label="Selected items"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line-strong bg-raised px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:inset-x-auto lg:bottom-6 lg:left-1/2 lg:w-[min(56rem,calc(100vw-3rem))] lg:-translate-x-1/2 lg:rounded-xl lg:border lg:px-5 lg:py-3 lg:shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">
            <p className="min-w-0 flex-1 text-sm text-fg-2">
              <span className="font-[590] text-fg tabular-nums">{visibleSelected.length} selected</span>
              <span className="ml-2 block truncate text-fg-4 lg:inline">
                {items
                  .filter((item) => visibleSelected.includes(item.id))
                  .map((item) => item.label)
                  .join(", ")}
              </span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelected([])}
                className="h-12 rounded-lg px-3 text-sm text-fg-3 hover:text-fg focus-visible:outline-2 lg:h-10"
              >
                Clear
              </button>
              {options.map((option) => (
                <QueueButton
                  key={option.status}
                  option={option}
                  primary={!option.outlined}
                  disabled={pending}
                  onClick={() => run(visibleSelected, option)}
                  className="h-12 flex-1 lg:h-10 lg:flex-none"
                >
                  {(option.bulkLabel ?? `${option.label} {count}`).replace("{count}", String(visibleSelected.length))}
                </QueueButton>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function QueueButton<S extends string>({
  option,
  primary = false,
  disabled,
  onClick,
  className = "h-11 lg:h-9",
  children,
}: {
  option: QueueOption<S>;
  primary?: boolean;
  disabled: boolean;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const look = primary
    ? "bg-fg text-canvas font-[590] hover:bg-white"
    : option.outlined
      ? "border border-line-strong text-fg hover:border-fg-4"
      : "text-fg-3 hover:text-fg";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg px-3.5 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${look} ${className}`}
    >
      {children}
    </button>
  );
}
