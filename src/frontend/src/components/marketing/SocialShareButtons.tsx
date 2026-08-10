import { useT } from "@/hooks/use-t";
import { Facebook, MessageCircle, Share2, Twitter } from "lucide-react";
import { type JSX, useCallback, useMemo } from "react";

/**
 * SocialShareButtons — reusable share affordance for public article pages.
 *
 * Renders a section heading plus a row of share buttons. On devices that
 * expose the Web Share API (`navigator.share`), a primary "Share" button
 * invokes the native share sheet; the three platform buttons (WhatsApp,
 * X/Twitter, Facebook) are always rendered as fallbacks / explicit targets.
 *
 * Each platform button opens its provider's share intent URL in a new tab
 * with the article title and current page URL pre-filled:
 *   - WhatsApp:  https://wa.me/?text=<encoded title + URL>
 *   - X/Twitter: https://twitter.com/intent/tweet?text=<title>&url=<URL>
 *   - Facebook:  https://www.facebook.com/sharer/sharer.php?u=<URL>
 *
 * Styling uses the --mkt-share-* design tokens (Clinical Crimson theme).
 */
export interface SocialShareButtonsProps {
  /** Article title to pre-fill the share text. */
  title: string;
  /** Optional summary used as the native-share text body. */
  summary?: string;
  /** Optional share URL. Defaults to window.location.href when omitted. */
  url?: string;
}

interface PlatformShare {
  key: "whatsapp" | "twitter" | "facebook";
  href: string;
  icon: typeof MessageCircle;
  labelKey: "share.whatsapp" | "share.twitter" | "share.facebook";
  /** Tailwind classes tinting the button with the platform's brand token. */
  platformClass: string;
  /** data-ocid terminal token for deterministic testing. */
  ocid: string;
}

export function SocialShareButtons({
  title,
  summary,
  url,
}: SocialShareButtonsProps): JSX.Element {
  const t = useT();

  const shareUrl = useMemo(() => {
    if (url) return url;
    if (typeof window !== "undefined") return window.location.href;
    return "";
  }, [url]);

  const encodedUrl = useMemo(() => encodeURIComponent(shareUrl), [shareUrl]);
  const encodedTitle = useMemo(() => encodeURIComponent(title), [title]);

  const platforms = useMemo<PlatformShare[]>(
    () => [
      {
        key: "whatsapp",
        href: `https://wa.me/?text=${encodeURIComponent(
          `${title} ${shareUrl}`,
        )}`,
        icon: MessageCircle,
        labelKey: "share.whatsapp",
        platformClass:
          "bg-mkt-share-whatsapp text-mkt-share-whatsapp-foreground hover:opacity-90",
        ocid: "share.whatsapp_button",
      },
      {
        key: "twitter",
        href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
        icon: Twitter,
        labelKey: "share.twitter",
        platformClass:
          "bg-mkt-share-x text-mkt-share-x-foreground hover:opacity-90",
        ocid: "share.twitter_button",
      },
      {
        key: "facebook",
        href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        icon: Facebook,
        labelKey: "share.facebook",
        platformClass:
          "bg-mkt-share-facebook text-mkt-share-facebook-foreground hover:opacity-90",
        ocid: "share.facebook_button",
      },
    ],
    [title, shareUrl, encodedTitle, encodedUrl],
  );

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleNativeShare = useCallback(async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title,
        text: summary,
        url: shareUrl,
      });
    } catch {
      // User dismissed the share sheet — no action needed.
    }
  }, [canNativeShare, title, summary, shareUrl]);

  return (
    <section
      className="border-border border-t pt-8"
      data-ocid="share.section"
      aria-labelledby="article-share-heading"
    >
      <h2
        id="article-share-heading"
        className="font-display mb-4 text-lg font-semibold text-foreground"
      >
        {t("share.title")}
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2"
            data-ocid="share.native_button"
          >
            <Share2 className="size-4" aria-hidden="true" />
            {t("share.title")}
          </button>
        )}
        {platforms.map((platform) => {
          const Icon = platform.icon;
          return (
            <a
              key={platform.key}
              href={platform.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-2 ${platform.platformClass}`}
              data-ocid={platform.ocid}
              aria-label={t(platform.labelKey)}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span>{t(platform.labelKey)}</span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export default SocialShareButtons;
