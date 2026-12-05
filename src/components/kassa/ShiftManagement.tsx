import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Unlock,
  Lock,
  Hourglass,
  Send,
  AlertTriangle,
  CircleCheck,
  Plus,
  Minus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useApp } from "@/lib/app-context";
import {
  MOCK_RECEIPTS,
  MOCK_KASSALAR,
  MOCK_KASSA_TRANSACTIONS,
  MOCK_WITHDRAWALS,
  MOCK_CASH_CLOSES,
  MOCK_SHIFTS,
  MOCK_SHIFT_CASH_MOVEMENTS,
  MOCK_RATES,
  buildDashboard,
  formatSom,
  resolveKassaId,
  type Receipt,
  type CashClose,
  type Shift,
  type ShiftPaymentCheck,
} from "@/lib/mock-data";

const DIFF_EPSILON = 0.5;
const CURRENCY_OPTIONS = ["USD", "EUR", "RUB"] as const;

type CurrencyRow = { code: string; amount: string };

function nextCurrencyCode(used: string[]) {
  return CURRENCY_OPTIONS.find((c) => !used.includes(c)) ?? CURRENCY_OPTIONS[0];
}

function rateOf(code: string) {
  return MOCK_RATES[code] ?? 1;
}

/** Smena boshqaruvi — ochish/harakat/yopish tugmalari.
 * Har bir "Kunlik sotuv" sahifasida bitta marta chaqiriladi. */
export function ShiftControls({ onChanged }: { onChanged: () => void }) {
  const { settings } = useApp();
  const currentDevice = settings.devices.find((d) => d.id === settings.currentDeviceId);
  const myKassaId = resolveKassaId(currentDevice?.kassaId);
  const [, force] = React.useState(0);
  const [closeOpen, setCloseOpen] = React.useState(false);

  const shift = MOCK_SHIFTS.find((s) => s.kassaId === myKassaId && s.status === "ochiq");

  const refresh = () => {
    force((n) => n + 1);
    onChanged();
  };

  const openShift = () => {
    if (!myKassaId) {
      toast.error("Kassa aniqlanmadi");
      return;
    }
    const myKassa = MOCK_KASSALAR.find((k) => k.id === myKassaId);
    if (myKassa?.shiftStart && myKassa?.shiftEnd) {
      const now = new Date();
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const [sh, sm] = myKassa.shiftStart.split(":").map(Number);
      const [eh, em] = myKassa.shiftEnd.split(":").map(Number);
      const startMinutes = sh * 60 + sm;
      const endMinutes = eh * 60 + em;
      const inWindow =
        startMinutes <= endMinutes
          ? nowMinutes >= startMinutes && nowMinutes <= endMinutes
          : nowMinutes >= startMinutes || nowMinutes <= endMinutes;
      if (!inWindow) {
        toast.warning("Belgilangan smena vaqtidan tashqarida", {
          description: `${myKassa.name}: smena ${myKassa.shiftStart}–${myKassa.shiftEnd} oralig'ida ochilishi kerak`,
        });
      }
    }
    MOCK_SHIFTS.push({
      id: `SH-${Date.now()}`,
      kassaId: myKassaId,
      cashier: settings.username,
      status: "ochiq",
      openedAt: new Date().toISOString(),
    });
    toast.success("Smena ochildi");
    refresh();
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {!shift ? (
          <Button size="sm" className="gap-2" disabled={!myKassaId} onClick={openShift}>
            <Unlock className="h-4 w-4" />
            Smena ochish
          </Button>
        ) : (
          <>
            <Badge variant="outline" className="gap-1.5 border-success/40 text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Smena ochiq — {shift.cashier}
            </Badge>
            <Button
              variant="destructive"
              size="sm"
              className="gap-2"
              onClick={() => setCloseOpen(true)}
            >
              <Lock className="h-4 w-4" />
              Smenani yakunlash
            </Button>
          </>
        )}
      </div>

      {shift && (
        <CloseShiftDialog
          open={closeOpen}
          onOpenChange={setCloseOpen}
          shift={shift}
          kassaId={myKassaId}
          onClosed={refresh}
        />
      )}
    </>
  );
}

