import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarPlus,
  KeyRound,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAiProviderStatus } from "@/hooks/use-ai-provider-status";
import {
  useGenerateSocialPost,
  useSaveCalendarEntry,
  useSavePost,
} from "@/hooks/use-marketing";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import type { SocialPlatform, SocialPost } from "@/types/marketing";

// ---- Platform metadata ---------------------------------------------------

const PLATFORM_LIMITS: Record<SocialPlatform, number> = {
  twitter: 280,
  facebook: 63206,
  linkedin: 3000,
};

const PLATFORM_TOKEN: Record<SocialPlatform, string> = {
  twitter: "--mkt-platform-x",
  facebook: "--mkt-platform-facebook",
  linkedin: "--mkt-platform-linkedin",
};

const PLATFORM_TOKEN_SOFT: Record<SocialPlatform, string> = {
  twitter: "--mkt-platform-x-soft",
  facebook: "--mkt-platform-facebook-soft",
  linkedin: "--mkt-platform-linkedin-soft",
};

const PLATFORM_LABEL_KEY: Record<SocialPlatform, string> = {
  twitter: "marketing.generator.platform.twitter",
  facebook: "marketing.generator.platform.facebook",
  linkedin: "marketing.generator.platform.linkedin",
};

const ALL_PLATFORMS: SocialPlatform[] = ["twitter", "facebook", "linkedin"];

// ---- Weekly theme presets (Mon / Wed / Fri) ------------------------------

interface ThemePreset {
  key: string;
  labelKey: string;
  topic: string;
}

const THEME_PRESETS: ThemePreset[] = [
  {
    key: "monday",
    labelKey: "marketing.generator.preset.monday",
    topic:
      "SHA registration & insurance: how Kenyans can activate their Social Health Authority cover and what the SHIF, PHCF, and ECCIF funds pay for",
  },
  {
    key: "wednesday",
    labelKey: "marketing.generator.preset.wednesday",
    topic:
      "Telemedicine & Dr. Love: how phelp.ai's AI triage nurse helps members self-assess symptoms and book a remote doctor consult from home",
  },
  {
    key: "friday",
    labelKey: "marketing.generator.preset.friday",
    topic:
      "Emergency & ambulance: when to call 1199, how the SHA ECCIF fund covers evacuation, and what to do while waiting for the ambulance",
  },
];

// ---- Per-platform editable preview card -----------------------------------

interface PreviewCardProps {
  platform: SocialPlatform;
  content: string;
  onChange: (next: string) => void;
  onSave: () => void;
  saving: boolean;
  saved: boolean;
}

