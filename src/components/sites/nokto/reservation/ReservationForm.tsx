"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { scaleVariants, slideVariants } from "../motion";
import { Section, Stack, buttonClass } from "../ui";
import { reservationContent, type StepNumber } from "./content";
import { PhoneLinkedText } from "./fields";
import { ReservationProgress } from "./ReservationProgress";
import { ReservationSuccess } from "./ReservationSuccess";
import { ConfirmStep, WhenStep, WhoStep, type UpdateField } from "./steps";
import {
  hasErrors,
  initialReservation,
  isPastSlot,
  validateWhen,
  validateWho,
  type FieldErrors,
  type ReservationData,
} from "./validation";

type FormStep = StepNumber | "success";

export function ReservationForm() {
  const locale = useLocale() === "en" ? "en" : "vi";
  const t = useTranslations("reservation.form");
  const reservation = reservationContent[locale];
  const reduce = useReducedMotion() ?? false;
  const [step, setStep] = useState<FormStep>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [data, setData] = useState<ReservationData>(initialReservation);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [delivery, setDelivery] = useState<"idle" | "sending" | "error">("idle");
  const sending = delivery === "sending";
  const formRef = useRef<HTMLFormElement>(null);
  const stepsContainerRef = useRef<HTMLDivElement>(null);

  const scrollIfObscured = useCallback(
    (element: HTMLElement) => {
      const topOffset = Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
      if (element.getBoundingClientRect().top < topOffset) {
        element.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
    },
    [reduce],
  );

  const updateField = useCallback<UpdateField>((field, value) => {
    setData((current) => {
      const next = { ...current, [field]: value };
      if (field === "date" && next.date && next.time && isPastSlot(next.date, next.time)) {
        next.time = "";
      }
      return next;
    });
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }, []);

  /** Show the errors, then move focus to the first invalid control once it has rendered. */
  const reportErrors = useCallback(
    (found: FieldErrors) => {
      setErrors((current) => ({ ...current, ...found }));
      setShowErrors(true);
      requestAnimationFrame(() => {
        const target = formRef.current?.querySelector<HTMLElement>(
          'input[aria-invalid="true"], textarea[aria-invalid="true"], [role="radiogroup"][aria-invalid="true"] button:not(:disabled)',
        );
        if (!target) return;
        target.focus();
        scrollIfObscured(target);
      });
    },
    [scrollIfObscured],
  );

  const goTo = useCallback((next: FormStep, nextDirection: 1 | -1) => {
    setDelivery("idle");
    setErrors({});
    setShowErrors(false);
    setDirection(nextDirection);
    setStep(next);
  }, []);

  const goForward = useCallback(() => {
    if (step !== 1 && step !== 2) return;
    const found = step === 1 ? validateWhen(data, locale) : validateWho(data, locale);
    if (hasErrors(found)) {
      reportErrors(found);
      return;
    }
    goTo(step === 1 ? 2 : 3, 1);
  }, [data, goTo, locale, reportErrors, step]);

  const goBack = useCallback(() => {
    if (step === 2 || step === 3) goTo(step === 2 ? 1 : 2, -1);
  }, [goTo, step]);

  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (step !== 3) {
        goForward();
        return;
      }
      if (sending) return;
      setDelivery("sending");
      try {
        const response = await fetch("/api/reservation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, locale }),
        });
        if (response.status !== 202) {
          setDelivery("error");
          return;
        }
      } catch {
        setDelivery("error");
        return;
      }
      // Party size only: never names, phone numbers, emails or notes.
      track("reservation_complete", { party_size: data.guests });
      goTo("success", 1);
    },
    [data, goForward, goTo, locale, sending, step],
  );

  const reset = useCallback(() => {
    setData(initialReservation);
    goTo(1, -1);
  }, [goTo]);

  // After a step change, bring the progress bar and form back into view if scrolled above the viewport.
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    const container = stepsContainerRef.current;
    if (container) scrollIfObscured(container);
  }, [scrollIfObscured, step]);

  const isSuccess = step === "success";
  const visibleErrors = showErrors ? errors : {};

  return (
    <Section as="section" id="reservation-form" aria-label={t("region")} relative padY="none" className="pb-20 sm:pb-24 lg:pb-28">
      <div
        ref={stepsContainerRef}
        className="scroll-mt-[6.5rem] sm:scroll-mt-[8.5rem] md:scroll-mt-[9.5rem] lg:scroll-mt-[10.5rem] xl:scroll-mt-[11.5rem]"
      >
        <Stack gap={8} className="lg:gap-10">
          <ReservationProgress current={isSuccess ? 3 : step} />
          <form
            ref={formRef}
            noValidate
            onSubmit={submit}
            className="flex w-full flex-col"
          >
            <div className="relative">
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                {isSuccess ? (
                  <motion.div key="success" variants={scaleVariants(reduce)} initial="enter" animate="center" exit="exit">
                    <ReservationSuccess data={data} onReset={reset} />
                  </motion.div>
                ) : (
                  <motion.div
                    key={step}
                    custom={direction}
                    variants={slideVariants(reduce, reduce ? 0 : 24)}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {step === 1 ? <WhenStep data={data} errors={visibleErrors} onUpdate={updateField} /> : null}
                    {step === 2 ? <WhoStep data={data} errors={visibleErrors} onUpdate={updateField} /> : null}
                    {step === 3 ? <ConfirmStep data={data} /> : null}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isSuccess ? null : (
              <div className="mt-12 border-t border-border-subtle pt-8">
                {delivery === "error" && (
                  <p role="alert" className="mb-4 text-error">
                    <PhoneLinkedText text={reservation.errors.send} />
                  </p>
                )}
                <div className="flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  {step > 1 ? (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={goBack}
                      aria-label={reservation.actions.back}
                      className={buttonClass("ghost", "justify-center")}
                    >
                      <ArrowLeft aria-hidden className="h-4 w-4" strokeWidth={1.5} />
                      <span>{reservation.actions.back}</span>
                    </button>
                  ) : (
                    <span aria-hidden />
                  )}
                  {step < 3 ? (
                    <button type="button" onClick={goForward} className={buttonClass("primary", "justify-center")}>
                      <span>{reservation.actions.next}</span>
                      <ArrowRight aria-hidden className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  ) : (
                    <button
                      key="submit"
                      type="submit"
                      disabled={sending}
                      className={buttonClass("primary", "justify-center")}
                    >
                      <span>{sending ? reservation.actions.sending : reservation.actions.submit}</span>
                      <ArrowRight aria-hidden className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </form>
        </Stack>
      </div>
    </Section>
  );
}