/** Sotuvchi "kutilmoqda" sifatida saqlagan, kassir hali to'lov qabul qilmagan cheklar ro'yxati. */
export function PendingReceiptsPanel({ onChanged }: { onChanged: () => void }) {
  const { settings } = useApp();
  const currentDevice = settings.devices.find((d) => d.id === settings.currentDeviceId);
  const myKassaId = resolveKassaId(currentDevice?.kassaId);
  const [finalizing, setFinalizing] = React.useState<Receipt | null>(null);

  const pending = MOCK_RECEIPTS.filter(
    (r) => r.kassaId === myKassaId && r.status === "kutilmoqda",
  ).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (pending.length === 0) return null;

  return (
    <div className="border-b bg-amber-500/5 p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-700">
        <Hourglass className="h-4 w-4" />
        Kutilayotgan cheklar ({pending.length})
      </div>
      <div className="flex flex-wrap gap-2">
        {pending.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setFinalizing(r)}
            className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2 text-left text-sm hover:bg-muted/40"
          >
            <div>
              <div className="font-medium">{r.customerName || "Mijoz ko'rsatilmagan"}</div>
              <div className="text-xs text-muted-foreground">
                Sotuvchi: {r.sellerName} · {formatSom(r.total)}
              </div>
            </div>
          </button>
        ))}
      </div>
      <FinalizePendingSaleDialog
        receipt={finalizing}
        onOpenChange={(o) => !o && setFinalizing(null)}
        onDone={() => {
          setFinalizing(null);
          onChanged();
        }}
      />
    </div>
  );
}

