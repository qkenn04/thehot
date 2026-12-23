"use client";

import { useTranslations } from "next-intl";
import { CircleAlert, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useRef,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { trackAttrs } from "@/lib/analytics";
import { EASE_CINEMA } from "../motion";
import { site } from "../site";
import { Stack, Text } from "../ui";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const fieldScrollMargin = "scroll-mt-[7rem] sm:scroll-mt-[8rem] md:scroll-mt-[9rem]";
const lineInputClass = `w-full border-b border-border bg-transparent px-0 py-3 text-body text-foreground transition-colors duration-[var(--duration-fast)] ${fieldScrollMargin}`;
const inputStates = `focus:border-foreground focus:outline-none ${focusRing} disabled:cursor-not-allowed disabled:opacity-50 data-[error=true]:border-error data-[error=true]:focus:border-error`;

export function PhoneLinkedText({ text }: { text: string }) {
  const index = text.indexOf(site.phone);
  if (index === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <a
        href={site.phoneHref}
        {...trackAttrs("contact_click", { method: "phone", location: "reservation" })}
        className={`inline-block whitespace-nowrap py-3 -my-3 underline underline-offset-4 transition-colors duration-[var(--duration-fast)] hover:text-accent ${focusRing}`}
      >
        {site.phone}
      </a>
      {text.slice(index + site.phone.length)}
    </>
  );
}

/** Error line used under fields: alert icon and a small red message. */
export function ErrorMessage({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <Stack direction="row" align="center" gap={1} id={id}>
      <CircleAlert aria-hidden className="h-3 w-3 shrink-0 text-error" strokeWidth={1.5} />
      <Text as="span" variant="small" tone="error" leading="tight">
        {children}
      </Text>
    </Stack>
  );
}

/** Label row (label left, optional hint right), the control, and an animated error message. */
export function Field({
  id,
  label,
  hint,
  error,
  group = false,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  group?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  const hidden = reduce ? { opacity: 0 } : { opacity: 0, y: -4 };

  return (
    <Stack gap={2} className={className}>
      <div className="flex items-baseline justify-between gap-3">
        {group ? (
          <span id={id} className="type-label shrink-0 whitespace-nowrap text-foreground">{label}</span>
        ) : (
          <label htmlFor={id} className="type-label shrink-0 whitespace-nowrap text-foreground">{label}</label>
        )}
        {hint ? (
          <div className="text-right">
            <Text as="span" variant="label" tone="subtle">
              {hint}
            </Text>
          </div>
        ) : null}
      </div>
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.div
            id={`${id}-error`}
            role="alert"
            initial={hidden}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={hidden}
            transition={{ duration: 0.25, ease: EASE_CINEMA }}
          >
            <ErrorMessage>{error}</ErrorMessage>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Stack>
  );
}

type InputProps = Omit<ComponentPropsWithoutRef<"input">, "className"> & { invalid?: boolean };

/** Underlined text input. */
export function TextInput({ invalid = false, ...rest }: InputProps) {
  return (
    <input
      data-error={invalid ? "true" : undefined}
      aria-invalid={invalid || undefined}
      className={`${lineInputClass} placeholder:text-subtle ${inputStates}`}
      {...rest}
    />
  );
}

/** Underlined native date picker, dark colour scheme. */
export function DateInput({ invalid = false, ...rest }: Omit<InputProps, "type">) {
  return (
    <input
      type="date"
      data-error={invalid ? "true" : undefined}
      aria-invalid={invalid || undefined}
      className={`${lineInputClass} [color-scheme:dark] ${inputStates}`}
      {...rest}
    />
  );
}

/** Boxed, non-resizable textarea. */
export function TextArea({
  invalid = false,
  ...rest
}: Omit<ComponentPropsWithoutRef<"textarea">, "className"> & { invalid?: boolean }) {
  return (
    <textarea
      data-error={invalid ? "true" : undefined}
      aria-invalid={invalid || undefined}
      className={`w-full resize-none border border-border bg-transparent px-4 py-3 text-body text-foreground transition-colors duration-[var(--duration-fast)] placeholder:text-subtle ${fieldScrollMargin} ${inputStates}`}
      {...rest}
    />
  );
}

const stepperButtonClass = `flex h-12 w-12 items-center justify-center text-foreground transition-colors duration-[var(--duration-fast)] hover:bg-surface ${focusRing} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`;

/** Minus / count / plus stepper. Arrow keys also adjust the count; a note appears at the maximum. */
export function GuestStepper({
  labelledBy,
  value,
  min,
  max,
  onChange,
  invalid = false,
  describedBy,
  overflowNote,
}: {
  labelledBy: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  invalid?: boolean;
  describedBy?: string;
  overflowNote?: string;
}) {
  const t = useTranslations("reservation.fields.guests");
  const atMin = value <= min;
  const atMax = value >= max;
  const count = Math.max(min, Math.min(max, value));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      if (atMax) return;
      event.preventDefault();
      onChange(Math.min(max, count + 1));
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      if (atMin) return;
      event.preventDefault();
      onChange(Math.max(min, count - 1));
    }
  };

  return (
    <Stack gap={3}>
      <div
        role="group"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onKeyDown={onKeyDown}
        className={`inline-flex items-stretch border ${invalid ? "border-error" : "border-border"}`}
      >
        <button
          type="button"
          onClick={() => onChange(Math.max(min, count - 1))}
          disabled={atMin}
          aria-label={t("decrease")}
          className={stepperButtonClass}
        >
          <Minus aria-hidden strokeWidth={1.5} className="h-4 w-4" />
        </button>
        <span
          aria-live="polite"
          className="flex min-w-[4rem] flex-1 items-center justify-center border-x border-border px-4 text-body text-foreground tabular-nums"
        >
          {count}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, count + 1))}
          disabled={atMax}
          aria-label={t("increase")}
          className={stepperButtonClass}
        >
          <Plus aria-hidden strokeWidth={1.5} className="h-4 w-4" />
        </button>
      </div>
      {atMax && overflowNote ? (
        <Text variant="small" tone="muted">
          <PhoneLinkedText text={overflowNote} />
        </Text>
      ) : null}
    </Stack>
  );
}

