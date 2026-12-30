"use client";

/** Small interaction pieces. Motion is switched off in globals.css for people who ask for less of it. */
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** An on/off switch whose thumb squashes as it travels. */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
      <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => onChange(!on)}>
        <span key={String(on)} className="toggle-thumb" />
      </button>
      <span>{label}</span>
    </label>
  );
}

/** Runs the action only after the button is held down, so one stray tap cannot delete anything. */
export function HoldButton({
  onConfirm,
  children,
  className = "",
}: {
  onConfirm: () => void;
  children: ReactNode;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = () => {
    clearTimeout(timer.current);
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      onConfirm();
    }, 800);
  };
  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const isKey = (key: string) => key === " " || key === "Enter";

  return (
    <button
      type="button"
      className={`hold ${holding ? "holding" : ""} ${className}`}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => isKey(e.key) && stop()}
    >
      <span className="relative">{children}</span>
    </button>
  );
}

/** Leans a few pixels towards a nearby mouse pointer. */
export function Magnetic({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLSpanElement>(null);
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse" || !inner.current || calm()) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left - box.width / 2) * 0.18;
    const y = (e.clientY - box.top - box.height / 2) * 0.3;
    inner.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  return (
    <span
      className="-m-3 inline-block p-3"
      onPointerMove={move}
      onPointerLeave={() => inner.current && (inner.current.style.transform = "")}
    >
      <span ref={inner} className="magnetic">
        {children}
      </span>
    </span>
  );
}

/** Radio buttons with one highlight that glides to the chosen option. */
export function Pills<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
}: {
  name: string;
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="relative grid auto-cols-fr grid-flow-col rounded-full bg-slate-100 p-1 text-sm">
        <span
          aria-hidden
          className="pill"
          style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
        />
        {options.map((o) => (
          <label
            key={o.value}
            className={`relative cursor-pointer rounded-full px-3 py-1 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo-700 ${value === o.value ? "font-semibold text-white" : "text-slate-700"}`}
          >
            <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Grey shapes that hold the place of the review until it arrives. */
export function Skeleton() {
  return (
    <div role="status" aria-label="Reviewing the request" className="space-y-4">
      <div className="skeleton h-16" />
      <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        <div className="skeleton h-40" />
        <div className="space-y-3">
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
        </div>
      </div>
    </div>
  );
}

/** A menu that grows out of the button that opened it. */
export function Menu({ label, items }: { label: string; items: { label: string; run: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const menu = list.current!;
    // Point the growth at the middle of the trigger, wherever the menu ended up.
    const b = trigger.current!.getBoundingClientRect();
    menu.style.transformOrigin = `${b.left + b.width / 2 - (menu.parentElement!.getBoundingClientRect().right - menu.offsetWidth)}px top`;
    menu.querySelector("button")?.focus();
    const outside = (e: Event) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button ref={trigger} type="button" aria-expanded={open} className="btn" onClick={() => setOpen(!open)}>
        <span aria-live="polite">{done || `${label} ▾`}</span>
      </button>
      {open && (
        <ul ref={list} className="menu">
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-indigo-50"
                onClick={() => {
                  item.run();
                  setOpen(false);
                  setDone(`✓ ${item.label}`);
                  setTimeout(() => setDone(""), 2000);
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A magnifier button that stretches into a search box. */
export function SearchExpand({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shown = open || value !== "";
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  const close = () => {
    onChange("");
    setOpen(false);
  };

  return (
    <div className={`search ${shown ? "search-open" : ""}`}>
      <button
        type="button"
        className="grid size-9 shrink-0 place-items-center"
        aria-label={shown ? "Close search" : "Search points"}
        aria-expanded={shown}
        // Keep the box from losing focus first, or the click would reopen it.
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => (shown ? close() : setOpen(true))}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          {shown ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5" />}
        </svg>
      </button>
      <input
        ref={input}
        aria-label="Search points"
        className="min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none"
        placeholder="Search points"
        tabIndex={shown ? 0 : -1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && close()}
      />
    </div>
  );
}

/** A card that tips in the direction the pointer is travelling, more when it moves faster. */
export function TiltCard({
  children,
  className = "",
  pressed,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  pressed: boolean;
  onClick: () => void;
}) {
  const last = useRef({ x: 0, y: 0, t: 0 });
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    if (e.pointerType !== "mouse" || calm()) return;
    const prev = last.current;
    const dt = e.timeStamp - prev.t;
    last.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (dt > 100 || dt <= 0) return;
    const lean = (distance: number) => Math.max(-12, Math.min(12, (distance / dt) * 10));
    el.style.transform = `perspective(500px) rotateY(${lean(e.clientX - prev.x)}deg) rotateX(${-lean(e.clientY - prev.y)}deg)`;
    clearTimeout(rest.current);
    rest.current = setTimeout(() => (el.style.transform = ""), 90);
  };
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={`tilt ${className}`}
      onClick={onClick}
      onPointerMove={move}
      onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
    >
      {children}
    </button>
  );
}

/** A heart that fills with liquid. */
export function LiquidHeart({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  const id = useId();
  const heart = "M12 21s-8.5-5.2-8.5-11.4A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3C20.5 15.8 12 21 12 21z";
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={label} className="heart" onClick={onToggle}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <clipPath id={id}>
          <path d={heart} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <g className={`liquid ${on ? "liquid-full" : ""}`}>
            <path className="wave" d="M-24 4q6-3 12 0t12 0t12 0t12 0t12 0V30H-24z" />
          </g>
        </g>
        <path d={heart} fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    </button>
  );
}
