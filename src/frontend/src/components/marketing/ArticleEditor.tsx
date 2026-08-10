import { ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateArticle,
  usePublishArticle,
  useUnpublishArticle,
  useUpdateArticle,
} from "@/hooks/use-blog-admin";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import type { BilingualText, MarketingArticle } from "@/types/marketing";

// ---- Category metadata ---------------------------------------------------

const ARTICLE_CATEGORIES = [
  "hospitalEmergency",
  "shaFunding",
  "telemedicineTriage",
  "pharmacyDiagnostics",
  "patientGuide",
] as const;

const CATEGORY_LABEL_KEY: Record<string, string> = {
  hospitalEmergency: "marketing.blog.category.hospitalEmergency",
  shaFunding: "marketing.blog.category.shaFunding",
  telemedicineTriage: "marketing.blog.category.telemedicineTriage",
  pharmacyDiagnostics: "marketing.blog.category.pharmacyDiagnostics",
  patientGuide: "marketing.blog.category.patientGuide",
};

// ---- Helpers --------------------------------------------------------------

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link", "blockquote"],
    ["clean"],
  ],
};

const QUILL_FORMATS = [
  "header",
  "bold",
  "italic",
  "underline",
  "strike",
  "list",
  "bullet",
  "link",
  "blockquote",
];

// ---- Component ------------------------------------------------------------

interface ArticleEditorProps {
  article: MarketingArticle | null;
  onClose: () => void;
}

type Lang = "en" | "sw";

