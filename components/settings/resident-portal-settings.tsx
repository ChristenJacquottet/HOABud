"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Link2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck
} from "lucide-react";
import { toast } from "sonner";
import { Bud } from "@/components/bud";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  DOCUMENT_TYPE_META,
  formatEffectiveDate,
  inferDocumentTypeFromFilename,
  isDocumentType
} from "@/lib/documents/doc-types";
import { cn } from "@/lib/utils";
import type { SettingsCommunity } from "./types";

const BRAND_COLOR_PRESETS = [
  { label: "Sky Blue", hex: "#4198CE", lightText: false },
  { label: "Leaf Green", hex: "#86B16C", lightText: false },
  { label: "Deep Blue", hex: "#1B6B93", lightText: true },
  { label: "Ink", hex: "#152232", lightText: true }
] as const;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SLUG_MIN_LENGTH = 3;
const SLUG_MAX_LENGTH = 64;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WELCOME_MAX_LENGTH = 500;
const PASSCODE_MAX_LENGTH = 64;
const SENSITIVE_DOC_NAME_RE =
  /\b(executive|closed\s+session|delinquen\w*|attorney|counsel|legal\s+memo|ledger|collections?|lien|foreclos\w*|violation|confidential|private|litigation|settlement)\b/i;

type PortalConfig = {
  propertyId: string;
  propertyName: string;
  enabled: boolean;
  slug: string | null;
  hasPasscode: boolean;
  brandColor: string;
  welcome: string | null;
  showBranding: boolean;
  canHideBranding: boolean;
  hostedUrl: string | null;
  embedSnippet: string | null;
};

type PortalDocument = {
  id: string;
  name: string;
  docType: string | null;
  effectiveDate: string | null;
  pageCount: number | null;
  publishedForResidents: boolean;
};

type PortalApiResponse = {
  portal: PortalConfig;
  documents: PortalDocument[];
};

type PortalFormState = {
  enabled: boolean;
  slug: string;
  passcode: string;
  clearPasscode: boolean;
  brandColor: string;
  welcome: string;
  showBranding: boolean;
};

function toFormState(portal: PortalConfig): PortalFormState {
  return {
    enabled: portal.enabled,
    slug: portal.slug ?? "",
    passcode: "",
    clearPasscode: false,
    brandColor: HEX_COLOR_RE.test(portal.brandColor) ? portal.brandColor.toUpperCase() : "#4198CE",
    welcome: portal.welcome ?? "",
    showBranding: portal.showBranding
  };
}

function normalizeSlugInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "");
}

function escapeHtmlAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function safePreviewHref(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function isSensitiveDocument(doc: PortalDocument): boolean {
  const docType = isDocumentType(doc.docType) ? doc.docType : inferDocumentTypeFromFilename(doc.name);
  if (docType === "minutes") return true;
  return SENSITIVE_DOC_NAME_RE.test(doc.name);
}

function getDocumentBadge(doc: PortalDocument) {
  const resolvedType = isDocumentType(doc.docType) ? doc.docType : inferDocumentTypeFromFilename(doc.name);
  if (!resolvedType) return null;
  return DOCUMENT_TYPE_META[resolvedType];
}

function isDarkColor(hex: string): boolean {
  if (!HEX_COLOR_RE.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

export function ResidentPortalSettings({
  communities,
  canManage
}: {
  communities: SettingsCommunity[];
  canManage: boolean;
}) {
  const activeCommunities = useMemo(
    () => communities.filter((community) => !community.archived),
    [communities]
  );

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(activeCommunities[0]?.id ?? "");
  const effectivePropertyId = activeCommunities.some((community) => community.id === selectedPropertyId)
    ? selectedPropertyId
    : (activeCommunities[0]?.id ?? "");

  const [portal, setPortal] = useState<PortalConfig | null>(null);
  const [documents, setDocuments] = useState<PortalDocument[]>([]);
  const [form, setForm] = useState<PortalFormState | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(effectivePropertyId));
  const [loadError, setLoadError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showPasscode, setShowPasscode] = useState(false);
  const [togglingDocIds, setTogglingDocIds] = useState<Record<string, boolean>>({});
  const [confirmPublishDoc, setConfirmPublishDoc] = useState<PortalDocument | null>(null);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  async function fetchPortal(propertyId: string) {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const seq = ++requestSeqRef.current;

    try {
      const response = await fetch(`/api/properties/${encodeURIComponent(propertyId)}/portal`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal
      });
      const payload = (await response.json().catch(() => ({}))) as Partial<PortalApiResponse> & {
        error?: string;
      };
      if (seq !== requestSeqRef.current) return;

      if (!response.ok || !payload.portal) {
        setPortal(null);
        setDocuments([]);
        setForm(null);
        setLoadError(payload.error ?? "Could not load resident portal settings right now.");
        setLoading(false);
        return;
      }

      setPortal(payload.portal);
      setDocuments(Array.isArray(payload.documents) ? payload.documents : []);
      setForm(toFormState(payload.portal));
      setSaveError(null);
      setLoadError(null);
      setShowPasscode(false);
      setLoading(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (seq !== requestSeqRef.current) return;
      setPortal(null);
      setDocuments([]);
      setForm(null);
      setLoadError("Network error while loading resident portal settings. Please try again.");
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!effectivePropertyId) return;
    const controller = new AbortController();
    abortControllerRef.current?.abort();
    abortControllerRef.current = controller;
    const seq = ++requestSeqRef.current;

    fetch(`/api/properties/${encodeURIComponent(effectivePropertyId)}/portal`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => ({}))) as Partial<PortalApiResponse> & {
          error?: string;
        };
        if (seq !== requestSeqRef.current) return;
        if (!response.ok || !payload.portal) {
          setPortal(null);
          setDocuments([]);
          setForm(null);
          setLoadError(payload.error ?? "Could not load resident portal settings right now.");
          setLoading(false);
          return;
        }
        setPortal(payload.portal);
        setDocuments(Array.isArray(payload.documents) ? payload.documents : []);
        setForm(toFormState(payload.portal));
        setSaveError(null);
        setLoadError(null);
        setShowPasscode(false);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (seq !== requestSeqRef.current) return;
        setPortal(null);
        setDocuments([]);
        setForm(null);
        setLoadError("Network error while loading resident portal settings. Please try again.");
        setLoading(false);
      });

    return () => {
      controller.abort();
      abortControllerRef.current?.abort();
    };
  }, [effectivePropertyId]);

  function handleCommunityChange(nextPropertyId: string) {
    if (nextPropertyId === effectivePropertyId || saving) return;
    setSelectedPropertyId(nextPropertyId);
    setConfirmPublishDoc(null);
    setPortal(null);
    setDocuments([]);
    setForm(null);
    setLoadError(null);
    setSaveError(null);
    setShowPasscode(false);
    setLoading(true);
  }

  function handleRetry() {
    if (!effectivePropertyId) return;
    setLoadError(null);
    setLoading(true);
    void fetchPortal(effectivePropertyId);
  }

  const normalizedSlug = form ? form.slug.trim().toLowerCase() : "";
  const normalizedColor = form ? form.brandColor.trim().toUpperCase() : "#4198CE";
  const slugValid =
    normalizedSlug.length === 0
      ? !(form?.enabled ?? false)
      : normalizedSlug.length >= SLUG_MIN_LENGTH &&
        normalizedSlug.length <= SLUG_MAX_LENGTH &&
        SLUG_RE.test(normalizedSlug);
  const colorValid = HEX_COLOR_RE.test(normalizedColor);
  const welcomeValid = (form?.welcome.length ?? 0) <= WELCOME_MAX_LENGTH;
  const passcodeValid =
    !form ||
    form.clearPasscode ||
    form.passcode.length === 0 ||
    (form.passcode.trim().length >= 4 && form.passcode.length <= PASSCODE_MAX_LENGTH);
  const formValid = slugValid && colorValid && welcomeValid && passcodeValid;

  const isDirty = Boolean(
    portal &&
      form &&
      (form.enabled !== portal.enabled ||
        normalizedSlug !== (portal.slug ?? "").toLowerCase() ||
        form.passcode.trim().length > 0 ||
        form.clearPasscode ||
        normalizedColor !== (HEX_COLOR_RE.test(portal.brandColor) ? portal.brandColor.toUpperCase() : "#4198CE") ||
        form.welcome !== (portal.welcome ?? "") ||
        (portal.canHideBranding && form.showBranding !== portal.showBranding))
  );

  const shareUrlDirty = Boolean(
    portal &&
      form &&
      (normalizedSlug !== (portal.slug ?? "").toLowerCase() ||
        normalizedColor !== (HEX_COLOR_RE.test(portal.brandColor) ? portal.brandColor.toUpperCase() : "#4198CE") ||
        (portal.canHideBranding && form.showBranding !== portal.showBranding))
  );

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!canManage || !portal || !form || !isDirty || !formValid || saving) return;

    setSaving(true);
    setSaveError(null);

    const body: {
      enabled?: boolean;
      slug?: string;
      passcode?: string;
      clearPasscode?: boolean;
      brandColor?: string;
      welcome?: string;
      showBranding?: boolean;
    } = {};

    if (form.enabled !== portal.enabled) body.enabled = form.enabled;
    if (normalizedSlug !== (portal.slug ?? "").toLowerCase()) body.slug = normalizedSlug;
    if (form.clearPasscode) {
      body.clearPasscode = true;
    } else if (form.passcode.trim().length > 0) {
      body.passcode = form.passcode.trim();
    }
    const savedColor = HEX_COLOR_RE.test(portal.brandColor) ? portal.brandColor.toUpperCase() : "#4198CE";
    if (normalizedColor !== savedColor) body.brandColor = normalizedColor;
    if (form.welcome !== (portal.welcome ?? "")) body.welcome = form.welcome;
    if (portal.canHideBranding && form.showBranding !== portal.showBranding) {
      body.showBranding = form.showBranding;
    }

    try {
      const response = await fetch(`/api/properties/${encodeURIComponent(portal.propertyId)}/portal`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = (await response.json().catch(() => ({}))) as Partial<PortalApiResponse> & {
        error?: string;
      };
      if (!response.ok || !payload.portal) {
        const message = payload.error ?? "Could not save resident portal settings.";
        setSaveError(message);
        toast.error(message);
        setSaving(false);
        return;
      }

      setPortal(payload.portal);
      if (Array.isArray(payload.documents)) {
        setDocuments(payload.documents);
      }
      setForm(toFormState(payload.portal));
      setShowPasscode(false);
      setSaveError(null);
      toast.success("Resident portal settings saved.");
    } catch {
      const message = "Network error while saving resident portal settings. Please try again.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function applyDocumentVisibility(doc: PortalDocument, nextPublished: boolean) {
    if (!canManage || togglingDocIds[doc.id]) return;

    setTogglingDocIds((current) => ({ ...current, [doc.id]: true }));
    try {
      const response = await fetch(`/api/documents/${encodeURIComponent(doc.id)}/resident-visibility`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publishedForResidents: nextPublished })
      });
      const payload = (await response.json().catch(() => ({}))) as {
        id?: string;
        publishedForResidents?: boolean;
        error?: string;
      };

      if (!response.ok || typeof payload.publishedForResidents !== "boolean") {
        toast.error(payload.error ?? `Could not update visibility for ${doc.name}.`);
        return;
      }

      setDocuments((current) =>
        current.map((item) =>
          item.id === doc.id ? { ...item, publishedForResidents: payload.publishedForResidents as boolean } : item
        )
      );
      toast.success(
        payload.publishedForResidents
          ? `"${doc.name}" is now published for residents.`
          : `"${doc.name}" is now board-only.`
      );
    } catch {
      toast.error(`Network error updating "${doc.name}". Please try again.`);
    } finally {
      setTogglingDocIds((current) => {
        const next = { ...current };
        delete next[doc.id];
        return next;
      });
    }
  }

  function handleDocumentToggle(doc: PortalDocument) {
    const nextPublished = !doc.publishedForResidents;
    if (nextPublished && isSensitiveDocument(doc)) {
      setConfirmPublishDoc(doc);
      return;
    }
    void applyDocumentVisibility(doc, nextPublished);
  }

  if (!activeCommunities.length) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-10 text-center">
          <div className="mb-3 w-24">
            <Bud mood="wave" className="w-full" />
          </div>
          <h3 className="text-lg font-black">No active communities yet</h3>
          <p className="mt-1 max-w-[44ch] text-sm text-muted-foreground">
            Create an active community in Settings &rarr; Communities and upload its governing documents before turning
            on a Resident Q&amp;A Portal.
          </p>
        </CardContent>
      </Card>
    );
  }

  const publishedCount = documents.filter((doc) => doc.publishedForResidents).length;
  const savedHostedUrl =
    portal?.hostedUrl?.trim() || (portal?.slug ? `https://hoabud.com/c/${portal.slug}` : "");
  const fallbackEmbedUrl = savedHostedUrl
    ? savedHostedUrl.includes("?")
      ? savedHostedUrl.includes("embed=1")
        ? savedHostedUrl
        : `${savedHostedUrl}&embed=1`
      : `${savedHostedUrl}?embed=1`
    : "";
  const savedEmbedSnippet =
    portal?.embedSnippet?.trim() ||
    (fallbackEmbedUrl
      ? `<iframe src="${escapeHtmlAttribute(fallbackEmbedUrl)}" title="${escapeHtmlAttribute(`${portal?.propertyName ?? "HOA"} Resident Q&A`)}" width="100%" height="680" style="border:0;border-radius:8px;" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : "");
  const previewHref = savedHostedUrl ? safePreviewHref(savedHostedUrl) : null;
  const activeColorHex = form && colorValid ? normalizedColor : "#4198CE";

  return (
    <div className="flex flex-col gap-5">
      {/* Community selector (shown when multiple active communities exist) */}
      {activeCommunities.length > 1 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-[22px]">Select community</CardTitle>
            <CardDescription>
              Each community has its own resident link, embed snippet, passcode, and published document list.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid max-w-md gap-1.5">
              <Label htmlFor="portal-community-select">Active community</Label>
              <Select value={effectivePropertyId} onValueChange={handleCommunityChange} disabled={saving}>
                <SelectTrigger id="portal-community-select" className="w-full">
                  <SelectValue placeholder="Choose a community" />
                </SelectTrigger>
                <SelectContent align="start">
                  {activeCommunities.map((community) => (
                    <SelectItem key={community.id} value={community.id}>
                      {community.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {loading ? <ResidentPortalLoadingCard /> : null}

      {!loading && loadError ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-[22px]">Could not load resident portal</CardTitle>
            <CardDescription>{loadError}</CardDescription>
            <CardAction>
              <Button type="button" variant="outline" size="sm" onClick={handleRetry}>
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            </CardAction>
          </CardHeader>
        </Card>
      ) : null}

      {!loading && !loadError && portal && form ? (
        <>
          {/* Configuration card */}
          <Card>
            <form onSubmit={handleSave} className="contents">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2.5">
                  <CardTitle className="text-[22px]">Resident Q&amp;A Portal</CardTitle>
                  <Badge variant={portal.enabled ? "default" : "outline"}>
                    <span
                      className={cn(
                        "size-[7px] rounded-full",
                        portal.enabled ? "bg-[#152232]" : "bg-muted-foreground"
                      )}
                      aria-hidden="true"
                    />
                    {portal.enabled ? "Live" : "Off"}
                  </Badge>
                </div>
                <CardDescription>
                  Give residents of <strong>{portal.propertyName}</strong> a citation-locked Q&amp;A page backed only by
                  the documents you explicitly publish below.
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-5">
                {/* Enable switch */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-[3px] border-border bg-secondary px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <Label htmlFor="portal-enabled-switch" className="cursor-pointer text-base font-black">
                      Enable Resident Q&amp;A Portal
                    </Label>
                    <p className="mt-1 text-sm text-muted-foreground">
                      When turned on, anyone with the link (and passcode, if set) can ask questions against your
                      published documents.
                    </p>
                  </div>
                  <PortalSwitch
                    id="portal-enabled-switch"
                    checked={form.enabled}
                    disabled={!canManage || saving}
                    label="Enable Resident Q&A Portal"
                    onCheckedChange={(next) => setForm((current) => (current ? { ...current, enabled: next } : current))}
                  />
                </div>

                {/* Public URL slug */}
                <div className="grid max-w-2xl gap-1.5">
                  <Label htmlFor="portal-slug">Public URL slug</Label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                    <span className="inline-flex h-12 shrink-0 items-center rounded-lg border-[3px] border-border bg-secondary px-3.5 font-mono text-sm font-bold text-foreground">
                      https://hoabud.com/c/
                    </span>
                    <Input
                      id="portal-slug"
                      value={form.slug}
                      onChange={(event) => {
                        const value = normalizeSlugInput(event.target.value);
                        setForm((current) => (current ? { ...current, slug: value } : current));
                      }}
                      placeholder="magnolia-creek-hoa"
                      maxLength={64}
                      disabled={!canManage || saving}
                      autoComplete="off"
                      spellCheck={false}
                      aria-invalid={!slugValid ? true : undefined}
                      className="font-mono"
                    />
                  </div>
                  {!slugValid ? (
                    <p className="text-sm font-bold text-foreground" role="alert">
                      {normalizedSlug.length === 0
                        ? "Choose a URL slug before enabling the Resident Q&A Portal."
                        : "Use 3–64 lowercase letters, numbers, or single hyphens (cannot start or end with a hyphen)."}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Lowercase letters, numbers, and hyphens only. Preview:{" "}
                      <span className="font-mono font-bold text-foreground">
                        https://hoabud.com/c/{normalizedSlug || "your-community"}
                      </span>
                    </p>
                  )}
                </div>

                {/* Optional passcode */}
                <div className="grid max-w-2xl gap-2 rounded-lg border-[3px] border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock className="size-4 text-foreground" aria-hidden="true" />
                      <Label htmlFor="portal-passcode">Optional community passcode</Label>
                    </div>
                    {portal.hasPasscode && !form.clearPasscode ? (
                      <Badge variant="default">
                        <ShieldCheck aria-hidden="true" />
                        Passcode set
                      </Badge>
                    ) : form.clearPasscode ? (
                      <Badge variant="secondary">Will clear on save</Badge>
                    ) : (
                      <Badge variant="outline">No passcode</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Add a shared passcode to keep casual visitors out of your resident link. This is a convenience gate
                    — never publish private board documents even when a passcode is set.
                  </p>

                  {form.clearPasscode ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-3.5 py-2.5 text-sm font-bold text-[#152232]">
                      <span>The current passcode will be removed when you save.</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={!canManage || saving}
                        onClick={() =>
                          setForm((current) => (current ? { ...current, clearPasscode: false } : current))
                        }
                      >
                        Keep passcode
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="relative flex-1">
                        <Input
                          id="portal-passcode"
                          type={showPasscode ? "text" : "password"}
                          value={form.passcode}
                          onChange={(event) =>
                            setForm((current) =>
                              current ? { ...current, passcode: event.target.value, clearPasscode: false } : current
                            )
                          }
                          placeholder={
                            portal.hasPasscode ? "Enter a new passcode to replace" : "Leave blank for open link"
                          }
                          maxLength={PASSCODE_MAX_LENGTH}
                          disabled={!canManage || saving}
                          autoComplete="new-password"
                          aria-invalid={!passcodeValid ? true : undefined}
                          className="pr-12"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode((prev) => !prev)}
                          aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                          className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[6px] text-foreground hover:bg-muted focus-visible:outline-[3px] focus-visible:outline-offset-0 focus-visible:outline-ring"
                        >
                          {showPasscode ? (
                            <EyeOff className="size-4" aria-hidden="true" />
                          ) : (
                            <Eye className="size-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {portal.hasPasscode ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!canManage || saving}
                          onClick={() =>
                            setForm((current) =>
                              current ? { ...current, passcode: "", clearPasscode: true } : current
                            )
                          }
                        >
                          Clear passcode
                        </Button>
                      ) : null}
                    </div>
                  )}

                  {!passcodeValid ? (
                    <p className="text-sm font-bold text-foreground" role="alert">
                      Use 4–64 characters for a passcode, or leave it blank.
                    </p>
                  ) : null}
                </div>

                {/* Accent color */}
                <div className="grid max-w-2xl gap-2.5">
                  <Label htmlFor="portal-brand-color">Accent color</Label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {BRAND_COLOR_PRESETS.map((preset) => {
                      const selected = normalizedColor === preset.hex.toUpperCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          disabled={!canManage || saving}
                          aria-pressed={selected}
                          onClick={() =>
                            setForm((current) => (current ? { ...current, brandColor: preset.hex } : current))
                          }
                          className={cn(
                            "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-[3px] border-border bg-card px-3 text-sm font-extrabold text-card-foreground bb-press-sm disabled:cursor-not-allowed disabled:opacity-45",
                            selected
                              ? "translate-x-[3px] translate-y-[3px] bg-[var(--bb-yellow)] text-[#152232] shadow-none"
                              : "bb-shadow-sm"
                          )}
                        >
                          <span
                            className="inline-flex size-5 items-center justify-center rounded-[5px] border-2 border-[#152232]"
                            style={{ backgroundColor: preset.hex }}
                            aria-hidden="true"
                          >
                            {selected ? (
                              <Check className={cn("size-3.5 stroke-[3]", preset.lightText ? "text-[#FAF8F4]" : "text-[#152232]")} />
                            ) : null}
                          </span>
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label
                      htmlFor="portal-brand-color-picker"
                      className="relative inline-flex h-12 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-[3px] border-border bb-shadow-sm"
                      style={{ backgroundColor: activeColorHex }}
                      title="Pick custom accent color"
                    >
                      <input
                        id="portal-brand-color-picker"
                        type="color"
                        aria-label="Pick custom accent color"
                        value={activeColorHex}
                        disabled={!canManage || saving}
                        onChange={(event) =>
                          setForm((current) =>
                            current ? { ...current, brandColor: event.target.value.toUpperCase() } : current
                          )
                        }
                        className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                      />
                      <span
                        className={cn(
                          "pointer-events-none text-[11px] font-black uppercase",
                          isDarkColor(activeColorHex) ? "text-[#FAF8F4]" : "text-[#152232]"
                        )}
                      >
                        Hex
                      </span>
                    </label>
                    <Input
                      id="portal-brand-color"
                      value={form.brandColor}
                      onChange={(event) => {
                        const raw = event.target.value.toUpperCase();
                        setForm((current) => (current ? { ...current, brandColor: raw } : current));
                      }}
                      placeholder="#4198CE"
                      maxLength={7}
                      disabled={!canManage || saving}
                      autoComplete="off"
                      spellCheck={false}
                      aria-invalid={!colorValid ? true : undefined}
                      className="w-36 font-mono uppercase"
                    />
                    <span className="text-sm text-muted-foreground">Custom hex color (#RRGGBB)</span>
                  </div>
                  {!colorValid ? (
                    <p className="text-sm font-bold text-foreground" role="alert">
                      Enter a valid 6-digit hex color like #4198CE.
                    </p>
                  ) : null}
                </div>

                {/* Welcome message */}
                <div className="grid max-w-2xl gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor="portal-welcome">Welcome message</Label>
                    <span className="text-xs font-bold tabular-nums text-muted-foreground">
                      {form.welcome.length} / {WELCOME_MAX_LENGTH}
                    </span>
                  </div>
                  <Textarea
                    id="portal-welcome"
                    value={form.welcome}
                    onChange={(event) =>
                      setForm((current) => (current ? { ...current, welcome: event.target.value } : current))
                    }
                    placeholder="Ask a question about our published CC&Rs, bylaws, or community rules. Every answer cites the exact page."
                    maxLength={WELCOME_MAX_LENGTH}
                    disabled={!canManage || saving}
                    aria-invalid={!welcomeValid ? true : undefined}
                    className="min-h-24"
                  />
                  <p className="text-sm text-muted-foreground">
                    Shown at the top of your resident Q&amp;A page and embed widget.
                  </p>
                </div>

                {/* Branding badge option */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-[3px] border-border bg-background px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Label
                        htmlFor={portal.canHideBranding ? "portal-show-branding-switch" : undefined}
                        className={cn(portal.canHideBranding && "cursor-pointer")}
                      >
                        Show &ldquo;Powered by HOA Bud&rdquo; badge
                      </Label>
                      {!portal.canHideBranding ? <Badge variant="outline">Included on current plan</Badge> : null}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {portal.canHideBranding
                        ? "Toggle the small HOA Bud attribution badge in the portal footer."
                        : "Attribution appears in the resident portal footer. Upgrade to hide branding."}
                    </p>
                  </div>
                  {portal.canHideBranding ? (
                    <PortalSwitch
                      id="portal-show-branding-switch"
                      checked={form.showBranding}
                      disabled={!canManage || saving}
                      label='Show "Powered by HOA Bud" badge'
                      onCheckedChange={(next) =>
                        setForm((current) => (current ? { ...current, showBranding: next } : current))
                      }
                    />
                  ) : (
                    <Badge variant="info">
                      <span className="size-[7px] rounded-full bg-[#152232]" aria-hidden="true" />
                      Shown
                    </Badge>
                  )}
                </div>

                {saveError ? (
                  <div
                    role="alert"
                    className="rounded-lg border-[3px] border-border bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground"
                  >
                    {saveError}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button type="submit" size="sm" disabled={!canManage || !isDirty || !formValid || saving}>
                    {saving ? "Saving…" : "Save portal settings"}
                  </Button>
                  {isDirty ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() => {
                        setForm(toFormState(portal));
                        setSaveError(null);
                        setShowPasscode(false);
                      }}
                    >
                      Cancel
                    </Button>
                  ) : null}
                  {!canManage ? (
                    <span className="text-sm font-bold text-muted-foreground">
                      Only workspace owners and admins can edit portal settings.
                    </span>
                  ) : isDirty ? (
                    <span className="text-sm font-bold text-muted-foreground">Unsaved changes</span>
                  ) : null}
                </div>
              </CardContent>
            </form>
          </Card>

          {/* Shareable Link & 1-Line Embed boxes when enabled */}
          {portal.enabled && savedHostedUrl ? (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Globe className="size-5 text-foreground" aria-hidden="true" />
                  <CardTitle className="text-[22px]">Share &amp; embed</CardTitle>
                </div>
                <CardDescription>
                  Send residents directly to your hosted page or paste the 1-line iframe onto your HOA website.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {shareUrlDirty ? (
                  <div className="rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-4 py-2.5 text-sm font-bold text-[#152232]">
                    You have unsaved portal changes. Save above to update the live link and embed code below.
                  </div>
                ) : null}

                <CopyBox
                  icon={<Link2 className="size-4" aria-hidden="true" />}
                  title="Shareable Resident Link"
                  description="Works everywhere — email signatures, newsletters, QR codes, PayHOA, TownSq, and HOA Express links."
                  value={savedHostedUrl}
                  copyLabel="Copy link"
                  successMessage="Resident portal link copied."
                  extraAction={
                    previewHref ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={previewHref} target="_blank" rel="noopener noreferrer">
                          <ExternalLink aria-hidden="true" />
                          Open preview
                        </a>
                      </Button>
                    ) : null
                  }
                />

                <CopyBox
                  icon={<Code2 className="size-4" aria-hidden="true" />}
                  title="1-Line Website Embed (<iframe>)"
                  description="Ready for WordPress, Squarespace, Wix, or EasyHOA. Paste into an HTML or Embed block."
                  value={savedEmbedSnippet}
                  copyLabel="Copy embed code"
                  successMessage="Embed iframe code copied."
                  code
                />
              </CardContent>
            </Card>
          ) : null}

          {/* Documents Published for Residents */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2.5">
                <CardTitle className="text-[22px]">Documents Published for Residents</CardTitle>
                <Badge variant={publishedCount > 0 ? "default" : "outline"}>
                  <span
                    className={cn(
                      "size-[7px] rounded-full",
                      publishedCount > 0 ? "bg-[#152232]" : "bg-muted-foreground"
                    )}
                    aria-hidden="true"
                  />
                  {publishedCount} of {documents.length} published
                </Badge>
              </div>
              <CardDescription>
                Every uploaded ready PDF defaults to <strong>Board-only / Private</strong>. Toggle individual documents
                below to expose them in the Resident Q&amp;A Portal.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {/* Prominent Yellow Bold Buddy Safety Callout */}
              <div
                role="note"
                className="flex items-start gap-3 rounded-lg border-[3px] border-border bg-[var(--bb-yellow)] px-4 py-3.5 text-[#152232] bb-shadow-sm"
              >
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#152232]" aria-hidden="true" />
                <p className="text-sm leading-snug font-extrabold">
                  Only publish governing documents meant for residents (CC&amp;Rs, Bylaws, Rules, Amendments). Never
                  publish executive-session minutes, delinquency ledgers, or attorney memos.
                </p>
              </div>

              {portal.enabled && documents.length > 0 && publishedCount === 0 ? (
                <div className="flex items-start gap-2.5 rounded-lg border-[3px] border-border bg-secondary px-4 py-3 text-sm font-bold text-foreground">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Your portal is enabled, but no documents are published yet. Residents will not receive answers until
                    you publish at least one document below.
                  </span>
                </div>
              ) : null}

              {documents.length === 0 ? (
                <div className="flex flex-col items-center rounded-lg border-[3px] border-dashed border-border px-6 py-9 text-center">
                  <FileText className="mb-2 size-7 text-muted-foreground" aria-hidden="true" />
                  <p className="text-base font-black">No ready documents yet</p>
                  <p className="mt-1 max-w-[44ch] text-sm text-muted-foreground">
                    Upload and finish processing PDFs for {portal.propertyName} before publishing them for residents.
                  </p>
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/documents">Go to Documents</Link>
                  </Button>
                </div>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {documents.map((doc) => {
                    const typeMeta = getDocumentBadge(doc);
                    const effectiveDate = formatEffectiveDate(doc.effectiveDate);
                    const sensitive = isSensitiveDocument(doc);
                    const busy = Boolean(togglingDocIds[doc.id]);

                    return (
                      <li
                        key={doc.id}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-3 rounded-lg border-[3px] border-border px-4 py-3.5 transition-colors",
                          doc.publishedForResidents ? "bg-[var(--bb-green)]/18" : "bg-background"
                        )}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[6px] border-2 border-border bg-card text-foreground">
                            <FileText className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-[15px] font-extrabold text-foreground">{doc.name}</span>
                              {typeMeta ? (
                                <Badge variant="outline" className={typeMeta.badgeClassName}>
                                  {typeMeta.shortLabel}
                                </Badge>
                              ) : null}
                              {sensitive && !doc.publishedForResidents ? (
                                <Badge variant="secondary">
                                  <AlertTriangle aria-hidden="true" />
                                  Review carefully
                                </Badge>
                              ) : null}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold text-muted-foreground">
                              <span>
                                {doc.publishedForResidents ? "Published for residents" : "Board-only / Private"}
                              </span>
                              {effectiveDate ? (
                                <>
                                  <span aria-hidden="true">&middot;</span>
                                  <span>Effective {effectiveDate}</span>
                                </>
                              ) : null}
                              {typeof doc.pageCount === "number" && doc.pageCount > 0 ? (
                                <>
                                  <span aria-hidden="true">&middot;</span>
                                  <span className="tabular-nums">
                                    {doc.pageCount} {doc.pageCount === 1 ? "page" : "pages"}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <Badge variant={doc.publishedForResidents ? "default" : "outline"}>
                            {doc.publishedForResidents ? "Published" : "Board-only"}
                          </Badge>
                          <PortalSwitch
                            id={`doc-visibility-${doc.id}`}
                            checked={doc.publishedForResidents}
                            disabled={!canManage || busy}
                            label={`Publish ${doc.name} for residents`}
                            onCheckedChange={() => handleDocumentToggle(doc)}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Extra confirmation when publishing potentially board-sensitive files */}
          <AlertDialog
            open={confirmPublishDoc !== null}
            onOpenChange={(open) => !open && setConfirmPublishDoc(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Publish &ldquo;{confirmPublishDoc?.name}&rdquo; for residents?</AlertDialogTitle>
                <AlertDialogDescription>
                  This document looks like board minutes or a sensitive record. Only publish it if it contains zero
                  executive-session discussions, delinquency balances, homeowner PII, or attorney memos.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep board-only</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    if (!confirmPublishDoc) return;
                    const doc = confirmPublishDoc;
                    setConfirmPublishDoc(null);
                    void applyDocumentVisibility(doc, true);
                  }}
                >
                  Yes, publish for residents
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}

function PortalSwitch({
  id,
  checked,
  disabled,
  label,
  onCheckedChange
}: {
  id: string;
  checked: boolean;
  disabled?: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-[3px] border-border p-0.5 transition-colors focus-visible:outline-[3px] focus-visible:outline-offset-[2px] focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45",
        checked ? "bg-[var(--bb-green)]" : "bg-muted"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "block size-5 rounded-full border-2 border-[#152232] bg-[#FFFDF9] transition-transform",
          checked ? "translate-x-6" : "translate-x-0"
        )}
      />
    </button>
  );
}

function CopyBox({
  icon,
  title,
  description,
  value,
  copyLabel,
  successMessage,
  extraAction,
  code = false
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  value: string;
  copyLabel: string;
  successMessage: string;
  extraAction?: React.ReactNode;
  code?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(successMessage);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border-[3px] border-border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[15px] font-black text-foreground">
            {icon}
            <span>{title}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => void copy()}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? "Copied" : copyLabel}
          </Button>
          {extraAction}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border-[3px] border-border bg-card px-3.5 py-2.5">
        <code
          className={cn(
            "block font-mono text-[13px] font-bold text-foreground",
            code ? "whitespace-nowrap" : "break-all"
          )}
        >
          {value}
        </code>
      </div>
    </div>
  );
}

function ResidentPortalLoadingCard() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Skeleton className="h-20 w-full rounded-lg border-[3px] border-border/20" />
        <Skeleton className="h-14 w-full max-w-xl rounded-lg" />
        <Skeleton className="h-28 w-full max-w-xl rounded-lg" />
        <Skeleton className="h-12 w-40 rounded-lg" />
      </CardContent>
    </Card>
  );
}
