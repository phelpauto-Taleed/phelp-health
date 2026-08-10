import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export interface BackButtonProps {
  /**
   * Optional fallback route to navigate to instead of going back in history.
   * When provided, the button navigates to this route (e.g. "/register").
   * When omitted, the button uses history-based back navigation.
   */
  fallback?: string;
  /**
   * Optional label for the button text. Defaults to "Back".
   */
  label?: string;
  /**
   * Optional extra className to merge into the button via cn().
   */
  className?: string;
  /**
   * Optional marker id override for the data-ocid attribute.
   * Defaults to "back_button".
   */
  marker?: string;
}

/**
 * BackButton — a shared, accessible back navigation button used across all
 * three Phelp Health interfaces (member / provider / staff). Renders the
 * outline variant with an ArrowLeft icon, matching the existing inline back
 * buttons in TriagePage and the registration pages.
 *
 * - When `fallback` is provided, navigates to that route via useNavigate.
 * - When `fallback` is omitted, navigates back in history via the router's
 *   history API (the type-safe equivalent of navigate({ to: -1 })).
 */
export function BackButton({
  fallback,
  label = "Back",
  className,
  marker = "back_button",
}: BackButtonProps) {
  const navigate = useNavigate();
  const router = useRouter();

  const handleClick = () => {
    if (fallback) {
      navigate({ to: fallback });
    } else {
      router.history.back();
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleClick}
      data-ocid={marker}
      aria-label={label}
      className={cn("gap-1.5", className)}
    >
      <ArrowLeft className="size-4" />
      {label}
    </Button>
  );
}
