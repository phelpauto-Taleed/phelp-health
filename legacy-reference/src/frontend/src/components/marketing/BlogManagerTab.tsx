import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeleteArticle, useListAdminArticles } from "@/hooks/use-blog-admin";
import { useT } from "@/hooks/use-t";
import type { TranslationKey } from "@/lib/i18n";
import type { MarketingArticle } from "@/types/marketing";

import ArticleEditor from "./ArticleEditor";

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

function formatDate(ms: number): string {
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

// ---- Component ------------------------------------------------------------

export default function BlogManagerTab() {
  const t = useT();
  const { data: articles, isLoading } = useListAdminArticles();
  const deleteArticle = useDeleteArticle();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editing, setEditing] = useState<MarketingArticle | null>(null);
  const [creating, setCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MarketingArticle | null>(
    null,
  );

  const list = articles ?? [];

  const filtered = list.filter((a) => {
    const matchesSearch =
      !search ||
      a.title.en.toLowerCase().includes(search.toLowerCase()) ||
      a.title.sw.toLowerCase().includes(search.toLowerCase()) ||
      a.slug.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      categoryFilter === "all" || a.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  function handleEdit(article: MarketingArticle) {
    setEditing(article);
    setCreating(false);
  }

  function handleCreate() {
    setCreating(true);
    setEditing(null);
  }

  function handleCloseEditor() {
    setEditing(null);
    setCreating(false);
  }

  function handleConfirmDelete() {
    if (!pendingDelete) return;
    deleteArticle.mutate(pendingDelete.id, {
      onSuccess: () => {
        toast.success(t("marketing.blog.editor.deleted"));
        setPendingDelete(null);
      },
      onError: (err) => {
        toast.error(t("marketing.blog.editor.delete_failed"), {
          description: err.message,
        });
        setPendingDelete(null);
      },
    });
  }

  // ---- Editor view --------------------------------------------------------
  if (creating || editing) {
    return <ArticleEditor article={editing} onClose={handleCloseEditor} />;
  }

  // ---- List view ----------------------------------------------------------
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            className="text-xl font-semibold"
            style={{ color: "var(--mkt-heading, var(--primary))" }}
          >
            {t("marketing.blog.title")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("marketing.blog.editor.bilingual")}
          </p>
        </div>
        <Button
          onClick={handleCreate}
          style={{
            backgroundColor: "var(--mkt-blog-toolbar-active)",
            color: "var(--mkt-blog-toolbar-active-foreground)",
          }}
        >
          {t("marketing.blog.list.create")}
        </Button>
      </div>

      <Card
        className="p-4"
        style={{
          backgroundColor: "var(--mkt-blog-editor)",
          borderColor: "var(--mkt-blog-editor-border)",
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            placeholder={t("marketing.blog.list.search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:flex-1"
            style={{
              backgroundColor: "var(--mkt-blog-row)",
              borderColor: "var(--mkt-blog-editor-border)",
              color: "var(--mkt-blog-editor-foreground)",
            }}
          />
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger
              className="sm:w-56"
              style={{
                backgroundColor: "var(--mkt-blog-row)",
                borderColor: "var(--mkt-blog-editor-border)",
                color: "var(--mkt-blog-editor-foreground)",
              }}
            >
              <SelectValue placeholder={t("marketing.blog.list.category")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {t("marketing.blog.list.all")}
              </SelectItem>
              {ARTICLE_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {t(CATEGORY_LABEL_KEY[cat] as TranslationKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {isLoading ? (
        <div
          className="rounded-lg border p-8 text-center text-muted-foreground"
          style={{
            backgroundColor: "var(--mkt-blog-row)",
            borderColor: "var(--mkt-blog-editor-border)",
          }}
        >
          {t("marketing.blog.list.loading")}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="rounded-lg border p-8 text-center text-muted-foreground"
          style={{
            backgroundColor: "var(--mkt-blog-row)",
            borderColor: "var(--mkt-blog-editor-border)",
          }}
        >
          {t("marketing.blog.list.empty")}
        </div>
      ) : (
        <div
          className="overflow-hidden rounded-lg border"
          style={{
            backgroundColor: "var(--mkt-blog-editor)",
            borderColor: "var(--mkt-blog-editor-border)",
          }}
        >
          <table className="w-full text-sm">
            <thead>
              <tr
                className="border-b text-left"
                style={{
                  borderColor: "var(--mkt-blog-editor-border)",
                  backgroundColor: "var(--mkt-blog-row)",
                  color: "var(--mkt-blog-row-foreground)",
                }}
              >
                <th className="px-4 py-3 font-medium">
                  {t("marketing.blog.editor.title")}
                </th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">
                  {t("marketing.blog.list.category")}
                </th>
                <th className="px-4 py-3 font-medium">
                  {t("marketing.blog.editor.publish")}
                </th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">
                  {t("marketing.blog.list.updated")}
                </th>
                <th className="px-4 py-3 text-right font-medium">
                  {t("marketing.blog.list.edit")} /{" "}
                  {t("marketing.blog.list.delete")}
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((article) => (
                <tr
                  key={article.id}
                  className="border-b last:border-b-0"
                  style={{
                    borderColor: "var(--mkt-blog-editor-border)",
                    backgroundColor: "var(--mkt-blog-editor)",
                  }}
                >
                  <td
                    className="px-4 py-3"
                    style={{ color: "var(--mkt-blog-editor-foreground)" }}
                  >
                    <div className="font-medium">{article.title.en || "—"}</div>
                    <div className="text-xs text-muted-foreground">
                      /{article.slug}
                    </div>
                  </td>
                  <td
                    className="hidden px-4 py-3 md:table-cell"
                    style={{ color: "var(--mkt-blog-editor-foreground)" }}
                  >
                    <Badge
                      variant="outline"
                      style={{
                        borderColor: "var(--mkt-blog-editor-border)",
                        color: "var(--mkt-blog-editor-foreground)",
                      }}
                    >
                      {t(
                        (CATEGORY_LABEL_KEY[article.category] ??
                          article.category) as TranslationKey,
                      )}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {article.isPublished ? (
                      <Badge
                        style={{
                          backgroundColor: "var(--mkt-blog-toolbar-active)",
                          color: "var(--mkt-blog-toolbar-active-foreground)",
                        }}
                      >
                        {t("marketing.blog.list.published")}
                      </Badge>
                    ) : (
                      <Badge
                        variant="secondary"
                        style={{
                          backgroundColor: "var(--mkt-blog-row-active)",
                          color: "var(--mkt-blog-row-foreground)",
                        }}
                      >
                        {t("marketing.blog.list.draft")}
                      </Badge>
                    )}
                  </td>
                  <td
                    className="hidden px-4 py-3 text-xs lg:table-cell"
                    style={{ color: "var(--mkt-blog-editor-foreground)" }}
                  >
                    {formatDate(article.updatedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(article)}
                        style={{
                          borderColor: "var(--mkt-blog-editor-border)",
                          color: "var(--mkt-blog-editor-foreground)",
                        }}
                      >
                        {t("marketing.blog.list.edit")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPendingDelete(article)}
                        style={{
                          borderColor: "var(--primary)",
                          color: "var(--primary)",
                        }}
                      >
                        {t("marketing.blog.list.delete")}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("marketing.blog.list.confirm_delete")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("marketing.blog.list.confirm_delete_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteArticle.isPending}>
              {t("marketing.blog.editor.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteArticle.isPending}
              style={{
                backgroundColor: "var(--primary)",
                color: "var(--primary-foreground)",
              }}
            >
              {t("marketing.blog.list.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
