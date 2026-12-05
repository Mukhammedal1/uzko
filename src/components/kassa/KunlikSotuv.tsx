import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  Search,
  Filter,
  Pencil,
  Printer,
  Trash2,
  Plus,
  Minus,
  Wifi,
  Eye,
  EyeOff,
  ChevronDown,
  Check,
  CalendarDays,
  Receipt as ReceiptIcon,
  HandCoins,
  CircleMinus,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RECEIPT_PRINT_FORMAT_OPTIONS, printSaleReceipt } from "@/lib/receipt-print";
import type { ReceiptPrintFormat } from "@/lib/app-context";
import {
  MOCK_RECEIPTS,
  MOCK_RECEIPT_EDIT_HISTORY,
  MOCK_EMPLOYEES,
  formatSom,
  buildDashboard,
  type Receipt,
} from "@/lib/mock-data";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { NasiyaSavdolar } from "@/components/kassa/NasiyaSavdolar";
import { KassadanPulChiqarish } from "@/components/kassa/KassadanPulChiqarish";
import { PeriodFilter, type PeriodFilterValue } from "@/components/shared/PeriodFilter";
import { useApp } from "@/lib/app-context";
import {
  filterOnlineOrders,
  onlineOrderTotal,
  onlineOrdersSummary,
  type OnlineOrderPeriod,
} from "@/lib/online-sales";
import { ShiftControls, PendingReceiptsPanel } from "@/components/kassa/ShiftManagement";

type DatePeriod = "bugun" | "hafta" | "oy" | "custom";

const DATE_PERIOD_OPTIONS: { value: DatePeriod; label: string }[] = [
  { value: "bugun", label: "Bugun" },
  { value: "hafta", label: "Oxirgi 7 kun" },
  { value: "oy", label: "Oxirgi 30 kun" },
  { value: "custom", label: "Istalgan davr" },
];

/** Demo ma'lumotlari 2026-05-07 sanasiga biriktirilgan, lekin haqiqiy vaqtda
 * yaratilgan yangi savdolar ham ko'rinishi kerak — shu uchun ikki "bugun"
 * atrofida (joriy sana va demo-sana) deraza hisoblanadi va birlashtiriladi. */
function isWithinRecentDays(d: Date, days: number) {
  const dayMs = 86_400_000;
  const anchors = [new Date(), new Date("2026-05-07")];
  return anchors.some((anchor) => {
    const end = new Date(
      anchor.getFullYear(),
      anchor.getMonth(),
      anchor.getDate(),
      23,
      59,
      59,
      999,
    );
    const start = new Date(end.getTime() - (days - 1) * dayMs);
    start.setHours(0, 0, 0, 0);
    return d >= start && d <= end;
  });
}

/** Cheklar ro'yxatidan kassa hisoboti (naqd/karta/valyuta taqsimoti) yig'adi —
 * umumiy "Kunlik sotuv" sahifasida ham, kassa-xususiy "Smenani yakunlash"
 * oynasida ham xuddi shu hisoblash ishlatiladi. */
function matchesReceiptQuery(r: Receipt, rawQuery: string) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const qDigits = q.replace(/\s/g, "");

  if (r.id.toLowerCase().includes(q)) return true;
  if (r.cashier.toLowerCase().includes(q)) return true;
  if (r.customerName && r.customerName.toLowerCase().includes(q)) return true;
  if (r.items.some((it) => it.name.toLowerCase().includes(q))) return true;
  if (qDigits && /^\d+$/.test(qDigits)) {
    if (String(Math.round(r.total)).includes(qDigits)) return true;
  }
  return false;
}

