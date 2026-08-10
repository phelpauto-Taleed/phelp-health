import {
  PaymentChannel,
  type Subscription,
  type SubscriptionCreateInput,
  SubscriptionStatus,
  type SubscriptionStatusUpdate,
} from "@/backend";
import { BackButton } from "@/components/BackButton";
import { SubscriptionStatusBadge } from "@/components/SubscriptionStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBackend } from "@/hooks/use-backend";
import {
  useCancelStandingOrder,
  useCreateStandingOrder,
  useInitiateStkPush,
  useMyPaymentHistory,
  usePauseStandingOrder,
  useQueryStandingOrderStatus,
} from "@/hooks/use-mpesa-daraja";
import { useT } from "@/hooks/use-t";
import { errorToString } from "@/lib/error";
import { useAuth } from "@/stores/auth-store";
import type { DarajaTransaction } from "@/types/marketing";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Building2,
  CheckCircle2,
  Coins,
  CreditCard,
  Globe,
  HeartPulse,
  Loader2,
  PauseCircle,
  Smartphone,
  XCircle,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";

const WEEKLY_PRICE_KES = 182;

const CHANNELS = [
  {
    channel: PaymentChannel.stripe,
    label: "Stripe",
    icon: CreditCard,
    available: true,
    desc: "Credit & debit cards",
  },
  {
    channel: PaymentChannel.mpesaRatiba,
    label: "M-Pesa Ratiba",
    icon: Smartphone,
    available: true,
    desc: "Safaricom recurring",
  },
  {
    channel: PaymentChannel.kenyaCoin,
    label: "Kenya Coin",
    icon: Coins,
    available: false,
    desc: "Crypto wallet",
  },
  {
    channel: PaymentChannel.ipay,
    label: "iPay",
    icon: Globe,
    available: false,
    desc: "Aggregated gateway",
  },
  {
    channel: PaymentChannel.flutterwave,
    label: "Flutterwave",
    icon: Zap,
    available: false,
    desc: "Pan-African gateway",
  },
  {
    channel: PaymentChannel.pesapal,
    label: "Pesapal",
    icon: Building2,
    available: false,
    desc: "Regional gateway",
  },
  {
    channel: PaymentChannel.airtelMoney,
    label: "Airtel Money",
    icon: Smartphone,
    available: false,
    desc: "Airtel wallet — coming soon",
  },
  {
    channel: PaymentChannel.tkash,
    label: "T-Kash",
    icon: Smartphone,
    available: false,
    desc: "Telkom wallet — coming soon",
  },
];

