import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/hooks/use-t";
import { useParams } from "@tanstack/react-router";
import { Stethoscope } from "lucide-react";

export default function DoctorProfilePage() {
  const t = useT();
  const { id } = useParams({ strict: false }) as { id?: string };

  return (
    <div className="bg-background min-h-screen" data-ocid="doctor.profile.page">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card className="bg-card border-border shadow-subtle">
          <CardHeader className="border-border border-b">
            <CardTitle className="font-display text-foreground flex items-center gap-2 text-2xl">
              <Stethoscope
                className="text-primary h-6 w-6"
                aria-hidden="true"
              />
              {t("nav.member.doctors") ?? "Doctor Profile"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 py-6">
            <p className="text-muted-foreground text-sm">
              Doctor ID:{" "}
              <span className="font-mono text-foreground">{id ?? "—"}</span>
            </p>
            <p className="text-muted-foreground text-sm">
              Doctor profile details, specialties, facility affiliation, and
              appointment request will appear here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
