"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator, Check, Clock, DollarSign, Mail, Sparkles } from "lucide-react";
import { Bud } from "@/components/bud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trackEvent } from "@/lib/analytics/posthog";
import { PLAN_ORDER, PLANS, SALES_EMAIL, formatUsd } from "@/lib/billing/plans";
import {
  CAM_ROI_PRESETS,
  HOA_BUD_LOOKUP_MINUTES,
  buildRoiAnalyticsPayload,
  calculateCamRoi,
  formatPlanShortLabel,
  type CamRoiInput
} from "@/lib/tools/ocr-audit";
import { cn } from "@/lib/utils";

type FieldConfig = {
  key: keyof CamRoiInput;
  label: string;
  helper: string;
  min: number;
  sliderMax: number;
  step: number;
  unitPrefix?: string;
  unitSuffix?: string;
};

const FIELD_CONFIGS: FieldConfig[] = [
  {
    key: "communities",
    label: "Communities managed",
    helper: "Active HOAs, condos, or townhome associations in your portfolio.",
    min: 1,
    sliderMax: 100,
    step: 1
  },
  {
    key: "staff",
    label: "Managers & board team",
    helper: "CAMs, assistant managers, and board members answering rule questions.",
    min: 1,
    sliderMax: 30,
    step: 1
  },
  {
    key: "ruleQuestionsPerCommunityPerWeek",
    label: "Rule questions / community / week",
    helper: "ARC requests, parking, pets, rentals, pool, and violation lookups.",
    min: 0,
    sliderMax: 25,
    step: 1
  },
  {
    key: "minutesPerManualLookup",
    label: "Minutes per manual PDF search",
    helper: "Finding the right folder, opening CC&Rs + amendments, and verifying pages.",
    min: 1,
    sliderMax: 30,
    step: 1,
    unitSuffix: "min"
  },
  {
    key: "staffHourlyRate",
    label: "Staff hourly cost",
    helper: "Loaded hourly wage or board/manager time value.",
    min: 15,
    sliderMax: 120,
    step: 1,
    unitPrefix: "$"
  }
];

const DEFAULT_INPUT: CamRoiInput = CAM_ROI_PRESETS[1].input;