export function SubscriptionPage() {
  const { actor } = useBackend();
  const { user } = useAuth();
  const patientId = user?.patientId;
  const t = useT();
  const queryClient = useQueryClient();

  const subQuery = useQuery<Subscription | null>({
    queryKey: ["subscription", patientId?.toString()],
    queryFn: async () => {
      if (!actor || patientId === undefined) return null;
      return actor.getSubscriptionForPatient(patientId);
    },
    enabled: !!actor && patientId !== undefined,
  });

  const cancel = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const sub = subQuery.data;
      if (!sub) throw new Error("No active subscription");
      const res = await actor.cancelSubscription(sub.id);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => toast.success("Subscription cancelled"),
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const updatePlan = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Backend not ready");
      const sub = subQuery.data;
      if (!sub) throw new Error("No active subscription");
      const input: SubscriptionStatusUpdate = {
        status: SubscriptionStatus.active,
        subscriptionId: sub.id,
      };
      const res = await actor.updateSubscriptionStatus(input);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success(t("subscription.toast.success"));
      void queryClient.invalidateQueries({
        queryKey: ["subscription", patientId?.toString()],
      });
    },
    onError: () => toast.error(t("subscription.toast.error")),
  });

  const createSub = useMutation({
    mutationFn: async (channel: PaymentChannel) => {
      if (!actor || patientId === undefined)
        throw new Error("Backend not ready");
      const input: SubscriptionCreateInput = { patientId, channel };
      const res = await actor.createSubscription(input);
      if (res.__kind__ === "err") throw new Error(errorToString(res.err));
      return res.ok;
    },
    onSuccess: () => {
      toast.success(t("subscription.toast.success"));
      void queryClient.invalidateQueries({
        queryKey: ["subscription", patientId?.toString()],
      });
    },
    onError: () => toast.error(t("subscription.toast.error")),
  });

  const sub = subQuery.data;

  // M-Pesa Ratiba standing order + STK push fallback
  const phone = user?.phone ?? "";
  const standingOrderStatus = useQueryStandingOrderStatus(phone);
  const paymentHistory = useMyPaymentHistory(phone);

  const createStandingOrder = useCreateStandingOrder();
  const cancelStandingOrder = useCancelStandingOrder();
  const pauseStandingOrder = usePauseStandingOrder();
  const initiateStkPush = useInitiateStkPush();

  const ratibaSubscribe = useMutation({
    mutationFn: async () => {
      if (!user?.phone) throw new Error("Phone number required");
      try {
        return await createStandingOrder.mutateAsync({
          phone: user.phone,
          amount: BigInt(WEEKLY_PRICE_KES),
          accountReference: user.phone,
          transactionDesc: "Phelp Health Weekly",
        });
      } catch (_err) {
        // Fallback to one-off STK push when standing order creation fails
        return await initiateStkPush.mutateAsync({
          phone: user.phone,
          amount: BigInt(WEEKLY_PRICE_KES),
          description: "Phelp Health Weekly",
        });
      }
    },
    onSuccess: () => {
      toast.success("M-Pesa Ratiba subscription initiated");
      void queryClient.invalidateQueries({ queryKey: ["daraja"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-history"] });
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const ratibaCancel = useMutation({
    mutationFn: async () => {
      if (!user?.phone) throw new Error("Phone number required");
      return await cancelStandingOrder.mutateAsync(user.phone);
    },
    onSuccess: () => {
      toast.success("Standing order cancelled");
      void queryClient.invalidateQueries({ queryKey: ["daraja"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-history"] });
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const ratibaPause = useMutation({
    mutationFn: async () => {
      if (!user?.phone) throw new Error("Phone number required");
      return await pauseStandingOrder.mutateAsync(user.phone);
    },
    onSuccess: () => {
      toast.success("Standing order paused");
      void queryClient.invalidateQueries({ queryKey: ["daraja"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-history"] });
    },
    onError: (e) => toast.error(`Failed: ${e.message}`),
  });

  const standingOrder = standingOrderStatus.data?.standingOrder;
  const standingOrderActive = standingOrder?.status === "active";
  const stkPending = initiateStkPush.isPending && ratibaSubscribe.isPending;

  const statusVariant = (s: SubscriptionStatus | undefined) => {
    if (s === SubscriptionStatus.active) return "default";
    if (s === SubscriptionStatus.canceled) return "outline";
    if (s === SubscriptionStatus.pastDue) return "destructive";
    return "secondary";
  };

  // No patient profile yet — prompt the user to complete registration.
  if (patientId === undefined) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-16">
        <Card className="border-primary/30 bg-primary/5 shadow-crimson">
          <CardHeader>
            <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
              <HeartPulse className="size-6" />
            </div>
            <CardTitle className="mt-2 text-xl">
              Complete your registration
            </CardTitle>
            <CardDescription>
              Finish your patient profile to subscribe and unlock triage,
              telemedicine, and ambulance services.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              asChild
              className="shadow-crimson"
              data-ocid="subscription.complete_profile.button"
            >
              <Link to="/profile">Complete registration</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <BackButton className="mb-6" />
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <div className="bg-primary/10 text-primary mb-3 flex size-12 items-center justify-center rounded-xl">
          <CreditCard className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Subscription
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage your {WEEKLY_PRICE_KES} KES/week plan and payment channels.
        </p>
      </motion.header>

      {/* Subscription status — first thing the member sees */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6"
      >
        <SubscriptionStatusBadge
          patientId={patientId}
          className="px-3 py-1.5 text-sm"
        />
      </motion.div>

      {/* Current plan */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <Card className="border-primary/30 bg-primary/5 shadow-crimson">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-xl">
                  <CreditCard className="size-6" />
                </div>
                <div>
                  <CardTitle className="text-xl">Phelp Health Weekly</CardTitle>
                  <CardDescription>
                    Full access to triage, telemedicine, and ambulance.
                  </CardDescription>
                </div>
              </div>
              <Badge
                variant={statusVariant(sub?.status)}
                data-ocid="subscription.status.badge"
              >
                {sub?.status ?? "inactive"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-baseline gap-2">
              <span className="text-foreground text-4xl font-bold">
                KES {WEEKLY_PRICE_KES}
              </span>
              <span className="text-muted-foreground">/ week</span>
            </div>
            <div className="text-muted-foreground text-sm">
              {sub ? (
                <>
                  Billed via{" "}
                  <span className="text-foreground font-medium">
                    {sub.channel}
                  </span>{" "}
                  · Current period ends{" "}
                  {new Date(
                    Number(sub.currentPeriodEnd / 1_000_000n),
                  ).toLocaleDateString()}
                </>
              ) : (
                "No active subscription. Choose a payment channel below to subscribe."
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                className="shadow-crimson"
                onClick={() => updatePlan.mutate()}
                disabled={!sub || updatePlan.isPending}
                data-ocid="subscription.update_button"
              >
                {updatePlan.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <CreditCard className="size-4" />
                )}
                Update plan
              </Button>
              <Button
                variant="outline"
                onClick={() => cancel.mutate()}
                disabled={
                  !sub ||
                  cancel.isPending ||
                  sub.status === SubscriptionStatus.canceled
                }
                data-ocid="subscription.cancel_button"
              >
                {cancel.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <XCircle className="size-4" />
                )}
                Cancel subscription
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Payment channels */}
      <div className="mb-8">
        <h2 className="font-display text-xl font-semibold text-foreground mb-4">
          Payment channels
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHANNELS.map((c, i) => (
            <motion.div
              key={c.channel}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <Card
                className={`border-border/60 transition-smooth ${c.available ? "hover:shadow-crimson cursor-pointer" : "opacity-70"}`}
                data-ocid={`subscription.channel.card.${i + 1}`}
              >
                <CardContent className="flex flex-col gap-3 py-5">
                  <div className="flex items-start justify-between">
                    <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-xl">
                      <c.icon className="size-5" />
                    </div>
                    {c.available ? (
                      <Badge
                        variant="default"
                        data-ocid={`subscription.channel.badge.${i + 1}`}
                      >
                        <CheckCircle2 className="mr-1 size-3" /> Active
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        data-ocid={`subscription.channel.badge.${i + 1}`}
                      >
                        Coming Soon
                      </Badge>
                    )}
                  </div>
                  <div>
                    <p className="text-foreground font-semibold">{c.label}</p>
                    <p className="text-muted-foreground text-xs">{c.desc}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={c.available ? "default" : "outline"}
                    disabled={
                      !c.available ||
                      createSub.isPending ||
                      ratibaSubscribe.isPending
                    }
                    onClick={() => {
                      if (
                        c.channel === PaymentChannel.mpesaRatiba &&
                        c.available
                      ) {
                        ratibaSubscribe.mutate();
                      } else {
                        createSub.mutate(c.channel);
                      }
                    }}
                    className={
                      c.available
                        ? c.channel === PaymentChannel.mpesaRatiba && stkPending
                          ? "shadow-crimson mpesa-stk-pending-pulse"
                          : "shadow-crimson"
                        : ""
                    }
                    data-ocid={`subscription.channel.select_button.${i + 1}`}
                  >
                    {c.available &&
                    (createSub.isPending || ratibaSubscribe.isPending) ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : c.available ? (
                      c.channel === PaymentChannel.mpesaRatiba ? (
                        "Subscribe"
                      ) : (
                        "Use this channel"
                      )
                    ) : (
                      "Unavailable"
                    )}
                  </Button>
                  {c.channel === PaymentChannel.mpesaRatiba &&
                    c.available &&
                    standingOrderActive && (
                      <div
                        className="flex gap-2"
                        data-ocid="subscription.ratiba.controls"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={ratibaPause.isPending}
                          onClick={() => ratibaPause.mutate()}
                          data-ocid="subscription.ratiba.pause_button"
                        >
                          {ratibaPause.isPending ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <PauseCircle className="size-4" />
                          )}
                          Pause
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={ratibaCancel.isPending}
                          onClick={() => ratibaCancel.mutate()}
                          data-ocid="subscription.ratiba.cancel_button"
                        >
                          {ratibaCancel.isPending ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <XCircle className="size-4" />
                          )}
                          Cancel
                        </Button>
                      </div>
                    )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Billing history */}
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-4">
          Billing history
        </h2>
        <Card className="border-border/60">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-foreground px-4 py-3 text-left font-medium">
                      Date
                    </th>
                    <th className="text-foreground px-4 py-3 text-left font-medium">
                      Checkout ID
                    </th>
                    <th className="text-foreground px-4 py-3 text-right font-medium">
                      Amount
                    </th>
                    <th className="text-foreground px-4 py-3 text-left font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paymentHistory.isLoading ? (
                    <tr data-ocid="subscription.billing.loading">
                      <td
                        colSpan={4}
                        className="text-muted-foreground px-4 py-6 text-center"
                      >
                        <Loader2 className="mx-auto size-4 animate-spin" />
                      </td>
                    </tr>
                  ) : !paymentHistory.data ||
                    paymentHistory.data.length === 0 ? (
                    <tr data-ocid="subscription.billing.empty">
                      <td
                        colSpan={4}
                        className="text-muted-foreground px-4 py-6 text-center"
                      >
                        No payment history yet.
                      </td>
                    </tr>
                  ) : (
                    paymentHistory.data.map(
                      (entry: DarajaTransaction, i: number) => (
                        <tr
                          key={entry.checkoutRequestId ?? i}
                          className="border-t"
                          data-ocid={`subscription.billing.row.${i + 1}`}
                        >
                          <td className="text-muted-foreground px-4 py-3">
                            {new Date(
                              Number(entry.timestamp) / 1_000_000,
                            ).toLocaleString()}
                          </td>
                          <td className="text-foreground px-4 py-3 font-mono text-xs">
                            {entry.checkoutRequestId ?? "—"}
                          </td>
                          <td className="text-foreground px-4 py-3 text-right font-semibold">
                            KES {Number(entry.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant="default"
                              data-ocid={`subscription.billing.status.badge.${i + 1}`}
                            >
                              {entry.resultDesc ?? "paid"}
                            </Badge>
                          </td>
                        </tr>
                      ),
                    )
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
