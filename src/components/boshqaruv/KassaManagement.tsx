import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
import { Switch } from "@/components/ui/switch";
import { Plus, Landmark, Wallet, Settings2, UserRound, Clock, Ban } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-context";
import {
  MOCK_KASSALAR,
  MOCK_KASSA_TRANSACTIONS,
  MOCK_EMPLOYEES,
  kassaBalance,
  formatSom,
  type Kassa,
} from "@/lib/mock-data";

const ASSIGNABLE_EMPLOYEES = MOCK_EMPLOYEES.filter((e) => e.source !== "device");
const NONE = "__none__";

type FormState = {
  name: string;
  start: string;
  leftover: string;
  allowSelf: boolean;
  employeeId: string;
  shiftStart: string;
  shiftEnd: string;
  canWithdraw: boolean;
  maxWithdraw: string;
};

const emptyForm = (): FormState => ({
  name: "",
  start: "",
  leftover: "",
  allowSelf: false,
  employeeId: NONE,
  shiftStart: "",
  shiftEnd: "",
  canWithdraw: true,
  maxWithdraw: "",
});

export function KassaManagement() {
  const { settings, updateSettings } = useApp();
  const [, force] = React.useState(0);
  const refresh = () => force((n) => n + 1);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<FormState>(emptyForm());

  const [editingKassa, setEditingKassa] = React.useState<Kassa | null>(null);
  const [editForm, setEditForm] = React.useState<FormState>(emptyForm());

  const asosiy = MOCK_KASSALAR.find((k) => k.kind === "asosiy")!;
  const qoshimchalar = MOCK_KASSALAR.filter((k) => k.kind === "qoshimcha");
  /** Xodimga biriktirilmagan ("umumiy") qo'shimcha kassa — bir vaqtda faqat bittasi bo'lishi
   * mumkin, aks holda qaysi kassaning umumiy ekani aniq bo'lmay qoladi. */
  const umumiyKassa = qoshimchalar.find((k) => !k.assignedEmployeeId);

  /** Xodimga kassa biriktirilganda, shu xodimning qurilmasi(lari) avtomatik shu
   * kassaga ulanadi — chek oqimi (sotuv/smena) shu kassaga yoziladi. */
  const bindEmployeeDevices = (employeeId: string, kassaId: string) => {
    if (!employeeId || employeeId === NONE) return;
    const affected = settings.devices.some((d) => d.employeeId === employeeId);
    if (!affected) return;
    updateSettings({
      devices: settings.devices.map((d) =>
        d.employeeId === employeeId ? { ...d, kassaId } : d,
      ),
    });
  };

  const employeeName = (id?: string) =>
    id ? MOCK_EMPLOYEES.find((e) => e.id === id)?.name : undefined;

  const createKassa = () => {
    const name = createForm.name.trim();
    if (!name) {
      toast.error("Kassa nomini kiriting");
      return;
    }
    const employeeId = createForm.employeeId === NONE ? undefined : createForm.employeeId;
    if (!employeeId && umumiyKassa) {
      toast.error("Umumiy kassa allaqachon mavjud", {
        description: `"${umumiyKassa.name}" — faqat bitta umumiy (biriktirilmagan) kassa bo'lishi mumkin. Yangi kassani xodimga biriktiring.`,
      });
      return;
    }
    const id = `kassa-${Date.now()}`;
    MOCK_KASSALAR.push({
      id,
      name,
      kind: "qoshimcha",
      createdAt: new Date().toISOString(),
      defaultLeftover: parseFloat(createForm.leftover) || 0,
      allowSelfLeftover: createForm.allowSelf,
      assignedEmployeeId: employeeId,
      shiftStart: createForm.shiftStart || undefined,
      shiftEnd: createForm.shiftEnd || undefined,
      canWithdraw: createForm.canWithdraw,
      maxWithdrawPerDay: createForm.canWithdraw
        ? parseFloat(createForm.maxWithdraw) || undefined
        : undefined,
    });
    const start = parseFloat(createForm.start) || 0;
    if (start > 0) {
      MOCK_KASSA_TRANSACTIONS.push({
        id: `KT-${Date.now()}`,
        kassaId: id,
        date: new Date().toISOString(),
        type: "kirim",
        amount: start,
        note: "Boshlang'ich balans",
        cashier: settings.username,
      });
    }
    if (employeeId) bindEmployeeDevices(employeeId, id);
    toast.success("Kassa yaratildi");
    setCreateOpen(false);
    setCreateForm(emptyForm());
    refresh();
  };

  const openEdit = (k: Kassa) => {
    setEditingKassa(k);
    setEditForm({
      name: k.name,
      start: "",
      leftover: String(k.defaultLeftover ?? 0),
      allowSelf: !!k.allowSelfLeftover,
      employeeId: k.assignedEmployeeId ?? NONE,
      shiftStart: k.shiftStart ?? "",
      shiftEnd: k.shiftEnd ?? "",
      canWithdraw: k.canWithdraw ?? true,
      maxWithdraw: k.maxWithdrawPerDay ? String(k.maxWithdrawPerDay) : "",
    });
  };

  const saveEdit = () => {
    if (!editingKassa) return;
    const name = editForm.name.trim();
    if (!name) {
      toast.error("Kassa nomini kiriting");
      return;
    }
    const employeeId = editForm.employeeId === NONE ? undefined : editForm.employeeId;
    if (!employeeId && umumiyKassa && umumiyKassa.id !== editingKassa.id) {
      toast.error("Umumiy kassa allaqachon mavjud", {
        description: `"${umumiyKassa.name}" — faqat bitta umumiy (biriktirilmagan) kassa bo'lishi mumkin.`,
      });
      return;
    }
    editingKassa.name = name;
    editingKassa.defaultLeftover = parseFloat(editForm.leftover) || 0;
    editingKassa.allowSelfLeftover = editForm.allowSelf;
    editingKassa.assignedEmployeeId = employeeId;
    editingKassa.shiftStart = editForm.shiftStart || undefined;
    editingKassa.shiftEnd = editForm.shiftEnd || undefined;
    editingKassa.canWithdraw = editForm.canWithdraw;
    editingKassa.maxWithdrawPerDay = editForm.canWithdraw
      ? parseFloat(editForm.maxWithdraw) || undefined
      : undefined;
    if (employeeId) bindEmployeeDevices(employeeId, editingKassa.id);
    toast.success("Kassa sozlamalari saqlandi");
    setEditingKassa(null);
    refresh();
  };

  return (
    <div className="space-y-4">
      {/* Asosiy kassa — standart holatda hamma sotuvchi uchun */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Landmark className="h-4 w-4" />
          {asosiy.name}
        </div>
        <div className="mt-1 text-2xl font-bold tabular-nums text-primary">
          {formatSom(kassaBalance(asosiy.id))}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          Hech qanday qo'shimcha kassa biriktirilmagan sotuvchilar uchun standart (asosiy) kassa
          bo'lib ishlaydi.
        </div>
      </div>

      {/* Qo'shimcha kassalar */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-sm font-semibold text-muted-foreground">Qo'shimcha kassalar</div>
          <Button
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() => {
              const form = emptyForm();
              if (umumiyKassa) form.employeeId = ASSIGNABLE_EMPLOYEES[0]?.id ?? NONE;
              setCreateForm(form);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Kassa qo'shish
          </Button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {qoshimchalar.map((k) => {
            const balance = kassaBalance(k.id);
            const ownerName = employeeName(k.assignedEmployeeId);
            return (
              <div key={k.id} className="flex flex-col gap-2 rounded-xl border bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Wallet className="h-4 w-4 text-muted-foreground" />
                    {k.name}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => openEdit(k)}
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="text-xl font-bold tabular-nums">{formatSom(balance)}</div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>Qoldiq: {formatSom(k.defaultLeftover ?? 0)}</span>
                  {ownerName && (
                    <span className="flex items-center gap-1">
                      <UserRound className="h-3 w-3" />
                      {ownerName} — to'liq javobgar
                    </span>
                  )}
                  {(k.shiftStart || k.shiftEnd) && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {k.shiftStart || "—"}–{k.shiftEnd || "—"}
                    </span>
                  )}
                  {k.canWithdraw === false ? (
                    <span className="flex items-center gap-1 text-destructive">
                      <Ban className="h-3 w-3" />
                      Harajat taqiqlangan
                    </span>
                  ) : k.maxWithdrawPerDay ? (
                    <span>Kunlik chiqim limiti: {formatSom(k.maxWithdrawPerDay)}</span>
                  ) : null}
                </div>
              </div>
            );
          })}
          {qoshimchalar.length === 0 && (
            <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground sm:col-span-2">
              Qo'shimcha kassa yo'q. "Kassa qo'shish" tugmasi orqali yarating.
            </div>
          )}
        </div>
      </div>

      <KassaFormDialog
        open={createOpen}
        title="Yangi kassa"
        form={createForm}
        onChange={setCreateForm}
        onCancel={() => setCreateOpen(false)}
        onSubmit={createKassa}
        submitLabel="Yaratish"
        blockedUmumiyName={umumiyKassa?.name}
      />

      <KassaFormDialog
        open={!!editingKassa}
        title={editingKassa ? `${editingKassa.name} — sozlamalar` : ""}
        form={editForm}
        onChange={setEditForm}
        onCancel={() => setEditingKassa(null)}
        onSubmit={saveEdit}
        submitLabel="Saqlash"
        isEdit
        blockedUmumiyName={
          umumiyKassa && umumiyKassa.id !== editingKassa?.id ? umumiyKassa.name : undefined
        }
      />
    </div>
  );
}

function KassaFormDialog({
  open,
  title,
  form,
  onChange,
  onCancel,
  onSubmit,
  submitLabel,
  isEdit,
  blockedUmumiyName,
}: {
  open: boolean;
  title: string;
  form: FormState;
  onChange: (next: FormState) => void;
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel: string;
  isEdit?: boolean;
  /** Boshqa kassa allaqachon "umumiy" (biriktirilmagan) bo'lsa — shu kassaning nomi.
   * Berilsa, "Biriktirilmagan — umumiy" tanlovi bloklanadi. */
  blockedUmumiyName?: string;
}) {
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    onChange({ ...form, [key]: value });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Kassa nomi</Label>
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Masalan: 2-do'kon kassasi"
              autoFocus
            />
          </div>

          {!isEdit && (
            <div className="space-y-1.5">
              <Label>Boshlang'ich balans (ixtiyoriy)</Label>
              <Input
                type="number"
                value={form.start}
                onChange={(e) => set("start", e.target.value)}
                placeholder="0"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Sotuvchiga biriktirish{blockedUmumiyName ? "" : " (ixtiyoriy)"}</Label>
            <Select value={form.employeeId} onValueChange={(v) => set("employeeId", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE} disabled={!!blockedUmumiyName}>
                  Biriktirilmagan — umumiy
                </SelectItem>
                {ASSIGNABLE_EMPLOYEES.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name} — {e.role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-xs text-muted-foreground">
              {blockedUmumiyName
                ? `"${blockedUmumiyName}" allaqachon umumiy kassa — bir vaqtda faqat bitta umumiy kassa bo'lishi mumkin, shuning uchun bu kassani xodimga biriktirish shart.`
                : "Tanlangan xodim shu kassaga to'liq javobgar bo'ladi — uning qurilmasi avtomatik shu kassaga ulanadi, chek oqimi shu kassa orqali o'tadi."}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>Smena boshlanishi</Label>
              <Input
                type="time"
                value={form.shiftStart}
                onChange={(e) => set("shiftStart", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Smena tugashi</Label>
              <Input
                type="time"
                value={form.shiftEnd}
                onChange={(e) => set("shiftEnd", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Standart qoldiq summasi</Label>
            <Input
              type="number"
              value={form.leftover}
              onChange={(e) => set("leftover", e.target.value)}
              placeholder="0"
            />
            <div className="text-xs text-muted-foreground">
              Smena yopilganda kassada shu summa qoldiriladi, qolgani asosiy kassaga o'tadi.
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-2.5">
            <Label className="text-sm">Kassir qoldiqni o'zi o'zgartira oladi</Label>
            <Switch checked={form.allowSelf} onCheckedChange={(v) => set("allowSelf", v)} />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-2.5">
            <Label className="text-sm">Kassadan harajat (chiqim) qila oladi</Label>
            <Switch checked={form.canWithdraw} onCheckedChange={(v) => set("canWithdraw", v)} />
          </div>

          {form.canWithdraw && (
            <div className="space-y-1.5">
              <Label>Kunlik maksimal chiqim summasi (ixtiyoriy)</Label>
              <Input
                type="number"
                value={form.maxWithdraw}
                onChange={(e) => set("maxWithdraw", e.target.value)}
                placeholder="Cheklovsiz"
              />
              <div className="text-xs text-muted-foreground">
                Bo'sh qoldirilsa — chiqim summasiga cheklov qo'yilmaydi.
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Bekor
          </Button>
          <Button onClick={onSubmit}>{submitLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