export default function ArticleEditor({
  article,
  onClose,
}: ArticleEditorProps) {
  const t = useT();
  const createArticle = useCreateArticle();
  const updateArticle = useUpdateArticle();
  const publishArticle = usePublishArticle();
  const unpublishArticle = useUnpublishArticle();

  const isExisting = !!article;

  const [lang, setLang] = useState<Lang>("en");
  const [title, setTitle] = useState<BilingualText>({ en: "", sw: "" });
  const [summary, setSummary] = useState<BilingualText>({ en: "", sw: "" });
  const [body, setBody] = useState<BilingualText>({ en: "", sw: "" });
  const [category, setCategory] = useState<string>(
    ARTICLE_CATEGORIES[0] as string,
  );
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [isPublished, setIsPublished] = useState(false);

  // Hydrate from existing article
  useEffect(() => {
    if (article) {
      setTitle(article.title);
      setSummary(article.summary);
      setBody(article.body);
      setCategory(article.category);
      setSlug(article.slug);
      setSlugTouched(true);
      setIsPublished(article.isPublished);
    } else {
      setTitle({ en: "", sw: "" });
      setSummary({ en: "", sw: "" });
      setBody({ en: "", sw: "" });
      setCategory(ARTICLE_CATEGORIES[0] as string);
      setSlug("");
      setSlugTouched(false);
      setIsPublished(false);
    }
  }, [article]);

  // Auto-slug from EN title unless manually edited
  useEffect(() => {
    if (!slugTouched && title.en) {
      setSlug(slugify(title.en));
    }
  }, [title.en, slugTouched]);

  const slugConflict = useMemo(() => {
    // Cannot detect cross-article conflicts without list; rely on backend rejection.
    return false;
  }, []);

  const canSave =
    title.en.trim() !== "" &&
    summary.en.trim() !== "" &&
    body.en.trim() !== "" &&
    slug.trim() !== "" &&
    !createArticle.isPending &&
    !updateArticle.isPending;

  function buildArticle(): MarketingArticle {
    return {
      id: article?.id ?? 0,
      slug: slug.trim(),
      title: { en: title.en.trim(), sw: title.sw.trim() },
      summary: { en: summary.en.trim(), sw: summary.sw.trim() },
      body: { en: body.en, sw: body.sw },
      category,
      faqItems: article?.faqItems ?? [],
      relatedSlugs: article?.relatedSlugs ?? [],
      isPublished,
      createdAt: article?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    };
  }

  function handleSave() {
    if (!canSave) return;
    const payload = buildArticle();
    if (isExisting) {
      updateArticle.mutate(payload, {
        onSuccess: () => {
          toast.success(t("marketing.blog.editor.saved"));
        },
        onError: (err) => {
          toast.error(t("marketing.blog.editor.save_failed"), {
            description: err.message,
          });
        },
      });
    } else {
      createArticle.mutate(payload, {
        onSuccess: () => {
          toast.success(t("marketing.blog.editor.saved"));
        },
        onError: (err) => {
          toast.error(t("marketing.blog.editor.save_failed"), {
            description: err.message,
          });
        },
      });
    }
  }

  function handlePublishToggle() {
    if (!article) return;
    if (article.isPublished) {
      unpublishArticle.mutate(article.id, {
        onSuccess: () => {
          setIsPublished(false);
          toast.success(t("marketing.blog.editor.unpublished"));
        },
        onError: (err) => {
          toast.error(t("marketing.blog.editor.publish_failed"), {
            description: err.message,
          });
        },
      });
    } else {
      publishArticle.mutate(article.id, {
        onSuccess: () => {
          setIsPublished(true);
          toast.success(t("marketing.blog.editor.published"));
        },
        onError: (err) => {
          toast.error(t("marketing.blog.editor.publish_failed"), {
            description: err.message,
          });
        },
      });
    }
  }

  const saving = createArticle.isPending || updateArticle.isPending;
  const publishing = publishArticle.isPending || unpublishArticle.isPending;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            style={{ color: "var(--mkt-blog-editor-foreground)" }}
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            {t("marketing.blog.editor.cancel")}
          </Button>
          <h2
            className="text-xl font-semibold"
            style={{ color: "var(--mkt-heading, var(--primary))" }}
          >
            {isExisting
              ? t("marketing.blog.editor.edit")
              : t("marketing.blog.editor.new")}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {isExisting && (
            <Button
              variant="outline"
              onClick={handlePublishToggle}
              disabled={publishing}
              style={{
                borderColor: "var(--primary)",
                color: "var(--primary)",
              }}
            >
              {publishing && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {article?.isPublished
                ? t("marketing.blog.editor.unpublish_btn")
                : t("marketing.blog.editor.publish_btn")}
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={!canSave}
            style={{
              backgroundColor: "var(--mkt-blog-toolbar-active)",
              color: "var(--mkt-blog-toolbar-active-foreground)",
            }}
          >
            {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            {t("marketing.blog.editor.save")}
          </Button>
        </div>
      </div>

      {/* Language toggle */}
      <div
        className="inline-flex rounded-md border p-1"
        style={{
          backgroundColor: "var(--mkt-lang-toggle)",
          borderColor: "var(--mkt-blog-editor-border)",
        }}
      >
        {(["en", "sw"] as Lang[]).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            className="rounded px-4 py-1.5 text-sm font-medium transition-colors"
            style={
              lang === l
                ? {
                    backgroundColor: "var(--mkt-lang-toggle-active)",
                    color: "var(--mkt-lang-toggle-active-foreground)",
                  }
                : {
                    color: "var(--mkt-lang-toggle-foreground)",
                  }
            }
          >
            {l === "en"
              ? t("marketing.blog.editor.lang.en")
              : t("marketing.blog.editor.lang.sw")}
          </button>
        ))}
      </div>

      {/* Title + Slug + Category */}
      <Card
        className="space-y-4 p-4"
        style={{
          backgroundColor: "var(--mkt-blog-editor)",
          borderColor: "var(--mkt-blog-editor-border)",
        }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label
              htmlFor="art-title"
              style={{ color: "var(--mkt-blog-editor-foreground)" }}
            >
              {t("marketing.blog.editor.title")} ({lang.toUpperCase()})
            </Label>
            <Input
              id="art-title"
              value={title[lang]}
              onChange={(e) =>
                setTitle((prev) => ({ ...prev, [lang]: e.target.value }))
              }
              style={{
                backgroundColor: "var(--mkt-blog-row)",
                borderColor: "var(--mkt-blog-editor-border)",
                color: "var(--mkt-blog-editor-foreground)",
              }}
            />
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="art-category"
              style={{ color: "var(--mkt-blog-editor-foreground)" }}
            >
              {t("marketing.blog.editor.category")}
            </Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger
                id="art-category"
                style={{
                  backgroundColor: "var(--mkt-blog-row)",
                  borderColor: "var(--mkt-blog-editor-border)",
                  color: "var(--mkt-blog-editor-foreground)",
                }}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ARTICLE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {t(CATEGORY_LABEL_KEY[cat] as TranslationKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="art-slug"
              style={{ color: "var(--mkt-blog-editor-foreground)" }}
            >
              {t("marketing.blog.editor.slug")}
            </Label>
            <button
              type="button"
              onClick={() => {
                setSlugTouched(false);
                setSlug(slugify(title.en));
              }}
              className="text-xs underline"
              style={{ color: "var(--mkt-blog-toolbar-active)" }}
            >
              {t("marketing.blog.editor.slug_auto")}
            </button>
          </div>
          <Input
            id="art-slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            placeholder={t("marketing.blog.editor.slug_manual")}
            style={{
              backgroundColor: "var(--mkt-blog-row)",
              borderColor: slugConflict
                ? "var(--primary)"
                : "var(--mkt-blog-editor-border)",
              color: "var(--mkt-blog-editor-foreground)",
            }}
          />
          {slugConflict && (
            <p className="text-xs" style={{ color: "var(--primary)" }}>
              {t("marketing.blog.editor.slug_taken")}
            </p>
          )}
        </div>
      </Card>

      {/* Summary */}
      <Card
        className="space-y-2 p-4"
        style={{
          backgroundColor: "var(--mkt-blog-editor)",
          borderColor: "var(--mkt-blog-editor-border)",
        }}
      >
        <Label
          htmlFor="art-summary"
          style={{ color: "var(--mkt-blog-editor-foreground)" }}
        >
          {t("marketing.blog.editor.summary")} ({lang.toUpperCase()})
        </Label>
        <Textarea
          id="art-summary"
          rows={3}
          value={summary[lang]}
          onChange={(e) =>
            setSummary((prev) => ({ ...prev, [lang]: e.target.value }))
          }
          style={{
            backgroundColor: "var(--mkt-blog-row)",
            borderColor: "var(--mkt-blog-editor-border)",
            color: "var(--mkt-blog-editor-foreground)",
          }}
        />
      </Card>

      {/* Body (ReactQuill per language) */}
      <Card
        className="space-y-2 p-4"
        style={{
          backgroundColor: "var(--mkt-blog-editor)",
          borderColor: "var(--mkt-blog-editor-border)",
        }}
      >
        <Label style={{ color: "var(--mkt-blog-editor-foreground)" }}>
          {t("marketing.blog.editor.body")} ({lang.toUpperCase()})
        </Label>
        <div key={lang}>
          <ReactQuill
            theme="snow"
            modules={QUILL_MODULES}
            formats={QUILL_FORMATS}
            value={body[lang]}
            onChange={(val) => setBody((prev) => ({ ...prev, [lang]: val }))}
            style={{
              backgroundColor: "var(--mkt-blog-editor)",
            }}
          />
        </div>
      </Card>

      {/* Publish switch */}
      <Card
        className="flex items-center justify-between p-4"
        style={{
          backgroundColor: "var(--mkt-blog-editor)",
          borderColor: "var(--mkt-blog-editor-border)",
        }}
      >
        <div>
          <Label
            htmlFor="art-publish"
            style={{ color: "var(--mkt-blog-editor-foreground)" }}
          >
            {t("marketing.blog.editor.publish")}
          </Label>
          <p className="text-xs text-muted-foreground">
            {isPublished
              ? t("marketing.blog.list.published")
              : t("marketing.blog.list.draft")}
          </p>
        </div>
        <Switch
          id="art-publish"
          checked={isPublished}
          onCheckedChange={setIsPublished}
          disabled={!isExisting}
        />
      </Card>
    </div>
  );
}