function FinalizePendingSaleDialog({
  receipt,
  onOpenChange,
  onDone,
}: {
  receipt: Receipt | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const { settings } = useApp();
  const [method, setMethod] = React.useState<"naqd" | "karta" | "otkazma">("naqd");

  React.useEffect(() => {
    setMethod("naqd");
  }, [receipt]);

  if (!receipt) return null;

  const confirm = () => {
    receipt.cashier = settings.username;
    receipt.status = "yopiq";
    receipt.date = new Date().toISOString();
    receipt.paymentBreakdown = {
      cash: method === "naqd" ? receipt.total : 0,
      card: method === "karta" ? receipt.total : 0,
      transfer: method === "otkazma" ? receipt.total : 0,
      wallet: 0,
      currencyAmount: 0,
      currencyInSom: 0,
    };
    toast.success("To'lov qabul qilindi");
    onDone();
  };

  return (
    <Dialog open={!!receipt} onOpenChange={(o) => !o && onOpenChange(false)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>To'lovni qabul qilish</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-lg border bg-muted/20 p-3 text-sm">
            <div className="font-medium">{receipt.customerName || "Mijoz ko'rsatilmagan"}</div>
            <div className="text-xs text-muted-foreground">Sotuvchi: {receipt.sellerName}</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-primary">
              {formatSom(receipt.total)}
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block text-xs text-muted-foreground">To'lov turi</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={method === "naqd" ? "default" : "outline"}
                className="flex-1"
                onClick={() => setMethod("naqd")}
              >
                Naqd
              </Button>
              <Button
                type="button"
                size="sm"
                variant={method === "karta" ? "default" : "outline"}
                className="flex-1"
                onClick={() => setMethod("karta")}
              >
                Karta
              </Button>
              <Button
                type="button"
                size="sm"
                variant={method === "otkazma" ? "default" : "outline"}
                className="flex-1"
                onClick={() => setMethod("otkazma")}
              >
                O'tkazma
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Bekor
          </Button>
          <Button onClick={confirm} className="gap-2">
            <Send className="h-4 w-4" />
            Qabul qilish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CheckResultBanner({
  diff,
  positiveLabel,
  negativeLabel,
}: {
  diff: number;
  positiveLabel: string;
  negativeLabel: string;
}) {
  const isZero = Math.abs(diff) < DIFF_EPSILON;
  const isNegative = diff < -DIFF_EPSILON;
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-lg border p-2.5",
        isZero ? "border-success/40 bg-success/5" : "",
        !isZero && isNegative ? "border-destructive/40 bg-destructive/5" : "",
        !isZero && !isNegative ? "border-amber-500/40 bg-amber-500/5" : "",
      )}
    >
      <div className="flex items-center gap-2">
        {isZero ? (
          <CircleCheck className="h-4 w-4 text-success" />
        ) : (
          <AlertTriangle
            className={cn("h-4 w-4", isNegative ? "text-destructive" : "text-amber-600")}
          />
        )}
        <span
          className={cn(
            "text-sm font-semibold",
            isZero ? "text-success" : isNegative ? "text-destructive" : "text-amber-600",
          )}
        >
          {isZero ? "Mos keldi" : isNegative ? negativeLabel : positiveLabel}
        </span>
      </div>
      {!isZero && (
        <span
          className={cn(
            "text-sm font-bold tabular-nums",
            isNegative ? "text-destructive" : "text-amber-600",
          )}
        >
          {isNegative ? "−" : "+"}
          {formatSom(Math.abs(diff))}
        </span>
      )}
    </div>
  );
}

function CloseShiftDialog({
  open,
  onOpenChange,
  shift,
  kassaId,
  onClosed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift: Shift;
  kassaId?: string;
  onClosed: () => void;
}) {
  const { settings } = useApp();
  const myKassa = MOCK_KASSALAR.find((k) => k.id === kassaId);
  const asosiy = MOCK_KASSALAR.find((k) => k.kind === "asosiy");

  const openedAtMs = new Date(shift.openedAt).getTime();

  const scopedReceipts = React.useMemo(
    () =>
      MOCK_RECEIPTS.filter(
        (r) =>
          r.kassaId === kassaId &&
          r.status !== "kutilmoqda" &&
          new Date(r.date).getTime() >= openedAtMs,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kassaId, openedAtMs, open],
  );
  const scopedWithdrawals = React.useMemo(
    () =>
      MOCK_WITHDRAWALS.filter(
        (w) => w.kassaId === kassaId && new Date(w.date).getTime() >= openedAtMs,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kassaId, openedAtMs, open],
  );
  const movements = React.useMemo(
    () => MOCK_SHIFT_CASH_MOVEMENTS.filter((m) => m.shiftId === shift.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shift.id, open],
  );

  const dashboard = React.useMemo(() => buildDashboard(scopedReceipts), [scopedReceipts]);

  const withdrawnCashUZS = scopedWithdrawals.reduce((s, w) => s + w.cash, 0);
  const movementNet = (code: string) =>
    movements.reduce(
      (s, m) => (m.currency === code ? s + (m.type === "kirim" ? m.amount : -m.amount) : s),
      0,
    );
  const expectedCashUZS = dashboard.cash - withdrawnCashUZS + movementNet("UZS");

  const expectedCurrencyNative = (code: string) => {
    const sales = dashboard.currenciesByCode[code] ?? 0;
    const withdrawn = scopedWithdrawals.reduce(
      (s, w) => s + (w.currencies.find((c) => c.code === code)?.amount ?? 0),
      0,
    );
    return sales - withdrawn + movementNet(code);
  };

  const expectedCard = dashboard.card;
  const expectedTransfer = dashboard.transfer + dashboard.wallet;

  const [cashActual, setCashActual] = React.useState("");
  const [cashCurrencyRows, setCashCurrencyRows] = React.useState<CurrencyRow[]>([]);
  const [cashChecked, setCashChecked] = React.useState(false);
  const [cashResult, setCashResult] = React.useState<ShiftPaymentCheck | null>(null);
  const [cashNote, setCashNote] = React.useState("");

  const [cardActual, setCardActual] = React.useState("");
  const [cardChecked, setCardChecked] = React.useState(false);
  const [cardResult, setCardResult] = React.useState<ShiftPaymentCheck | null>(null);
  const [cardNote, setCardNote] = React.useState("");

  const [leftover, setLeftover] = React.useState("");
  const [code, setCode] = React.useState("");

  const canEditLeftover = !!myKassa?.allowSelfLeftover;

  React.useEffect(() => {
    if (!open) return;
    const codes = Array.from(new Set<string>(["USD", ...Object.keys(dashboard.currenciesByCode)]));
    setCashActual(String(Math.round(expectedCashUZS)));
    setCashCurrencyRows(
      codes.map((c) => ({ code: c, amount: String(Math.round(expectedCurrencyNative(c))) })),
    );
    setCashChecked(false);
    setCashResult(null);
    setCashNote("");
    setCardActual(String(Math.round(expectedCard)));
    setCardChecked(false);
    setCardResult(null);
    setCardNote("");
    setLeftover(String(Math.round(myKassa?.defaultLeftover ?? 0)));
    setCode("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const updateCashCurrencyRow = (idx: number, patch: Partial<CurrencyRow>) => {
    setCashCurrencyRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    setCashChecked(false);
  };
  const addCashCurrencyRow = () => {
    setCashCurrencyRows((prev) => [
      ...prev,
      { code: nextCurrencyCode(prev.map((r) => r.code)), amount: "" },
    ]);
    setCashChecked(false);
  };
  const removeCashCurrencyRow = (idx: number) => {
    setCashCurrencyRows((prev) => prev.filter((_, i) => i !== idx));
    setCashChecked(false);
  };

  const checkCash = () => {
    const currencies = cashCurrencyRows.map((row) => {
      const expected = expectedCurrencyNative(row.code);
      const actual = parseFloat(row.amount) || 0;
      return { code: row.code, expected, actual, diff: actual - expected };
    });
    const actualUZS = parseFloat(cashActual) || 0;
    const expectedTotalSom =
      expectedCashUZS +
      cashCurrencyRows.reduce((s, r) => s + expectedCurrencyNative(r.code) * rateOf(r.code), 0);
    const actualTotalSom =
      actualUZS + currencies.reduce((s, r) => s + r.actual * rateOf(r.code), 0);
    setCashResult({
      expected: expectedTotalSom,
      actual: actualTotalSom,
      diff: actualTotalSom - expectedTotalSom,
      currencies,
      checkedAt: new Date().toISOString(),
    });
    setCashChecked(true);
  };

  const checkCard = () => {
    const actual = parseFloat(cardActual) || 0;
    setCardResult({
      expected: expectedCard,
      actual,
      diff: actual - expectedCard,
      checkedAt: new Date().toISOString(),
    });
    setCardChecked(true);
  };

  const canClose = cashChecked && cardChecked;

  const reset = () => {
    setCashActual("");
    setCashCurrencyRows([]);
    setCashChecked(false);
    setCashResult(null);
    setCashNote("");
    setCardActual("");
    setCardChecked(false);
    setCardResult(null);
    setCardNote("");
    setLeftover("");
    setCode("");
  };

  const close = () => {
    if (!canClose) {
      toast.error("Avval naqd va karta tekshiruvini yakunlang");
      return;
    }
    if (!code.trim()) {
      toast.error("Tasdiqlash kodini kiriting");
      return;
    }
    if (cashResult && Math.abs(cashResult.diff) >= DIFF_EPSILON && !cashNote.trim()) {
      toast.error("Naqd kamomat/ortiqcha sababini yozing");
      return;
    }
    if (cardResult && Math.abs(cardResult.diff) >= DIFF_EPSILON && !cardNote.trim()) {
      toast.error("Karta nomuvofiqlik sababini yozing");
      return;
    }

    const leftoverAmount = parseFloat(leftover) || 0;
    const countedTotal = cashResult?.actual ?? 0;
    const transferAmount = Math.max(0, Math.round(countedTotal - leftoverAmount));
    const closedAt = new Date().toISOString();

    shift.status = "yopiq";
    shift.closedAt = closedAt;
    shift.cash = cashResult ?? undefined;
    shift.card = cardResult ?? undefined;
    shift.transferTotal = expectedTransfer;
    shift.cashNote = cashNote.trim() || undefined;
    shift.cardNote = cardNote.trim() || undefined;

    // Legacy "CashClose" yozuvi — Kassalar balansi va bot hisobotlari shu arrayni o'qiydi.
    const expensesSum = scopedWithdrawals.reduce(
      (s, w) => s + w.cash + w.cardAmount + w.currencies.reduce((cs, c) => cs + c.amount, 0),
      0,
    );
    const legacy: CashClose = {
      id: `KY-${Date.now()}`,
      date: closedAt,
      cashier: settings.username,
      kassaId,
      cash: parseFloat(cashActual) || 0,
      cards: [{ type: "Terminal", amount: parseFloat(cardActual) || 0 }],
      currencies: cashCurrencyRows.map((r) => ({
        code: r.code,
        amount: parseFloat(r.amount) || 0,
      })),
      shortage: cashResult && cashResult.diff < 0 ? Math.abs(cashResult.diff) : 0,
      leftInRegister: leftoverAmount,
      expenses: expensesSum,
      totalSales: dashboard.total,
      note: [cashNote.trim(), cardNote.trim()].filter(Boolean).join(" · ") || undefined,
    };
    MOCK_CASH_CLOSES.push(legacy);

    if (transferAmount > 0 && kassaId && asosiy) {
      const now = new Date().toISOString();
      const txId = `KT-${Date.now()}`;
      MOCK_KASSA_TRANSACTIONS.push({
        id: `${txId}-out`,
        kassaId,
        date: now,
        type: "chiqim",
        amount: transferAmount,
        note: "Smena yopilishi — asosiy kassaga o'tkazma",
        cashier: settings.username,
        counterpartKassaId: asosiy.id,
        counterpartKassaName: asosiy.name,
      });
      MOCK_KASSA_TRANSACTIONS.push({
        id: `${txId}-in`,
        kassaId: asosiy.id,
        date: now,
        type: "kirim",
        amount: transferAmount,
        note: `${myKassa?.name ?? ""} smenasi yopildi`,
        cashier: settings.username,
        counterpartKassaId: kassaId,
        counterpartKassaName: myKassa?.name,
      });
    }

    toast.success("Smena muvaffaqiyatli yopildi");
    reset();
    onClosed();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Smenani yakunlash / Kassani yopish
            {myKassa && (
              <span className="ml-1 font-normal text-muted-foreground">— {myKassa.name}</span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Jami tushum (smena davomida)
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-primary">
            {formatSom(dashboard.total)}
          </div>
        </div>

        {/* 1. Naqd */}
        <div className="space-y-2 rounded-lg border p-3">
          <Label className="text-sm font-semibold">1. Naqd</Label>
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/60">
                <tr className="text-xs uppercase text-muted-foreground">
                  <th className="px-3 py-2 text-left">Valyuta</th>
                  <th className="px-3 py-2 text-right">Kutilgan</th>
                  <th className="px-3 py-2 text-center">Sanalgan</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t">
                  <td className="px-3 py-2 font-medium">Naqd (so'm)</td>
                  <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                    {formatSom(expectedCashUZS)}
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      value={cashActual}
                      onChange={(e) => {
                        setCashActual(e.target.value);
                        setCashChecked(false);
                      }}
                      placeholder="0"
                      className="mx-auto h-8 w-32 text-center font-semibold"
                    />
                  </td>
                  <td></td>
                </tr>
                {cashCurrencyRows.map((row, idx) => (
                  <tr key={idx} className="border-t">
                    <td className="px-3 py-2 font-medium">
                      <Select
                        value={row.code}
                        onValueChange={(v) => updateCashCurrencyRow(idx, { code: v })}
                      >
                        <SelectTrigger className="h-8 w-24">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CURRENCY_OPTIONS.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {Math.round(expectedCurrencyNative(row.code)).toLocaleString("uz-UZ")}
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        type="number"
                        value={row.amount}
                        onChange={(e) => updateCashCurrencyRow(idx, { amount: e.target.value })}
                        placeholder="0"
                        className="mx-auto h-8 w-32 text-center"
                      />
                    </td>
                    <td className="px-1 py-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => removeCashCurrencyRow(idx)}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t bg-muted/20 p-2">
              <Button size="sm" variant="outline" className="gap-1" onClick={addCashCurrencyRow}>
                <Plus className="h-3.5 w-3.5" />
                Valyuta qo'shish
              </Button>
            </div>
          </div>

          {cashChecked && cashResult ? (
            <>
              <CheckResultBanner
                diff={cashResult.diff}
                negativeLabel="Kamomat"
                positiveLabel="Ortiqcha (sababi keyin tekshiriladi)"
              />
              {Math.abs(cashResult.diff) >= DIFF_EPSILON && (
                <Textarea
                  value={cashNote}
                  onChange={(e) => setCashNote(e.target.value)}
                  placeholder={
                    cashResult.diff < 0
                      ? "Kamomat sababini yozing..."
                      : "Ortiqcha summa sababini yozing..."
                  }
                  rows={2}
                />
              )}
            </>
          ) : (
            <Button size="sm" variant="secondary" className="w-full" onClick={checkCash}>
              Tekshirish
            </Button>
          )}
        </div>

        {/* 2. Karta */}
        <div className="space-y-2 rounded-lg border p-3">
          <Label className="text-sm font-semibold">2. Karta</Label>
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-lg border bg-muted/20 p-2">
              <div className="text-[11px] text-muted-foreground">Tizim bo'yicha</div>
              <div className="text-sm font-bold tabular-nums">{formatSom(expectedCard)}</div>
            </div>
            <div className="flex-1">
              <Label className="mb-1 block text-[11px] text-muted-foreground">
                POS-terminal (Z-hisobot)
              </Label>
              <Input
                type="number"
                value={cardActual}
                onChange={(e) => {
                  setCardActual(e.target.value);
                  setCardChecked(false);
                }}
                placeholder="0"
                className="h-9"
              />
            </div>
          </div>

          {cardChecked && cardResult ? (
            <>
              <CheckResultBanner
                diff={cardResult.diff}
                negativeLabel="Nomuvofiqlik"
                positiveLabel="Nomuvofiqlik"
              />
              {Math.abs(cardResult.diff) >= DIFF_EPSILON && (
                <Textarea
                  value={cardNote}
                  onChange={(e) => setCardNote(e.target.value)}
                  placeholder="Nomuvofiqlik sababini yozing (internet uzilishi, texnik xato va h.k.)..."
                  rows={2}
                />
              )}
            </>
          ) : (
            <Button size="sm" variant="secondary" className="w-full" onClick={checkCard}>
              Tekshirish
            </Button>
          )}
        </div>

        {/* 3. O'tkazma */}
        <div className="space-y-2 rounded-lg border p-3">
          <Label className="text-sm font-semibold">3. O'tkazma (bank, Click, Payme, Uzum)</Label>
          <div className="flex items-center justify-between rounded-lg border bg-muted/20 p-2">
            <div>
              <div className="text-[11px] text-muted-foreground">Tizim bo'yicha</div>
              <div className="text-sm font-bold tabular-nums">{formatSom(expectedTransfer)}</div>
            </div>
            <Badge variant="outline" className="gap-1.5 border-success/40 text-success">
              <CircleCheck className="h-3.5 w-3.5" />
              Avtomatik tasdiqlangan
            </Badge>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm font-semibold">Kassada qoldiriladigan summa</Label>
            {!canEditLeftover && (
              <span className="text-xs text-muted-foreground">
                Admin belgilagan — o'zgartirib bo'lmaydi
              </span>
            )}
          </div>
          <Input
            type="number"
            value={leftover}
            onChange={(e) => canEditLeftover && setLeftover(e.target.value)}
            disabled={!canEditLeftover}
            placeholder="0"
            className="mt-2 h-9"
          />
        </div>

        <div className="rounded-lg border bg-card p-2.5">
          <div className="mb-1.5 flex items-center gap-2">
            <Lock className="h-4 w-4 text-muted-foreground" />
            <Label className="text-sm font-semibold">Tasdiqlash kod</Label>
          </div>
          <Input
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && canClose && close()}
            placeholder="••••"
            className="h-9"
          />
        </div>

        {!canClose && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="h-3.5 w-3.5" />
            Yopishdan oldin naqd va karta tekshiruvini yakunlang.
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Bekor
          </Button>
          <Button onClick={close} disabled={!canClose} className="gap-2">
            <Send className="h-4 w-4" />
            Smenani yakunlash
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