export function CamRoiCalculator() {
  const [input, setInput] = useState<CamRoiInput>(DEFAULT_INPUT);
  const [drafts, setDrafts] = useState<Partial<Record<keyof CamRoiInput, string>>>({});
  const [activePresetId, setActivePresetId] = useState<string | null>(CAM_ROI_PRESETS[1].id);

  const result = useMemo(() => calculateCamRoi(input), [input]);

  const handlePreset = (presetId: string, presetInput: CamRoiInput) => {
    setInput(presetInput);
    setDrafts({});
    setActivePresetId(presetId);
  };

  const handleSliderChange = (key: keyof CamRoiInput, rawValue: string) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    setActivePresetId(null);
    setDrafts((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setInput((prev) => ({ ...prev, [key]: parsed }));
  };

  const handleNumberChange = (key: keyof CamRoiInput, min: number, rawValue: string) => {
    setActivePresetId(null);
    setDrafts((prev) => ({ ...prev, [key]: rawValue }));
    if (rawValue.trim() === "") return;
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    setInput((prev) => ({ ...prev, [key]: Math.max(min, parsed) }));
  };

  const handleNumberBlur = (key: keyof CamRoiInput, min: number) => {
    const raw = drafts[key];
    if (raw !== undefined && raw.trim() === "") {
      setInput((prev) => ({ ...prev, [key]: min }));
    }
    setDrafts((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const emitRoiCtaEvent = () => {
    trackEvent("tool_roi_calculated", buildRoiAnalyticsPayload(result));
  };

  const plan = result.recommendation.plan;
  const budBarPercent =
    result.monthlyManualHours > 0
      ? Math.max(4, Math.min(100, Math.round((result.monthlyHoursWithBud / result.monthlyManualHours) * 100)))
      : 0;

  return (
    <div className="space-y-6">
      {/* Quick portfolio presets */}
      <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Portfolio size presets">
        <span className="mr-1 text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
          Quick presets:
        </span>
        {CAM_ROI_PRESETS.map((preset) => {
          const active = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => handlePreset(preset.id, preset.input)}
              className={cn(
                "cursor-pointer rounded-lg border-[3px] border-border px-3.5 py-2 text-xs font-extrabold bb-shadow-sm bb-press-sm sm:text-sm",
                active ? "bg-[var(--bb-yellow)] text-[#152232]" : "bg-card text-card-foreground"
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Main 2-column calculator */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Left: Inputs */}
        <section
          aria-label="Portfolio inputs"
          className="rounded-lg border-[3px] border-border bg-card p-5 text-card-foreground bb-shadow-lg sm:p-6"
        >
          <div className="mb-5 flex items-center gap-3 border-b-[3px] border-border pb-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-[8px] border-[3px] border-[#152232] bg-[var(--bb-blue)] text-[#152232]">
              <Calculator className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-black tracking-[-0.025em]">Your portfolio numbers</h2>
              <p className="text-xs font-bold text-muted-foreground">
                Drag sliders or enter exact counts.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {FIELD_CONFIGS.map((field) => {
              const numericVal = input[field.key];
              const displayValue = drafts[field.key] ?? String(numericVal);
              const sliderVal = Math.min(field.sliderMax, Math.max(field.min, numericVal));
              const inputId = `roi-${field.key}`;
              const sliderId = `roi-slider-${field.key}`;

              return (
                <div key={field.key} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor={inputId} className="text-sm font-extrabold sm:text-[15px]">
                      {field.label}
                    </Label>
                    <div className="flex items-center gap-1.5">
                      {field.unitPrefix ? (
                        <span className="text-sm font-black text-muted-foreground">{field.unitPrefix}</span>
                      ) : null}
                      <Input
                        id={inputId}
                        type="number"
                        min={field.min}
                        step={field.step}
                        inputMode="numeric"
                        value={displayValue}
                        onChange={(e) => handleNumberChange(field.key, field.min, e.target.value)}
                        onBlur={() => handleNumberBlur(field.key, field.min)}
                        className="h-10 w-24 px-2.5 text-right text-base font-black tabular-nums"
                      />
                      {field.unitSuffix ? (
                        <span className="text-xs font-extrabold text-muted-foreground">{field.unitSuffix}</span>
                      ) : null}
                    </div>
                  </div>

                  <input
                    id={sliderId}
                    type="range"
                    aria-label={`${field.label} slider`}
                    min={field.min}
                    max={field.sliderMax}
                    step={field.step}
                    value={sliderVal}
                    onChange={(e) => handleSliderChange(field.key, e.target.value)}
                    className="h-2.5 w-full cursor-pointer appearance-none rounded-[6px] border-2 border-border bg-secondary accent-[#152232]"
                  />

                  <p className="text-xs leading-snug text-muted-foreground">{field.helper}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Results + Recommended Plan */}
        <section aria-label="Estimated ROI results" aria-live="polite" className="space-y-6">
          {/* Headline & KPI Cards */}
          <div className="rounded-lg border-[3px] border-border bg-secondary p-5 bb-shadow-lg sm:p-6">
            <div className="mb-5 flex items-center gap-4 border-b-[3px] border-border pb-4">
              <div className="w-14 shrink-0 rounded-lg border-[3px] border-border bg-[var(--bb-paper-fixed)] px-2 pt-2 pb-1 bb-shadow-sm sm:w-16">
                <Bud mood={result.monthlyNetSavings > 0 ? "found" : "idle"} className="w-full" />
              </div>
              <div>
                <p className="text-xs font-extrabold tracking-[0.06em] uppercase text-muted-foreground">
                  Estimated monthly impact
                </p>
                <h2 className="text-[clamp(1.35rem,2.4vw,1.95rem)] leading-tight font-black tracking-[-0.03em]">
                  {result.monthlyHoursSaved > 0
                    ? `Reclaim ${result.monthlyHoursSaved.toLocaleString("en-US")} hours/month across ${result.input.communities} ${
                        result.input.communities === 1 ? "community" : "communities"
                      }.`
                    : "Adjust rule questions or lookup minutes to estimate monthly time saved."}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">
                  <span>Searching PDFs</span>
                  <Clock className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-2 text-3xl leading-none font-black tracking-[-0.035em] tabular-nums">
                  {result.monthlyManualHours.toLocaleString("en-US")}{" "}
                  <span className="text-base font-extrabold">hrs/mo</span>
                </p>
                <p className="mt-1.5 text-xs font-bold text-muted-foreground tabular-nums">
                  ~{result.monthlyQuestions.toLocaleString("en-US")} rule lookups/mo
                </p>
              </div>

              <div className="rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground bb-shadow">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold tracking-[0.05em] uppercase text-muted-foreground">
                  <span>Manual labor cost</span>
                  <DollarSign className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-2 text-3xl leading-none font-black tracking-[-0.035em] tabular-nums">
                  {formatUsd(result.monthlyManualLaborCost)}
                  <span className="text-base font-extrabold">/mo</span>
                </p>
                <p className="mt-1.5 text-xs font-bold text-muted-foreground tabular-nums">
                  at {formatUsd(result.input.staffHourlyRate)}/hr loaded cost
                </p>
              </div>

              <div className="rounded-lg border-[3px] border-[#152232] bg-[var(--bb-green)] p-4 text-[#152232] bb-shadow">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold tracking-[0.05em] uppercase">
                  <span>Saved with Bud</span>
                  <Sparkles className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-2 text-3xl leading-none font-black tracking-[-0.035em] tabular-nums">
                  {result.monthlyHoursSaved.toLocaleString("en-US")}{" "}
                  <span className="text-base font-extrabold">hrs/mo</span>
                </p>
                <p className="mt-1.5 text-xs font-extrabold tabular-nums">
                  {formatUsd(result.monthlyLaborCostSaved)}/mo value (~{result.hoursSavedPerStaff} hrs/person)
                </p>
              </div>
            </div>

            {/* Visual comparison bar */}
            <div className="mt-5 rounded-lg border-[3px] border-border bg-card p-4 text-card-foreground">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold uppercase">
                <span>Monthly lookup time comparison</span>
                <span className="text-muted-foreground">
                  Assumes ~{HOA_BUD_LOOKUP_MINUTES} min to verify Bud&apos;s highlighted PDF page
                </span>
              </div>

              <div className="mt-3 space-y-2.5 text-xs font-extrabold">
                <div>
                  <div className="mb-1 flex justify-between tabular-nums">
                    <span>Manual CC&amp;R + Ctrl+F searching</span>
                    <span>{result.monthlyManualHours.toLocaleString("en-US")} hrs/mo</span>
                  </div>
                  <div className="h-5 w-full overflow-hidden rounded-[6px] border-2 border-[#152232] bg-background">
                    <div
                      className="h-full bg-[#152232]"
                      style={{ width: result.monthlyManualHours > 0 ? "100%" : "0%" }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between tabular-nums">
                    <span>With HOA Bud cited answers</span>
                    <span>{result.monthlyHoursWithBud.toLocaleString("en-US")} hrs/mo</span>
                  </div>
                  <div className="h-5 w-full overflow-hidden rounded-[6px] border-2 border-[#152232] bg-background">
                    <div
                      className="h-full bg-[var(--bb-green)] transition-[width] duration-150"
                      style={{ width: `${budBarPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recommended Plan Card */}
          <div className="rounded-lg border-[3px] border-[#152232] bg-[var(--bb-yellow)] p-5 text-[#152232] bb-shadow-lg sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-[#152232] pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="border-[#152232] bg-[#FAF8F4] text-[#152232]">
                    Recommended plan
                  </Badge>
                  {plan.popular ? (
                    <Badge variant="info" className="border-[#152232]">
                      Most popular for CAMs
                    </Badge>
                  ) : null}
                </div>
                <h3 className="text-[clamp(1.75rem,3vw,2.5rem)] leading-none font-black tracking-[-0.035em]">
                  {result.recommendation.shortLabel}
                  <span className="ml-1.5 text-base font-extrabold tracking-normal">
                    / month
                  </span>
                </h3>
                <p className="max-w-[50ch] text-sm font-bold leading-snug sm:text-[15px]">
                  {result.recommendation.reason}
                </p>
              </div>

              <div className="rounded-lg border-[3px] border-[#152232] bg-[#FFFDF9] px-4 py-3 text-right text-[#152232] bb-shadow-sm">
                <span className="block text-[11px] font-extrabold tracking-[0.06em] uppercase">
                  Net monthly ROI
                </span>
                <span className="text-2xl leading-none font-black tracking-[-0.03em] tabular-nums sm:text-3xl">
                  {result.monthlyNetSavings >= 0
                    ? `+${formatUsd(result.monthlyNetSavings)}`
                    : formatUsd(result.monthlyNetSavings)}
                </span>
                <span className="mt-1 block text-xs font-bold tabular-nums">
                  {result.roiMultiple > 0 && result.paybackDays !== null
                    ? `${result.roiMultiple}x return · ~${result.paybackDays}d payback`
                    : "Includes 14 days free"}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ul className="space-y-1.5 text-sm font-extrabold">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-[4px] border-2 border-[#152232] bg-[var(--bb-green)]">
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col justify-between rounded-lg border-[3px] border-[#152232] bg-[#FAF8F4] p-4 text-[#152232]">
                <div>
                  <p className="text-xs font-extrabold tracking-[0.05em] uppercase">
                    Annual billing option
                  </p>
                  <p className="mt-1 text-lg font-black tabular-nums">
                    {formatUsd(plan.annualPrice)}/year{!plan.selfServe ? "+" : ""}
                  </p>
                  <p className="text-xs font-bold">
                    2 months free · est.{" "}
                    {result.annualNetSavings >= 0
                      ? `${formatUsd(result.annualNetSavings)}/yr net savings`
                      : "custom portfolio savings"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {plan.selfServe ? (
                <Button asChild size="lg" variant="secondary" className="border-[#152232]">
                  <Link href="/signup" onClick={emitRoiCtaEvent}>
                    Start 14 days free on {plan.name}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button asChild size="lg" variant="secondary" className="border-[#152232]">
                  <a
                    href={`mailto:${SALES_EMAIL}?subject=HOA%20Bud%20Scale%20plan`}
                    onClick={emitRoiCtaEvent}
                  >
                    <Mail aria-hidden="true" />
                    Talk to us about Scale
                  </a>
                </Button>
              )}

              <Button asChild size="lg" variant="outline" className="border-[#152232] bg-[#FFFDF9] text-[#152232]">
                <Link href={plan.selfServe ? "/demo" : "/signup"} onClick={emitRoiCtaEvent}>
                  {plan.selfServe ? "Try live demo" : "Start 14 days free"}
                </Link>
              </Button>
            </div>
          </div>

          {/* Real plan comparison strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PLAN_ORDER.map((id) => {
              const tier = PLANS[id];
              const isRecommended = id === plan.id;
              return (
                <div
                  key={id}
                  className={cn(
                    "rounded-lg border-[3px] p-3 text-left transition-colors",
                    isRecommended
                      ? "border-[#152232] bg-[var(--bb-blue)] text-[#152232] bb-shadow-sm"
                      : "border-border bg-card text-card-foreground"
                  )}
                >
                  <p className="text-xs font-extrabold uppercase opacity-80">
                    {isRecommended ? "Best fit" : tier.name}
                  </p>
                  <p className="mt-0.5 text-base font-black tracking-[-0.02em]">
                    {formatPlanShortLabel(id)}
                  </p>
                  <p className="mt-1 text-xs font-bold opacity-85">
                    {tier.selfServe
                      ? `Up to ${tier.limits.communities} HOAs · ${tier.limits.seats} seats`
                      : "51+ HOAs · 30+ seats"}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