export function KunlikSotuv() {
  const { settings, updateSettings } = useApp();
  const [query, setQuery] = React.useState("");
  const [range, setRange] = React.useState<DateRange | undefined>();
  const [datePeriod, setDatePeriod] = React.useState<DatePeriod>("bugun");
  const [, force] = React.useState(0);
  const [editing, setEditing] = React.useState<Receipt | null>(null);
  const [deleting, setDeleting] = React.useState<Receipt | null>(null);
  const [viewMode, setViewMode] = React.useState<"oddiy" | "nasiya" | "online">("oddiy");
  const [showAmounts, setShowAmounts] = React.useState(true);
  const [showWithdraw, setShowWithdraw] = React.useState(false);

  // Faqat sana (yoki davr) bo'yicha — chek qidiruvi bunga ta'sir qilmasin,
  // shu tufayli yuqoridagi umumiy hisobot faqat sana o'zgarganda o'zgaradi.
  const dateFiltered = React.useMemo(() => {
    return MOCK_RECEIPTS.filter((r) => {
      if (r.customerType === "nasiya") return false;
      if (r.status === "kutilmoqda") return false;
      const d = new Date(r.date);
      if (datePeriod === "custom") {
        if (range?.from && range?.to) {
          return d >= range.from && d <= new Date(range.to.getTime() + 86_400_000 - 1);
        }
        return isWithinRecentDays(d, 1);
      }
      if (datePeriod === "hafta") return isWithinRecentDays(d, 7);
      if (datePeriod === "oy") return isWithinRecentDays(d, 30);
      return isWithinRecentDays(d, 1);
    });
  }, [datePeriod, range]);

  const filtered = React.useMemo(() => {
    return dateFiltered.filter((r) => matchesReceiptQuery(r, query));
  }, [dateFiltered, query]);

  const dashboard = React.useMemo(() => buildDashboard(dateFiltered), [dateFiltered]);

  const printReceiptAs = (r: Receipt, format: ReceiptPrintFormat) => {
    const ok = printSaleReceipt(r, format, {
      receiptSettings: settings.receiptSettings,
      showImages: settings.receiptSettings.nakladnoyShowImage,
    });
    if (!ok) toast.error("Chop etish oynasi ochilmadi");
  };

  const printFormat = settings.receiptPrintFormat ?? "savdo80";

  /** Asosiy Print tugmasi — doim tanlangan standart format bilan chop etadi. */
  const handlePrint = (r: Receipt) => printReceiptAs(r, printFormat);

  /** Formatni tanlash — shu format standart bo'lib saqlanadi va darhol chop etiladi. */
  const choosePrintFormat = (r: Receipt, format: ReceiptPrintFormat) => {
    updateSettings({ receiptPrintFormat: format });
    printReceiptAs(r, format);
  };

  const handleDelete = () => {
    if (!deleting) return;
    const idx = MOCK_RECEIPTS.findIndex((x) => x.id === deleting.id);
    if (idx >= 0) MOCK_RECEIPTS.splice(idx, 1);
    MOCK_RECEIPT_EDIT_HISTORY.unshift({
      id: `reh-${Date.now()}`,
      date: new Date().toISOString(),
      editedBy: settings.username,
      receiptId: deleting.id,
      action: "delete",
      oldTotal: deleting.total,
      newTotal: 0,
    });
    setDeleting(null);
    force((n) => n + 1);
    toast.success("Chek o'chirildi");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="grid gap-2 border-b bg-muted/10 p-3 md:grid-cols-3 xl:grid-cols-6">
        <DashboardCard
          label="Umumiy savdo"
          value={showAmounts ? formatSom(dashboard.total) : "••••••"}
          accent
          action={
            <button
              type="button"
              onClick={() => setShowAmounts((v) => !v)}
              className="text-muted-foreground hover:text-foreground"
              aria-label={showAmounts ? "Summani yashirish" : "Summani ko'rsatish"}
            >
              {showAmounts ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
          }
        />
        <DashboardCard
          label="Naqd pul"
          value={showAmounts ? formatSom(dashboard.cash) : "••••••"}
        />
        <DashboardCard
          label="Karta"
          value={showAmounts ? formatSom(dashboard.card) : "••••••"}
          subtitle={
            showAmounts && dashboard.card > 0
              ? `Humo ${formatSom(dashboard.humo)} · Uzcard ${formatSom(dashboard.uzcard)}`
              : undefined
          }
        />
        <DashboardCard
          label="Bank orqali o'tkazma"
          value={showAmounts ? formatSom(dashboard.transfer) : "••••••"}
        />
        <DashboardCard
          label="Hamyon (Click/Payme)"
          value={showAmounts ? formatSom(dashboard.wallet) : "••••••"}
        />
        <DashboardCard
          label="Valyuta (so'm)"
          value={showAmounts ? formatSom(dashboard.currency) : "••••••"}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b bg-card p-3">
        <div className="relative min-w-[260px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Chek raqami, sotuvchi, nasiyachi, mahsulot yoki summa bo'yicha qidirish..."
            className="h-9 pl-9 text-sm"
          />
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="icon" className="relative shrink-0" aria-label="Filtr">
              <Filter className="h-4 w-4" />
              {(viewMode !== "oddiy" || datePeriod !== "bugun") && (
                <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-primary ring-2 ring-background" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 overflow-hidden p-0" align="end">
            <div className="flex items-center gap-2 border-b bg-muted/40 px-3.5 py-2.5">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Filtr
              </span>
            </div>

            <div className="space-y-3 p-3">
              <div>
                <div className="mb-2 flex items-center gap-1.5 px-0.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <ReceiptIcon className="h-3.5 w-3.5" />
                  Chek turi
                </div>
                <Select
                  value={viewMode}
                  onValueChange={(v) => setViewMode(v as "oddiy" | "nasiya" | "online")}
                >
                  <SelectTrigger className="h-9 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="oddiy">
                      <span className="flex items-center gap-2">
                        <ReceiptIcon className="h-4 w-4 text-primary" />
                        Odatiy chek
                      </span>
                    </SelectItem>
                    <SelectItem value="nasiya">
                      <span className="flex items-center gap-2">
                        <HandCoins className="h-4 w-4 text-amber-600" />
                        Nasiya savdolar
                      </span>
                    </SelectItem>
                    <SelectItem value="online">
                      <span className="flex items-center gap-2">
                        <Wifi className="h-4 w-4 text-sky-600" />
                        Online savdolar
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {viewMode === "oddiy" && (
                <div className="-mx-3 border-t px-3 pt-3">
                  <div className="mb-2 flex items-center gap-1.5 px-0.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Kunlar bo'yicha
                  </div>
                  <Select
                    value={datePeriod}
                    onValueChange={(v) => {
                      const next = v as DatePeriod;
                      setDatePeriod(next);
                      if (next !== "custom") setRange(undefined);
                    }}
                  >
                    <SelectTrigger className="h-9 w-full text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DATE_PERIOD_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {datePeriod === "custom" && (
                    <div className="mt-2 flex justify-center rounded-lg border bg-muted/20">
                      <Calendar
                        mode="range"
                        selected={range}
                        onSelect={setRange}
                        numberOfMonths={1}
                        className={cn("p-2 pointer-events-auto")}
                      />
                    </div>
                  )}

                  {(datePeriod !== "bugun" || range) && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-1.5 w-full gap-1.5 text-muted-foreground"
                      onClick={() => {
                        setDatePeriod("bugun");
                        setRange(undefined);
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                      Tozalash (bugun)
                    </Button>
                  )}
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>
        <Button
          variant="outline"
          size="icon"
          title="Kassadan pul chiqarish"
          aria-label="Kassadan pul chiqarish"
          onClick={() => setShowWithdraw(true)}
        >
          <CircleMinus className="h-4 w-4" />
        </Button>
        <ShiftControls onChanged={() => force((n) => n + 1)} />
      </div>

      {viewMode === "oddiy" && <PendingReceiptsPanel onChanged={() => force((n) => n + 1)} />}

      {viewMode === "online" ? (
        <OnlineSalesHistoryPanel />
      ) : viewMode === "nasiya" ? (
        <div className="min-h-0 flex-1">
          <NasiyaSavdolar />
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur">
              <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 text-left font-semibold">Sotuvchi</th>
                <th className="px-3 py-2 text-left font-semibold">Chek raqami</th>
                <th className="px-3 py-2 text-right font-semibold">Summa</th>
                <th className="px-3 py-2 text-left font-semibold">Sana</th>
                <th className="w-40 px-3 py-2 text-center font-semibold">Amallar</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  className="cursor-pointer border-b hover:bg-muted/40"
                  onDoubleClick={() => setEditing(r)}
                >
                  <td className="px-3 py-2 font-medium">{r.sellerName ?? r.cashier}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.id}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">
                    {formatSom(r.total)}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {new Date(r.date).toLocaleString("uz-UZ")}
                    {r.editedAt && (
                      <div className="text-[10px] text-amber-600">
                        tahrir: {new Date(r.editedAt).toLocaleString("uz-UZ")}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8"
                        onClick={() => setEditing(r)}
                        aria-label="Tahrir"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8"
                        onClick={() => handlePrint(r)}
                        aria-label="Print"
                      >
                        <Printer className="h-4 w-4" />
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-6 px-0"
                            aria-label="Chek formatini tanlash"
                            title="Chek formati"
                          >
                            <ChevronDown className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-60">
                          <DropdownMenuLabel>Chek formati (standart)</DropdownMenuLabel>
                          {RECEIPT_PRINT_FORMAT_OPTIONS.map((opt) => (
                            <DropdownMenuItem
                              key={opt.value}
                              onSelect={() => choosePrintFormat(r, opt.value)}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-3.5 w-3.5",
                                  printFormat === opt.value ? "opacity-100" : "opacity-0",
                                )}
                              />
                              <div>
                                <div className="text-sm font-medium">{opt.label}</div>
                                <div className="text-[11px] text-muted-foreground">{opt.hint}</div>
                              </div>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleting(r)}
                        aria-label="O'chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    Cheklar topilmadi
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <EditReceiptDialog
        receipt={editing}
        onClose={() => {
          setEditing(null);
          force((n) => n + 1);
        }}
      />

      <Dialog open={showWithdraw} onOpenChange={setShowWithdraw}>
        <DialogContent className="flex max-h-[85dvh] max-w-4xl flex-col overflow-hidden p-0">
          <DialogHeader className="border-b px-4 py-3">
            <DialogTitle className="flex items-center gap-2">
              <CircleMinus className="h-5 w-5 text-primary" />
              Kassadan pul chiqarish
            </DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden">
            <KassadanPulChiqarish />
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Chekni o'chirish?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.id} — {deleting && formatSom(deleting.total)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>O'chirish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function OnlineSalesHistoryPanel() {
  const [period, setPeriod] = React.useState<PeriodFilterValue>("all");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [query, setQuery] = React.useState("");

  const rows = React.useMemo(
    () =>
      filterOnlineOrders({
        period: period as OnlineOrderPeriod,
        from,
        to,
        query,
      }),
    [from, period, query, to],
  );
  const summary = onlineOrdersSummary(rows);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="grid gap-2 border-b bg-muted/10 p-3 md:grid-cols-4">
        <DashboardCard label="Online zakazlar" value={`${summary.count} ta`} />
        <DashboardCard label="Online summa" value={formatSom(summary.total)} accent />
        <DashboardCard label="Tasdiqlangan" value={`${summary.confirmedCount} ta`} />
        <DashboardCard label="Bekor qilingan" value={`${summary.canceledCount} ta`} />
      </div>

      <div className="space-y-3 border-b bg-card p-3">
        <PeriodFilter
          value={period}
          onValueChange={setPeriod}
          from={from}
          to={to}
          onFromChange={setFrom}
          onToChange={setTo}
        />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Zakaz qiluvchi ismi, telefon raqam yoki zakaz raqami"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur">
            <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2 text-left font-semibold">Zakaz raqami</th>
              <th className="px-3 py-2 text-left font-semibold">Zakaz qiluvchi</th>
              <th className="px-3 py-2 text-left font-semibold">Telefon</th>
              <th className="px-3 py-2 text-right font-semibold">Summa</th>
              <th className="px-3 py-2 text-left font-semibold">Vaqt</th>
              <th className="px-3 py-2 text-left font-semibold">Holat</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((order) => (
              <tr key={order.id} className="border-b hover:bg-muted/40">
                <td className="px-3 py-2 font-mono text-xs font-bold text-primary">{order.id}</td>
                <td className="px-3 py-2 font-medium">{order.customerName}</td>
                <td className="px-3 py-2 text-muted-foreground">{order.customerPhone}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {formatSom(onlineOrderTotal(order))}
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {new Date(order.createdAt).toLocaleString("uz-UZ")}
                </td>
                <td className="px-3 py-2">
                  <span className="rounded-md border bg-muted/30 px-2 py-1 text-xs font-semibold">
                    {onlineStatusLabel(order.status)}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  Online zakaz topilmadi
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function onlineStatusLabel(status: string) {
  if (status === "pending") return "Yangi";
  if (status === "accepted") return "Qabul qilingan";
  if (status === "completed") return "Tasdiqlangan";
  if (status === "canceled") return "Bekor qilingan";
  return status;
}

function DashboardCard({
  label,
  value,
  accent,
  action,
  subtitle,
}: {
  label: string;
  value: string;
  accent?: boolean;
  action?: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <div
      className={
        accent
          ? "rounded-lg border border-primary/30 bg-primary/5 p-3 shadow-sm"
          : "rounded-lg border bg-card p-3 shadow-sm"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs text-muted-foreground">{label}</div>
        {action}
      </div>
      <div className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</div>
      {subtitle && (
        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{subtitle}</div>
      )}
    </div>
  );
}

function EditReceiptDialog({ receipt, onClose }: { receipt: Receipt | null; onClose: () => void }) {
  const { settings } = useApp();
  const [items, setItems] = React.useState(receipt?.items ?? []);
  const [cashier, setCashier] = React.useState(receipt?.cashier ?? "");

  React.useEffect(() => {
    setItems(receipt?.items ? receipt.items.map((it) => ({ ...it })) : []);
    setCashier(receipt?.cashier ?? "");
  }, [receipt]);

  if (!receipt) return null;

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const total = Math.max(0, subtotal - receipt.discount);

  const setQty = (idx: number, qty: number) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, qty: Math.max(0, qty) } : it)));
  };
  const removeRow = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const save = () => {
    const r = MOCK_RECEIPTS.find((x) => x.id === receipt.id);
    if (r) {
      const oldTotal = r.total;
      const changes: { field: string; label: string; oldValue: string; newValue: string }[] = [];
      receipt.items.forEach((oldItem) => {
        const newItem = items.find((it) => it.productId === oldItem.productId);
        const newQty = newItem?.qty ?? 0;
        if (newQty !== oldItem.qty) {
          changes.push({
            field: "qty",
            label: oldItem.name,
            oldValue: `${oldItem.qty} ${oldItem.unit}`,
            newValue: `${newQty} ${oldItem.unit}`,
          });
        }
      });

      const trimmedCashier = cashier.trim();
      if (trimmedCashier && trimmedCashier !== r.cashier) {
        changes.push({
          field: "cashier",
          label: "Sotuvchi",
          oldValue: r.cashier,
          newValue: trimmedCashier,
        });
        const matchedEmployee = MOCK_EMPLOYEES.find((e) => e.name === trimmedCashier);
        r.cashier = trimmedCashier;
        r.employeeId = matchedEmployee?.id ?? r.employeeId;
        r.employeeName = matchedEmployee?.name ?? trimmedCashier;
      }

      r.items = items.filter((it) => it.qty > 0);
      r.subtotal = r.items.reduce((s, it) => s + it.price * it.qty, 0);
      r.total = Math.max(0, r.subtotal - r.discount);
      r.editedAt = new Date().toISOString();

      MOCK_RECEIPT_EDIT_HISTORY.unshift({
        id: `reh-${Date.now()}`,
        date: r.editedAt,
        editedBy: settings.username,
        receiptId: r.id,
        action: "edit",
        oldTotal,
        newTotal: r.total,
        changes,
      });
    }
    toast.success("Chek tahrirlandi");
    onClose();
  };

  return (
    <Dialog open={!!receipt} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Chek tahrirlash — {receipt.id}</DialogTitle>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label>Kassir (to'lovni qabul qilgan)</Label>
          <Select
            value={MOCK_EMPLOYEES.some((e) => e.name === cashier) ? cashier : "__custom__"}
            onValueChange={(v) => {
              if (v !== "__custom__") setCashier(v);
            }}
          >
            <SelectTrigger className="h-9 w-full text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {!MOCK_EMPLOYEES.some((e) => e.name === cashier) && cashier && (
                <SelectItem value="__custom__">{cashier}</SelectItem>
              )}
              {MOCK_EMPLOYEES.map((e) => (
                <SelectItem key={e.id} value={e.name}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="max-h-[400px] overflow-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60">
              <tr className="text-xs uppercase text-muted-foreground">
                <th className="px-3 py-2 text-left">Tovar</th>
                <th className="px-3 py-2 text-right">Narx</th>
                <th className="px-3 py-2 text-center">Miqdor</th>
                <th className="px-3 py-2 text-right">Jami</th>
                <th className="w-10"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={idx} className="border-b">
                  <td className="px-3 py-2">{it.name}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatSom(it.price)}</td>
                  <td className="px-3 py-2">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => setQty(idx, it.qty - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <input
                        type="number"
                        value={it.qty}
                        onChange={(e) => setQty(idx, parseFloat(e.target.value) || 0)}
                        className="h-7 w-14 rounded border bg-background px-1 text-center text-xs tabular-nums"
                      />
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => setQty(idx, it.qty + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">
                    {formatSom(it.price * it.qty)}
                  </td>
                  <td className="px-3 py-2">
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => removeRow(idx)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between rounded-md bg-primary/5 px-4 py-2">
          <span className="text-sm text-muted-foreground">Yangi jami:</span>
          <span className="text-lg font-bold text-primary tabular-nums">{formatSom(total)}</span>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Bekor
          </Button>
          <Button onClick={save}>Saqlash</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
