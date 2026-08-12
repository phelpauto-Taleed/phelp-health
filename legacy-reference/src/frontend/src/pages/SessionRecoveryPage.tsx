import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/hooks/use-t";
import { Lock } from "lucide-react";

export default function SessionRecoveryPage() {
  const t = useT();

  return (
    <div
      className="bg-background min-h-screen"
      data-ocid="session.recovery.page"
    >
      <div className="mx-auto max-w-md px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <Lock className="text-primary h-6 w-6" aria-hidden="true" />
              {t("nav.member.sessions") ?? "Session Recovery"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 py-6">
            <div className="space-y-2">
              <Label htmlFor="recovery-email" className="text-foreground">
                Email
              </Label>
              <Input
                id="recovery-email"
                type="email"
                placeholder="you@example.com"
                data-ocid="session.recovery.email.input"
              />
            </div>
            <Button
              type="button"
              className="bg-primary text-primary-foreground"
              data-ocid="session.recovery.submit.button"
            >
              Send recovery link
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