function PreviewCard({
  platform,
  content,
  onChange,
  onSave,
  saving,
  saved,
}: PreviewCardProps) {
  const t = useT();
  const limit = PLATFORM_LIMITS[platform];
  const count = content.length;
  const remaining = limit - count;
  const counterColor =
    remaining < 0
      ? "var(--mkt-counter-over)"
      : remaining < limit * 0.1
        ? "var(--mkt-counter-warn)"
        : "var(--mkt-counter-ok)";

  return (
    <Card
      data-ocid={`marketing.generator.preview.card.${platform}`}
      className="overflow-hidden border bg-card"
      style={{
        borderColor: "var(--mkt-preview-border)",
        background: "var(--mkt-preview)",
        color: "var(--mkt-preview-foreground)",
      }}
    >
      <CardHeader
        className="border-b py-3"
        style={{ background: `var(${PLATFORM_TOKEN_SOFT[platform]})` }}
      >
        <CardTitle
          className="flex items-center gap-2 text-sm font-semibold"
          style={{ color: `var(${PLATFORM_TOKEN[platform]})` }}
        >
          <span
            aria-hidden
            className="inline-block size-2.5 rounded-full"
            style={{ background: `var(${PLATFORM_TOKEN[platform]})` }}
          />
          {t(PLATFORM_LABEL_KEY[platform] as TranslationKey)}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        <Textarea
          data-ocid={`marketing.generator.preview.textarea.${platform}`}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          rows={6}
          className="resize-y bg-background text-sm leading-relaxed"
          aria-label={`${t(PLATFORM_LABEL_KEY[platform] as TranslationKey)} ${t("marketing.generator.preview")}`}
        />
        <div className="flex items-center justify-between gap-2">
          <output
            data-ocid={`marketing.generator.preview.counter.${platform}`}
            className="font-mono text-xs"
            style={{ color: counterColor }}
            aria-live="polite"
          >
            {count} / {limit} {t("marketing.generator.charcount")}
          </output>
          <Button
            type="button"
            size="sm"
            onClick={onSave}
            disabled={saving || saved || count === 0}
            data-ocid={`marketing.generator.preview.save_button.${platform}`}
            className="gap-1.5"
            style={{
              background: "var(--mkt-generate)",
              color: "var(--mkt-generate-foreground)",
            }}
          >
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <CalendarPlus className="size-3.5" />
            )}
            {saved ? "Saved" : t("marketing.generator.savetocalendar")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ---- Main GeneratorTab ---------------------------------------------------

export default function GeneratorTab() {
  const t = useT();
  const { data: aiStatus } = useAiProviderStatus();
  const generateMutation = useGenerateSocialPost();
  const savePostMutation = useSavePost();
  const saveCalendarMutation = useSaveCalendarEntry();

  const [topic, setTopic] = useState("");
  const [platforms, setPlatforms] = useState<SocialPlatform[]>(["twitter"]);
  const [previews, setPreviews] = useState<
    Partial<Record<SocialPlatform, string>>
  >({});
  const [savedPlatforms, setSavedPlatforms] = useState<Set<SocialPlatform>>(
    new Set(),
  );
  const [activePreset, setActivePreset] = useState<string | null>(null);

  // Clear previews whenever the topic or platform selection changes so the
  // UI never shows stale generated content for a different prompt.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional reset on topic/platform change
  useEffect(() => {
    setPreviews({});
    setSavedPlatforms(new Set());
  }, [topic, platforms]);

  const hasOpenAiKey = Boolean(aiStatus?.isAiConfigured);

  const togglePlatform = (p: SocialPlatform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p],
    );
  };

  const applyPreset = (preset: ThemePreset) => {
    setActivePreset(preset.key);
    setTopic(preset.topic);
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast.error("Enter a topic first");
      return;
    }
    if (platforms.length === 0) {
      toast.error("Select at least one platform");
      return;
    }
    if (!hasOpenAiKey) {
      return; // no-key banner is already shown; do not call the backend
    }

    setPreviews({});
    setSavedPlatforms(new Set());

    // The backend generateSocialPost returns a single SocialPost per call.
    // Fire one call per selected platform in parallel and collect results.
    const results = await Promise.allSettled(
      platforms.map((p) =>
        generateMutation.mutateAsync({ topic: topic.trim(), platform: p }),
      ),
    );

    const next: Partial<Record<SocialPlatform, string>> = {};
    let firstError: string | null = null;
    results.forEach((r, i) => {
      const p = platforms[i];
      if (r.status === "fulfilled") {
        next[p] = r.value.content;
      } else {
        firstError =
          (r.reason as Error)?.message ?? t("marketing.generator.error.openai");
      }
    });
    setPreviews(next);
    if (firstError) {
      toast.error(firstError);
    } else if (Object.keys(next).length > 0) {
      toast.success("Posts generated");
    }
  };

  const handleSaveToCalendar = async (platform: SocialPlatform) => {
    const content = previews[platform];
    if (!content) return;
    try {
      const now = Date.now();
      const post: SocialPost = {
        id: 0,
        topic: topic.trim(),
        platform,
        content,
        hashtags: [],
        status: "draft",
        createdAt: now,
        updatedAt: now,
      };
      const saved = await savePostMutation.mutateAsync(post);
      await saveCalendarMutation.mutateAsync({
        id: 0,
        postId: saved.id,
        scheduledDate: now,
        platform,
        status: "draft",
      });
      setSavedPlatforms((prev) => new Set(prev).add(platform));
      toast.success(
        `${t(PLATFORM_LABEL_KEY[platform] as TranslationKey)} saved to calendar`,
      );
    } catch (e) {
      toast.error((e as Error)?.message ?? "Save failed");
    }
  };

  const isGenerating = generateMutation.isPending;
  const isSavingFor = (p: SocialPlatform) =>
    savePostMutation.isPending &&
    saveCalendarMutation.isPending &&
    !savedPlatforms.has(p);

  return (
    <div className="space-y-6">
      {/* No-key error banner */}
      {!hasOpenAiKey && (
        <Card
          data-ocid="marketing.generator.error_state.nokey"
          className="border bg-card"
          style={{
            borderColor: "var(--mkt-counter-over)",
            background: "var(--mkt-preview)",
          }}
        >
          <CardContent className="flex items-start gap-3 p-4">
            <KeyRound
              className="mt-0.5 size-5 shrink-0"
              style={{ color: "var(--mkt-counter-over)" }}
            />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {t("marketing.generator.error.nokey")}
              </p>
              <Link
                to="/settings/ai"
                data-ocid="marketing.generator.error_state.nokey.link"
                className="inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline"
                style={{ color: "var(--mkt-generate)" }}
              >
                {t("marketing.aistatus.link.settings")}
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* OpenAI runtime error banner */}
      {generateMutation.isError && hasOpenAiKey && (
        <Card
          data-ocid="marketing.generator.error_state.openai"
          className="border bg-card"
          style={{
            borderColor: "var(--mkt-counter-over)",
            background: "var(--mkt-preview)",
          }}
        >
          <CardContent className="flex items-start gap-3 p-4">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0"
              style={{ color: "var(--mkt-counter-over)" }}
            />
            <p className="text-sm text-foreground">
              {t("marketing.generator.error.openai")}:{" "}
              <span className="font-mono text-xs">
                {(generateMutation.error as Error)?.message ?? "unknown error"}
              </span>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Prompt card — topic + platforms + presets + generate */}
      <Card
        data-ocid="marketing.generator.panel"
        className="border bg-card"
        style={{
          borderColor: "var(--mkt-prompt-border)",
          background: "var(--mkt-prompt)",
          color: "var(--mkt-prompt-foreground)",
        }}
      >
        <CardHeader
          className="border-b"
          style={{ background: "var(--mkt-pane-header)" }}
        >
          <CardTitle
            className="flex items-center gap-2 text-base font-semibold"
            style={{ color: "var(--mkt-pane-header-foreground)" }}
          >
            <Sparkles
              className="size-4"
              style={{ color: "var(--mkt-generate)" }}
            />
            {t("marketing.tab.generator")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 p-5">
          {/* Topic input */}
          <div className="space-y-1.5">
            <Label
              htmlFor="marketing-generator-topic"
              className="text-sm font-medium"
            >
              {t("marketing.generator.topic")}
            </Label>
            <Input
              id="marketing-generator-topic"
              data-ocid="marketing.generator.topic.input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., SHA Registration Guide"
              className="bg-background"
            />
          </div>

          {/* Weekly theme presets */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {t("marketing.generator.presets")}
            </Label>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((preset) => {
                const isActive = activePreset === preset.key;
                return (
                  <Button
                    key={preset.key}
                    type="button"
                    variant="outline"
                    size="sm"
                    data-ocid={`marketing.generator.preset.button.${preset.key}`}
                    onClick={() => applyPreset(preset)}
                    className="text-xs"
                    style={
                      isActive
                        ? {
                            background: "var(--mkt-theme-pill-active)",
                            color: "var(--mkt-theme-pill-active-foreground)",
                            borderColor: "var(--mkt-theme-pill-active)",
                          }
                        : {
                            background: "var(--mkt-theme-pill)",
                            color: "var(--mkt-theme-pill-foreground)",
                            borderColor: "var(--mkt-theme-pill)",
                          }
                    }
                  >
                    {t(preset.labelKey as TranslationKey)}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Platform checkboxes */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {t("marketing.generator.platforms")}
            </Label>
            <div className="flex flex-wrap gap-5">
              {ALL_PLATFORMS.map((p) => {
                const checked = platforms.includes(p);
                return (
                  <div key={p} className="flex items-center gap-2">
                    <Checkbox
                      id={`marketing-generator-platform-${p}`}
                      data-ocid={`marketing.generator.platform.checkbox.${p}`}
                      checked={checked}
                      onCheckedChange={() => togglePlatform(p)}
                      style={
                        checked
                          ? {
                              background: `var(${PLATFORM_TOKEN[p]})`,
                              borderColor: `var(${PLATFORM_TOKEN[p]})`,
                              color: `var(${PLATFORM_TOKEN[p]}-foreground)`,
                            }
                          : undefined
                      }
                    />
                    <Label
                      htmlFor={`marketing-generator-platform-${p}`}
                      className="cursor-pointer text-sm font-medium"
                      style={{ color: `var(${PLATFORM_TOKEN[p]})` }}
                    >
                      {t(PLATFORM_LABEL_KEY[p] as TranslationKey)}
                    </Label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Generate CTA */}
          <div className="flex items-center gap-3 pt-1">
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={
                isGenerating ||
                !topic.trim() ||
                platforms.length === 0 ||
                !hasOpenAiKey
              }
              data-ocid="marketing.generator.generate_button"
              className="gap-2"
              style={{
                background: "var(--mkt-generate)",
                color: "var(--mkt-generate-foreground)",
              }}
            >
              {isGenerating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {t("marketing.generator.generate")}
            </Button>
            {isGenerating && (
              <output
                data-ocid="marketing.generator.loading_state"
                className="text-sm text-muted-foreground"
                aria-live="polite"
              >
                Generating for {platforms.length} platform
                {platforms.length === 1 ? "" : "s"}…
              </output>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Generated preview cards */}
      {Object.keys(previews).length > 0 && (
        <div
          data-ocid="marketing.generator.preview.section"
          className="space-y-3"
        >
          <h2
            className="text-sm font-semibold uppercase tracking-wide text-muted-foreground"
            style={{ color: "var(--mkt-pane-header-foreground)" }}
          >
            {t("marketing.generator.preview")}
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {platforms.map((p) => (
              <PreviewCard
                key={p}
                platform={p}
                content={previews[p] ?? ""}
                onChange={(next) =>
                  setPreviews((prev) => ({ ...prev, [p]: next }))
                }
                onSave={() => handleSaveToCalendar(p)}
                saving={isSavingFor(p)}
                saved={savedPlatforms.has(p)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