/** Time slots as a radio group with roving focus (arrows, Home, End select as they move). */
export function TimeSlots({
  times,
  value,
  onChange,
  invalid = false,
  labelledBy,
  describedBy,
  isDisabled,
}: {
  times: readonly string[];
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  labelledBy?: string;
  describedBy?: string;
  isDisabled?: (time: string) => boolean;
}) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const enabled = times.filter((time) => !isDisabled?.(time));
  const tabStop = enabled.includes(value) ? value : enabled[0];

  const moveTo = useCallback(
    (index: number) => {
      const next = enabled[(index + enabled.length) % enabled.length];
      buttons.current[times.indexOf(next)]?.focus();
      onChange(next);
    },
    [enabled, onChange, times],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, time: string) => {
    const index = enabled.indexOf(time);
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: enabled.length - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    moveTo(targets[event.key]);
  };

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      data-error={invalid ? "true" : undefined}
      className="grid grid-cols-3 gap-2 sm:grid-cols-4"
    >
      {times.map((time, index) => {
        const disabled = Boolean(isDisabled?.(time));
        const selected = !disabled && time === value;
        return (
          <button
            key={time}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="radio"
            disabled={disabled}
            aria-checked={selected}
            tabIndex={time === tabStop ? 0 : -1}
            data-selected={selected ? "true" : "false"}
            onClick={() => onChange(time)}
            onKeyDown={(event) => onKeyDown(event, time)}
            className={`border px-3 py-3 text-small tracking-[var(--tracking-label)] uppercase transition-colors duration-[var(--duration-fast)] ${fieldScrollMargin} ${focusRing} data-[selected=true]:border-accent data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[selected=false]:border-border data-[selected=false]:text-foreground/85 data-[selected=false]:hover:border-foreground disabled:cursor-not-allowed disabled:bg-surface/20 disabled:opacity-50 disabled:hover:border-border`}
          >
            {time}
          </button>
        );
      })}
    </div>
  );
}
