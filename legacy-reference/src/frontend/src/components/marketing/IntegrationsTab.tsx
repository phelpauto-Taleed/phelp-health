import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useBufferCredentials,
  useClearBufferCredentials,
  useSetBufferCredentials,
} from "@/hooks/use-buffer";
import { useListPosts, usePushToBuffer } from "@/hooks/use-marketing";
import {
  useClearDarajaCredentials,
  useDarajaCredentials,
  useInitiateStkPush,
  useListDarajaTransactions,
  useSetDarajaCredentials,
} from "@/hooks/use-mpesa-daraja";
import { useT } from "@/hooks/use-t";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

type DarajaEnvironment = "sandbox" | "production";

function maskLast4(value: string | undefined | null): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (trimmed.length <= 4) return "••••";
  return "•".repeat(Math.max(4, trimmed.length - 4)) + trimmed.slice(-4);
}

function formatTimestamp(ts: number): string {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return String(ts);
  }
}

function maskPhone(phone: string | undefined | null): string {
  if (!phone) return "—";
  const trimmed = phone.trim();
  if (trimmed.length <= 4) return "••••";
  return "•".repeat(Math.max(3, trimmed.length - 4)) + trimmed.slice(-4);
}

export function IntegrationsTab() {
  const t = useT();

  // ---- Daraja ----
  const { data: darajaCreds, isLoading: darajaLoading } =
    useDarajaCredentials();
  const setDaraja = useSetDarajaCredentials();
  const clearDaraja = useClearDarajaCredentials();
  const initiateStk = useInitiateStkPush();
  const { data: transactions } = useListDarajaTransactions();

  const [darajaConsumerKey, setDarajaConsumerKey] = useState("");
  const [darajaConsumerSecret, setDarajaConsumerSecret] = useState("");
  const [darajaShortcode, setDarajaShortcode] = useState("");
  const [darajaPasskey, setDarajaPasskey] = useState("");
  const [darajaEnv, setDarajaEnv] = useState<DarajaEnvironment>("sandbox");

  const [stkPhone, setStkPhone] = useState("");
  const [stkAmount, setStkAmount] = useState("");

  const darajaConfigured = !!(
    darajaCreds?.consumerKey &&
    darajaCreds?.consumerSecret &&
    darajaCreds?.shortcode &&
    darajaCreds?.passkey
  );

  function handleSaveDaraja(e: FormEvent) {
    e.preventDefault();
    if (
      !darajaConsumerKey ||
      !darajaConsumerSecret ||
      !darajaShortcode ||
      !darajaPasskey
    ) {
      toast.error(t("marketing.integrations.daraja.saveErrorTitle"), {
        description: t("marketing.integrations.daraja.saveErrorDesc"),
      });
      return;
    }
    setDaraja.mutate(
      {
        consumerKey: darajaConsumerKey,
        consumerSecret: darajaConsumerSecret,
        shortcode: darajaShortcode,
        passkey: darajaPasskey,
        environment: darajaEnv,
      },
      {
        onSuccess: () => {
          toast.success(t("marketing.integrations.daraja.saveSuccessTitle"), {
            description: t("marketing.integrations.daraja.saveSuccessDesc"),
          });
          setDarajaConsumerKey("");
          setDarajaConsumerSecret("");
          setDarajaShortcode("");
          setDarajaPasskey("");
        },
        onError: (err: unknown) => {
          toast.error(t("marketing.integrations.daraja.saveErrorTitle"), {
            description:
              err instanceof Error
                ? err.message
                : t("marketing.integrations.daraja.saveErrorDesc"),
          });
        },
      },
    );
  }

  function handleClearDaraja() {
    clearDaraja.mutate(undefined, {
      onSuccess: () => {
        toast.success(t("marketing.integrations.daraja.clearSuccessTitle"), {
          description: t("marketing.integrations.daraja.clearSuccessDesc"),
        });
      },
      onError: (err: unknown) => {
        toast.error(t("marketing.integrations.daraja.clearErrorTitle"), {
          description:
            err instanceof Error
              ? err.message
              : t("marketing.integrations.daraja.clearErrorDesc"),
        });
      },
    });
  }

  function handleStkPush(e: FormEvent) {
    e.preventDefault();
    if (!stkPhone || !stkAmount) {
      toast.error(t("marketing.integrations.daraja.stkErrorTitle"), {
        description: t("marketing.integrations.daraja.stkErrorDesc"),
      });
      return;
    }
    const amount = Number(stkAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error(t("marketing.integrations.daraja.stkErrorTitle"), {
        description: t("marketing.integrations.daraja.stkAmountInvalid"),
      });
      return;
    }
    initiateStk.mutate(
      { phone: stkPhone, amount: BigInt(amount), description: "" },
      {
        onSuccess: () => {
          toast.success(t("marketing.integrations.daraja.stkSuccessTitle"), {
            description: t("marketing.integrations.daraja.stkSuccessDesc"),
          });
        },
        onError: (err: unknown) => {
          toast.error(t("marketing.integrations.daraja.stkErrorTitle"), {
            description:
              err instanceof Error
                ? err.message
                : t("marketing.integrations.daraja.stkErrorDesc"),
          });
        },
      },
    );
  }

  // ---- Buffer ----
  const { data: bufferCreds } = useBufferCredentials();
  const setBuffer = useSetBufferCredentials();
  const clearBuffer = useClearBufferCredentials();
  const { data: posts } = useListPosts();
  const pushToBuffer = usePushToBuffer();

  const [bufferToken, setBufferToken] = useState("");
  const [selectedPostId, setSelectedPostId] = useState("");

  const bufferConfigured = !!bufferCreds?.isConfigured;

  function handleSaveBuffer(e: FormEvent) {
    e.preventDefault();
    if (!bufferToken) {
      toast.error(t("marketing.integrations.buffer.saveErrorTitle"), {
        description: t("marketing.integrations.buffer.saveErrorDesc"),
      });
      return;
    }
    setBuffer.mutate(
      { accessToken: bufferToken },
      {
        onSuccess: () => {
          toast.success(t("marketing.integrations.buffer.saveSuccessTitle"), {
            description: t("marketing.integrations.buffer.saveSuccessDesc"),
          });
          setBufferToken("");
        },
        onError: (err: unknown) => {
          toast.error(t("marketing.integrations.buffer.saveErrorTitle"), {
            description:
              err instanceof Error
                ? err.message
                : t("marketing.integrations.buffer.saveErrorDesc"),
          });
        },
      },
    );
  }

  function handleClearBuffer() {
    clearBuffer.mutate(undefined, {
      onSuccess: () => {
        toast.success(t("marketing.integrations.buffer.clearSuccessTitle"), {
          description: t("marketing.integrations.buffer.clearSuccessDesc"),
        });
      },
      onError: (err: unknown) => {
        toast.error(t("marketing.integrations.buffer.clearErrorTitle"), {
          description:
            err instanceof Error
              ? err.message
              : t("marketing.integrations.buffer.clearErrorDesc"),
        });
      },
    });
  }

  function handlePushToBuffer(e: FormEvent) {
    e.preventDefault();
    if (!selectedPostId) {
      toast.error(t("marketing.integrations.buffer.pushErrorTitle"), {
        description: t("marketing.integrations.buffer.pushErrorDesc"),
      });
      return;
    }
    pushToBuffer.mutate(Number(selectedPostId), {
      onSuccess: () => {
        toast.success(t("marketing.integrations.buffer.pushSuccessTitle"), {
          description: t("marketing.integrations.buffer.pushSuccessDesc"),
        });
        setSelectedPostId("");
      },
      onError: (err: unknown) => {
        toast.error(t("marketing.integrations.buffer.pushErrorTitle"), {
          description:
            err instanceof Error
              ? err.message
              : t("marketing.integrations.buffer.pushErrorDesc"),
        });
      },
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* M-PESA DARAJA CARD */}
      <Card className="border-[var(--mkt-integ-border)] bg-[var(--mkt-integ-card)]">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[var(--mkt-integ-title)]">
                {t("marketing.integrations.daraja.title")}
              </CardTitle>
              <CardDescription className="text-[var(--mkt-integ-muted)]">
                {t("marketing.integrations.daraja.description")}
              </CardDescription>
            </div>
            <Badge
              className={
                darajaConfigured
                  ? "bg-[var(--mkt-mpesa-success)] text-white"
                  : "bg-[var(--mkt-mpesa-muted)] text-[var(--mkt-mpesa-mutedText)]"
              }
            >
              {darajaLoading
                ? t("marketing.integrations.daraja.checking")
                : darajaConfigured
                  ? t("marketing.integrations.daraja.configured")
                  : t("marketing.integrations.daraja.notConfigured")}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Credential vault */}
          <form onSubmit={handleSaveDaraja} className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="daraja-consumer-key"
                className="text-[var(--mkt-integ-label)]"
              >
                {t("marketing.integrations.daraja.consumerKey")}
              </Label>
              <Input
                id="daraja-consumer-key"
                type="password"
                value={darajaConsumerKey}
                onChange={(e) => setDarajaConsumerKey(e.target.value)}
                placeholder={
                  darajaConfigured
                    ? maskLast4(darajaCreds?.consumerKey)
                    : t("marketing.integrations.daraja.consumerKeyPlaceholder")
                }
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="daraja-consumer-secret"
                className="text-[var(--mkt-integ-label)]"
              >
                {t("marketing.integrations.daraja.consumerSecret")}
              </Label>
              <Input
                id="daraja-consumer-secret"
                type="password"
                value={darajaConsumerSecret}
                onChange={(e) => setDarajaConsumerSecret(e.target.value)}
                placeholder={
                  darajaConfigured
                    ? maskLast4(darajaCreds?.consumerSecret)
                    : t(
                        "marketing.integrations.daraja.consumerSecretPlaceholder",
                      )
                }
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="daraja-shortcode"
                className="text-[var(--mkt-integ-label)]"
              >
                {t("marketing.integrations.daraja.shortcode")}
              </Label>
              <Input
                id="daraja-shortcode"
                type="password"
                value={darajaShortcode}
                onChange={(e) => setDarajaShortcode(e.target.value)}
                placeholder={
                  darajaConfigured && darajaCreds?.shortcode
                    ? maskLast4(darajaCreds.shortcode)
                    : t("marketing.integrations.daraja.shortcodePlaceholder")
                }
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="daraja-passkey"
                className="text-[var(--mkt-integ-label)]"
              >
                {t("marketing.integrations.daraja.passkey")}
              </Label>
              <Input
                id="daraja-passkey"
                type="password"
                value={darajaPasskey}
                onChange={(e) => setDarajaPasskey(e.target.value)}
                placeholder={
                  darajaConfigured
                    ? maskLast4(darajaCreds?.passkey)
                    : t("marketing.integrations.daraja.passkeyPlaceholder")
                }
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[var(--mkt-integ-label)]">
                {t("marketing.integrations.daraja.environment")}
              </Label>
              <RadioGroup
                value={darajaEnv}
                onValueChange={(v) => setDarajaEnv(v as DarajaEnvironment)}
                className="flex gap-6"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="sandbox" id="daraja-env-sandbox" />
                  <Label
                    htmlFor="daraja-env-sandbox"
                    className="cursor-pointer font-normal"
                  >
                    {t("marketing.integrations.daraja.sandbox")}
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem
                    value="production"
                    id="daraja-env-production"
                  />
                  <Label
                    htmlFor="daraja-env-production"
                    className="cursor-pointer font-normal"
                  >
                    {t("marketing.integrations.daraja.production")}
                  </Label>
                </div>
              </RadioGroup>
            </div>
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={setDaraja.isPending}
                className="bg-[var(--mkt-mpesa-primary)] text-white hover:bg-[var(--mkt-mpesa-primaryHover)]"
              >
                {setDaraja.isPending
                  ? t("marketing.integrations.daraja.saving")
                  : t("marketing.integrations.daraja.save")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleClearDaraja}
                disabled={clearDaraja.isPending || !darajaConfigured}
                className="border-[var(--mkt-mpesa-primary)] text-[var(--mkt-mpesa-primary)] hover:bg-[var(--mkt-mpesa-primaryHover)] hover:text-white"
              >
                {clearDaraja.isPending
                  ? t("marketing.integrations.daraja.clearing")
                  : t("marketing.integrations.daraja.clear")}
              </Button>
            </div>
          </form>

          <Separator className="bg-[var(--mkt-integ-border)]" />

          {/* Test STK Push */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--mkt-integ-title)]">
              {t("marketing.integrations.daraja.stkTitle")}
            </h3>
            <form onSubmit={handleStkPush} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="stk-phone"
                    className="text-[var(--mkt-integ-label)]"
                  >
                    {t("marketing.integrations.daraja.stkPhone")}
                  </Label>
                  <Input
                    id="stk-phone"
                    type="tel"
                    value={stkPhone}
                    onChange={(e) => setStkPhone(e.target.value)}
                    placeholder={t(
                      "marketing.integrations.daraja.stkPhonePlaceholder",
                    )}
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="stk-amount"
                    className="text-[var(--mkt-integ-label)]"
                  >
                    {t("marketing.integrations.daraja.stkAmount")}
                  </Label>
                  <Input
                    id="stk-amount"
                    type="number"
                    min="1"
                    step="1"
                    value={stkAmount}
                    onChange={(e) => setStkAmount(e.target.value)}
                    placeholder={t(
                      "marketing.integrations.daraja.stkAmountPlaceholder",
                    )}
                    className="bg-background"
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={initiateStk.isPending || !darajaConfigured}
                className="bg-[var(--mkt-mpesa-primary)] text-white hover:bg-[var(--mkt-mpesa-primaryHover)]"
              >
                {initiateStk.isPending
                  ? t("marketing.integrations.daraja.stkSending")
                  : t("marketing.integrations.daraja.stkSend")}
              </Button>
            </form>
            {initiateStk.data && (
              <output className="block rounded-md border border-[var(--mkt-integ-border)] bg-background p-3 text-sm">
                <div className="font-medium text-[var(--mkt-integ-title)]">
                  {t("marketing.integrations.daraja.stkResultTitle")}
                </div>
                <div className="mt-1 text-[var(--mkt-integ-muted)]">
                  {initiateStk.data.success
                    ? t("marketing.integrations.daraja.stkSuccessDesc")
                    : (initiateStk.data.errorMessage ?? "—")}
                </div>
              </output>
            )}
          </div>

          <Separator className="bg-[var(--mkt-integ-border)]" />

          {/* Transaction history */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--mkt-integ-title)]">
              {t("marketing.integrations.daraja.historyTitle")}
            </h3>
            {transactions && transactions.length > 0 ? (
              <div className="overflow-x-auto rounded-md border border-[var(--mkt-integ-border)]">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[var(--mkt-mpesa-muted)] hover:bg-[var(--mkt-mpesa-muted)]">
                      <TableHead className="text-[var(--mkt-mpesa-mutedText)]">
                        {t("marketing.integrations.daraja.colTimestamp")}
                      </TableHead>
                      <TableHead className="text-[var(--mkt-mpesa-mutedText)]">
                        {t("marketing.integrations.daraja.colPhone")}
                      </TableHead>
                      <TableHead className="text-[var(--mkt-mpesa-mutedText)]">
                        {t("marketing.integrations.daraja.colAmount")}
                      </TableHead>
                      <TableHead className="text-[var(--mkt-mpesa-mutedText)]">
                        {t("marketing.integrations.daraja.colResult")}
                      </TableHead>
                      <TableHead className="text-[var(--mkt-mpesa-mutedText)]">
                        {t("marketing.integrations.daraja.colStatus")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((tx) => {
                      const success = tx.resultCode === 0n;
                      return (
                        <TableRow key={tx.id}>
                          <TableCell className="whitespace-nowrap text-xs text-[var(--mkt-integ-muted)]">
                            {formatTimestamp(Number(tx.timestamp))}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {maskPhone(tx.phone)}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {tx.amount.toString()}
                          </TableCell>
                          <TableCell className="text-xs text-[var(--mkt-integ-muted)]">
                            {tx.resultDesc || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={
                                success
                                  ? "bg-[var(--mkt-mpesa-success)] text-white"
                                  : "bg-[var(--mkt-mpesa-error)] text-white"
                              }
                            >
                              {success
                                ? t(
                                    "marketing.integrations.daraja.statusSuccess",
                                  )
                                : t(
                                    "marketing.integrations.daraja.statusFailed",
                                  )}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <output className="block rounded-md border border-dashed border-[var(--mkt-integ-border)] bg-background p-4 text-center text-sm text-[var(--mkt-integ-muted)]">
                {t("marketing.integrations.daraja.historyEmpty")}
              </output>
            )}
          </div>
        </CardContent>
      </Card>

      {/* BUFFER CARD */}
      <Card className="border-[var(--mkt-integ-border)] bg-[var(--mkt-integ-card)]">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-[var(--mkt-integ-title)]">
                {t("marketing.integrations.buffer.title")}
              </CardTitle>
              <CardDescription className="text-[var(--mkt-integ-muted)]">
                {t("marketing.integrations.buffer.description")}
              </CardDescription>
            </div>
            <Badge
              className={
                bufferConfigured
                  ? "bg-[var(--mkt-buffer-success)] text-white"
                  : "bg-[var(--mkt-buffer-muted)] text-[var(--mkt-buffer-mutedText)]"
              }
            >
              {bufferConfigured
                ? t("marketing.integrations.buffer.configured")
                : t("marketing.integrations.buffer.notConfigured")}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Credential vault */}
          <form onSubmit={handleSaveBuffer} className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="buffer-token"
                className="text-[var(--mkt-integ-label)]"
              >
                {t("marketing.integrations.buffer.accessToken")}
              </Label>
              <Input
                id="buffer-token"
                type="password"
                value={bufferToken}
                onChange={(e) => setBufferToken(e.target.value)}
                placeholder={
                  bufferConfigured
                    ? maskLast4(bufferCreds?.accessTokenMasked)
                    : t("marketing.integrations.buffer.accessTokenPlaceholder")
                }
                className="bg-background"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={setBuffer.isPending}
                className="bg-[var(--mkt-buffer-primary)] text-white hover:bg-[var(--mkt-buffer-primaryHover)]"
              >
                {setBuffer.isPending
                  ? t("marketing.integrations.buffer.saving")
                  : t("marketing.integrations.buffer.save")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleClearBuffer}
                disabled={clearBuffer.isPending || !bufferConfigured}
                className="border-[var(--mkt-buffer-primary)] text-[var(--mkt-buffer-primary)] hover:bg-[var(--mkt-buffer-primaryHover)] hover:text-white"
              >
                {clearBuffer.isPending
                  ? t("marketing.integrations.buffer.clearing")
                  : t("marketing.integrations.buffer.clear")}
              </Button>
            </div>
          </form>

          <Separator className="bg-[var(--mkt-integ-border)]" />

          {/* Push to Buffer */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--mkt-integ-title)]">
              {t("marketing.integrations.buffer.pushTitle")}
            </h3>
            <form onSubmit={handlePushToBuffer} className="space-y-3">
              <div className="space-y-2">
                <Label
                  htmlFor="buffer-post-select"
                  className="text-[var(--mkt-integ-label)]"
                >
                  {t("marketing.integrations.buffer.selectPost")}
                </Label>
                <Select
                  value={selectedPostId}
                  onValueChange={setSelectedPostId}
                  disabled={!bufferConfigured}
                >
                  <SelectTrigger
                    id="buffer-post-select"
                    className="bg-background"
                  >
                    <SelectValue
                      placeholder={t(
                        "marketing.integrations.buffer.selectPostPlaceholder",
                      )}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {posts && posts.length > 0 ? (
                      posts.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.topic} — {p.platform}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="_none" disabled>
                        {t("marketing.integrations.buffer.noPosts")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                disabled={
                  pushToBuffer.isPending || !bufferConfigured || !selectedPostId
                }
                className="bg-[var(--mkt-buffer-primary)] text-white hover:bg-[var(--mkt-buffer-primaryHover)]"
              >
                {pushToBuffer.isPending
                  ? t("marketing.integrations.buffer.pushing")
                  : t("marketing.integrations.buffer.push")}
              </Button>
            </form>
            {pushToBuffer.data && (
              <output className="block rounded-md border border-[var(--mkt-integ-border)] bg-background p-3 text-sm">
                <div className="font-medium text-[var(--mkt-integ-title)]">
                  {t("marketing.integrations.buffer.pushResultTitle")}
                </div>
                <div className="mt-1 text-[var(--mkt-integ-muted)]">
                  {pushToBuffer.data.success
                    ? t("marketing.integrations.buffer.pushResultSuccess")
                    : (pushToBuffer.data.errorMessage ??
                      t("marketing.integrations.buffer.pushResultFailed"))}
                </div>
                {pushToBuffer.data.scheduledAt && (
                  <div className="mt-1 text-xs text-[var(--mkt-integ-muted)]">
                    {t("marketing.integrations.buffer.pushResultScheduled")}:{" "}
                    {formatTimestamp(pushToBuffer.data.scheduledAt)}
                  </div>
                )}
              </output>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default IntegrationsTab;
