# UZKO — loyiha haqida

## MUHIM KONTEKST (eng avval shuni tushunib ol)

**Bu loyiha FAQAT FRONTEND. Backend yo'q.** Hamma narsa mock (soxta) data bilan
ishlaydi — haqiqiy server, haqiqiy database, haqiqiy API yo'q.

Bu loyiha **"vibe coding" orqali** qilingan — foydalanuvchi professional dasturchi
emas. Maqsad haqiqiy backend/arxitektura yozish emas, balki **real dasturchilarga
UI/UX, funksionallik va oqimlarni vizual tarzda ko'rsatib berish**. Ya'ni bu —
spesifikatsiya/prototip, production kod emas.

Shu sababli:
- Kod sifatiga "production-grade" talab bilan qaramang — ba'zi joylarda demo-data
  qo'lbola aralashtirilgan, state management markazlashmagan, persistence yo'q.
  Bu **ataylab** shunday — maqsad oqimni ko'rsatish, mustahkam backend qurish emas.
- Yangi funksiya qo'shishda ham xuddi shu uslubga mos ravishda (mock-data.ts ichida
  massiv sifatida, data-actions.ts orqali) davom ettirish kerak — real backend
  integratsiyasi alohida, kelajakdagi bosqich.
- UI/UX qarorlarini o'zgartirishdan oldin, bu qarorlar **ataylab shunday qilingan
  bo'lishi mumkinligini** hisobga oling (pastdagi "UI/UX qarorlari" bo'limiga qarang).

Loyihada ikkita audit/reference hujjat bor (ildizda): `uzko-dizayn-tizimi.pdf`
(dizayn tizimi — ranglar/shrift/spacing) va `UZKO_ERP_audit.pdf` (funksional
audit — nima yetishmayotgani). Ularning xulosalari pastda jamlangan.

## Tech stack

- **React 19** + **TanStack Start/Router** (fayl-asosli routing, `src/routes/*.tsx`)
- **TanStack Query**, **TanStack Virtual** (virtualized list'lar uchun)
- **Vite 8** + `nitro` (SSR/server adapter) — build: `npm run build`, dev: `npm run dev`
- **Tailwind CSS v4** + **shadcn/ui** (style: "new-york", base color: slate, prefix yo'q)
  — `components.json` ga qarang. Ikonlar: **lucide-react**.
- **Radix UI** primitives (`@radix-ui/react-*`) — dialog, select, tabs, popover va h.k.
- **react-hook-form** + **zod** — formalar uchun
- **recharts** — grafiklar/chartlar
- **date-fns** — sana ishlash
- **sonner** — toast bildirishnomalar (**yagona** ruxsat etilgan usul, pastga qarang)
- **xlsx** (Excel import/export), **jspdf** + **jspdf-autotable** (PDF eksport),
  **jsbarcode** (shtrix-kod generatsiyasi), **html2canvas**
- **vitest** — testlar (`npm run test`), alohida `vitest.config.ts`
- Path alias: `@/*` → `src/*`
- Repo tili: **o'zbek** — route/komponent nomlari, UI matnlari o'zbekcha. Kod
  izohlari/o'zgaruvchi nomlari aralash (ba'zan rus/ingliz atamalari ham bor:
  "Spravochnik", "Prixod", "Nasiya").

## Papka strukturasi

```
src/
  routes/           — TanStack Router fayl-asosli sahifalar (quyida jadval)
  components/
    sotuv/          — klassik POS/kassir ekrani komponentlari (/ route)
    kassa/          — kassa operatsiyalari (/kassa)
    tovarlar/       — tovar/ombor boshqaruvi (/tovarlar)
    mijozlar/       — mijozlar bazasi (/mijozlar)
    yetkazib-beruvchilar/ — ta'minotchilar (/yetkazib-beruvchilar)
    xodimlar/       — xodimlar (/xodimlar)
    umumiy/         — hisobotlar/dashboard (/umumiy)
    boshqaruv/      — admin/boshqaruv paneli (/boshqaruv)
    sozlamalar/     — shaxsiy sozlamalar (/sozlamalar)
    shared/         — umumiy dialog/komponentlar (debt payment, customer search va h.k.)
    ui/             — shadcn/ui primitivlari (qo'lda tahrir qilinmaydi, shadcn CLI orqali)
  features/pos/     — ALOHIDA, muqobil "POS UI" (touch/kiosk skin) — pastga qarang
  lib/              — "backend" simulatsiyasi: mock-data, data-actions, context'lar
  hooks/            — custom hook'lar (fullscreen, mobile detect, ui-scale)
  styles.css        — Tailwind + CSS-o'zgaruvchilar (dizayn tizimi manbai)
docs/schema-mapping.md — Telegram admin-bot uchun mock-data → kontseptsiya xaritasi
uzko-dizayn-tizimi.pdf  — CSS'dan chiqarilgan dizayn tizimi hujjati
UZKO_ERP_audit.pdf      — loyihaning funksional audit/gap-analiz hujjati
```

## Sahifalar va oqimlar

| Route | Nima ko'rsatadi | Vazifasi |
|---|---|---|
| `/` | `TopBar` + `SaleCart` + `ProductsBrowser` + `BottomBar`/`SaleTabsBar` (klassik sotuv), yoki tugma orqali `features/pos/PosPage` ("POS UI" rejimi) | Asosiy kassa/checkout ekrani. Bir nechta parallel "Sotuv N" tab'lari, nasiya savdo, chegirma, bir martalik tovar, onlayn buyurtmalar, qaytarish/almashtirish. |
| `/kassa` | Tab'lar: Kunlik sotuv, Kassadan pul chiqarish, Kassa tarixi, Kassalar | Kassa operatsiyalari: kunlik hisobot, naqd pul chiqarish, tarix, ko'p kassali boshqaruv. |
| `/tovarlar` | Tab'lar: Barcha tovarlar, Prixod, Sanoq, Talab qilingan tovarlar, Tarix; `TovarQoshish` — tovar qo'shish rejimi | Tovar/ombor: katalog, kirim (prixod), inventarizatsiya/sanoq, mijoz so'rovlari, tarix. |
| `/mijozlar` | Tab'lar: oddiy / nasiya / sodiq mijozlar (~3000 qator, eng katta komponent) | Mijozlar bazasi: oddiy mijoz chek tarixi + SMS/bot yuborish, nasiya (qarz) mijozlar + limit/obyektlar, sodiq mijozlar (cashback/chegirma kartasi). |
| `/yetkazib-beruvchilar` | Ta'minotchi kartalari (~2250 qator) | Ta'minotchi qarz/to'lov kuzatuvi, naklad/chek chop etish, Excel/PDF eksport. |
| `/xodimlar` | Xodimlar ro'yxati (~950 qator) | Rol, maosh/avans/bonus/jarima, ish staji, xodim bo'yicha savdo, PIN-kod identifikatsiya (sotuvni yakunlashda ishlatiladi). |
| `/umumiy` | Tab'lar: Tovar holati, Savdo analizi, Kirim-chiqim analizi, Kursni yangilash | Hisobot/dashboard: ombor salomatligi (ABC-tahlil), savdo tahlili + davr taqqoslash, daromad/xarajat diagrammasi, valyuta kursini yangilash. |
| `/boshqaruv` | Yon panel: Chek ko'rinishi, Umumiy tahrirlash, Qurilmalar, Integratsiya | Admin: chek shabloni dizayneri (jonli oldindan ko'rish), spravochnik CRUD (ombor/kategoriya/xarajat turi/joy/birlik), qurilma/terminal ruxsatlari, Telegram bot integratsiyasi (Gemini API key maydoni bilan). |
| `/sozlamalar` | Yon panel: User, Interface, Language | Shaxsiy profil: login, 4-raqamli kod, UI scale, tema, til (uz lotin/kirill, ru, en). |
| `/login`, `/register` | Alohida auth sahifalari (TopBar/BottomBar yo'q) | Telefon+parol orqali kirish; ro'yxatdan o'tish: F.I.Sh, kompaniya, telefon, parol, rol. To'liq client-side mock auth. |
| `__root.tsx` | `AppProvider` → `AdminBotRuntime` → `UiScaleProvider` → `AuthProvider` → `AuthGate` → `Outlet` | Hamma route'ni (login/register'dan tashqari) auth bilan himoyalaydi; `LoadingScreen` (animatsiyali SVG logo) auth/route o'tishlarida ko'rsatiladi (flicker oldini olish uchun min 350ms). |

### UI/UX qarorlari (ataylab qilingan, o'zgartirishdan oldin bilib oling)

- **Shell patterni**: har bir authenticated sahifa = `TopBar` + `<main>` + `BottomBar`
  + `Toaster`. `boshqaruv`/`sozlamalar` esa yon panel (sidebar-section) layout ishlatadi.
- **Tab-sifatida-tugmalar**: ko'pchilik sahifa sub-bo'limlarni almashtirish uchun
  oddiy `Button` qatoridan foydalanadi (Radix `Tabs` primitividan emas) — izchil, lekin
  `ui/tabs.tsx` kam joyda ishlatiladi.
- **Dialog'lar hamma joyda**: deyarli barcha ikkinchi darajali oqimlar (sotuvni
  yakunlash, chegirma, qarz to'lovi, qurilma qo'shish, shtrix-kod chop etish, excel
  import, tovar auditi, onlayn savdo, qaytarish/almashtirish) katta Radix
  `Dialog`/`AlertDialog` modal sifatida, alohida route emas.
- **Bir nechta parallel sotuv tab'lari**: `SaleTabsBar` orqali kassir bir vaqtda
  bir nechta "Sotuv N" savatini yuritishi mumkin (har birida o'z tovarlari,
  chegirmasi, valyutasi).
- **Shtrix-kod skanerlash simulyatsiyasi**: qidiruv input'i skaner o'rnini bosadi —
  aniq shtrix-kod moslik yoki yagona matn moslik + Enter → savatga avtomatik qo'shiladi.
  POS UI'da "Skaner tayyor" yashil nuqta indikatori bor.
- **Narx-sifatida-qidiruv**: qidiruvga raqam yozib Shift+Enter bosish — o'sha narxda
  bir martalik "Yangi tovar" qo'shadi.
- **Ko'p valyuta**: `MOCK_RATES` (UZS/USD/RUB/EUR) orqali barcha narx/to'lov hisob-
  kitoblari valyutaga mos. To'lov qatorida qo'lda/avtomatik kurs indikatori bor.
- **Chegirma cheklovi**: `preventBelowCost` belgisi bo'lgan tovarlar uchun tannarxdan
  past chegirma bloklanadi (toast orqali maksimal ruxsat etilgan chegirma ko'rsatiladi).
- **Xodim PIN-kod tasdig'i**: sotuvni yakunlashda xodim kodi (`MOCK_EMPLOYEES`ga
  qarshi tekshiriladi) — sotuvni kassirga bog'lash uchun.
- **Klaviatura qisqa yo'llari**: F1–F3 to'lov turi, F2 qidiruvga fokus, F7 yangi
  nasiyachi, Enter tasdiqlash, Esc bekor qilish.
- **Excel orqali ommaviy import**: `ExcelYuklashModal` — ustunlarni avtomatik aniqlash
  (uz/ru kalit so'zlar bo'yicha), qator-bo'yicha validatsiya, sahifalash.
- **Bildirishnoma qoidasi (dizayn tizimidan)**: FAQAT `sonner` toast ishlatiladi —
  native `alert()`/`confirm()` yoki boshqa toast kutubxonasi **ishlatilmaydi**
  (mobil'da yomon ko'rinishi sababli, ataylab taqiqlangan). Qaytarib bo'lmaydigan
  amallar (masalan, mijozni o'chirish) uchun esa toast emas, `AlertDialog`
  (Ha/Yo'q tasdiq) ishlatiladi.
- **Z-index qoidasi**: yangi floating element (dropdown/tooltip/popover) `z-50`dan
  past bo'lmasligi kerak, aks holda Dialog/Select ostida qolib qoladi.
- **Mobil input qoidasi**: 1024px dan past ekranlarda input/select/textarea shrifti
  `16px !important` (iOS Safari avtomatik zoom qilishining oldini olish uchun).
- **Spacing**: barcha bo'shliqlar 4px ga bo'linadigan bo'lishi kerak (Tailwind
  standart scale). Border-radius bazasi `0.625rem` (10px), boshqa radiuslar shundan
  formula bilan hisoblanadi.

### `sotuv` vs `features/pos` — ikkisi ham JONLI, biri "o'lik kod" emas

`src/routes/index.tsx` default holda klassik `sotuv/*` komponentlarni ko'rsatadi,
lekin `SaleCart`dagi "POS UI" tugmasi butun asosiy maydonni `features/pos/PosPage`
(touch/kiosk, karta-grid, virtualized) bilan almashtiradi. Ikkisi ham bitta
`FinalizeSaleDialog` → `finalizeSaleCore` → `addSaleReceipt` pipeline'idan foydalanadi.

**Muhim nomuvofiqlik**: ikki savat **bir xil state emas** — klassik UI o'z
`sales` (SaleSession[]) massivini, POS UI esa alohida `usePosCart` reducer'ini
saqlaydi. "POS UI" tugmasini bosish joriy savatni ko'chirmaydi — bitta UI'da
kiritilgan tovar ikkinchisida ko'rinmaydi. Bu real backend integratsiyasidan oldin
hal qilinishi kerak bo'lgan funksional nomuvofiqlik (audit hujjatida ham #5 muammo
sifatida qayd etilgan — ikki parallel sotuv interfeysi qaysi asosiy ekanligi aniq emas).

### To'liq ishlangan biznes-oqimlar (UI'da tayyor)

- **Kassa smenasi**: `Kassalar` (qo'shimcha kassa yaratish/sozlash, kassalar orasida
  pul o'tkazish) va `KassaYopish` (smenani yopish: naqd/karta/valyuta sanash, tanqislik
  avtomatik hisoblanadi, tasdiq kodi talab qilinadi).
- **Nasiya savdo**: `FinalizeSaleDialog`da "Nasiya" tanlash → `NasiyachiPicker`
  (qidiruv/so'nggi/muddati o'tgan/toza filtrlar), muddat presetlari (7/15/30/custom),
  qisman oldindan to'lov, limitdan oshganda tasdiq so'raladi, ko'p-"obyekt" bo'yicha
  qarz taqsimoti (masalan, qurilish obyektiga bog'langan qarz).
- **Qarzdorlikni yopish**: `QarzdorlikniYopish`/`DebtPaymentDialog` — mijoz va
  ta'minotchi qarzini yopish, ko'p valyutali to'lov taqsimoti (`lib/debt-payment.ts`
  — `allocatePayment()`), qisman to'lov, qoldiqni "avans" yoki "qaytim" sifatida
  belgilash.
- **Qaytarish/almashtirish**: `TovarQaytarish` — pulga qaytarish yoki almashtirish-
  krediti (localStorage'da `PendingReturnExchange` sifatida saqlanadi, keyingi
  sotuvda avtomatik ishlatiladi), cheksiz/cheklangan jazo foizi.
- **Onlayn savdo**: `OnlineSalesDialog` — Telegram-bot buyurtmalar qutisini simulyatsiya
  qiladi (kutilmoqda/qabul qilindi/bekor/yakunlandi), xaritada joylashuv, "haqiqiy
  sotuvga aylantirish" `FinalizeSaleDialog`ni qayta ishlatadi.
- **Talab qilingan tovarlar**: `RequestedProductButton` — mijozning yo'q tovar
  so'rovini qayd qilish; `TalabQilinganTovarlar`da guruhlash/Excel/PDF eksport.
- **Narx yangilash**: `NarxYangilash` (bitta tovar, tannarx asosida ustama %
  kalkulyatori) va `KursYangilash` (valyuta kursi o'zgarganda barcha xorijiy
  valyutadagi tovar narxlarini avtomatik qayta hisoblash).
- **Tovar auditi/sanoq**: `Sanoq` — inventarizatsiya (hamma/ombor bo'yicha/tanlab),
  tanqislik/aniqlik bahosi (A'lo/Yaxshi/O'rtacha/Yomon/Rasvo); `ProductAuditDialog`
  bitta tovarning to'liq sotuv/qaytarish/tahrir tarixini ko'rsatadi.
- **Qurilma/terminal ruxsatlari**: `DevicePermissions` — har bir qurilma uchun
  granular ruxsat to'plami (`PERMISSION_GROUPS`), QR orqali "qurilma ulash" oqimi.

### Nomuvofiq / yarim tugallangan narsalar (bilib qo'yish kerak)

- **`UmumiyDashboard`da "egasiz" komponentlar**: `DashboardJamlanma.tsx`,
  `Hisobot.tsx`, `MijozlarBazasi.tsx`, `SotuvQaytishHisobotlari.tsx`
  (`src/components/umumiy/`) hech qaysi tab'ga ulanmagan — eski versiya yoki
  rejalashtirilgan-lekin-ulanmagan hisobotlar bo'lishi mumkin.
- **Qattiq kodlangan demo-data aralashtirilgan**: `KirimChiqimAnalizi.tsx`da
  `DEMO_INCOME`/`DEMO_EXPENSE` literal massivlari diagrammani to'ldirish uchun
  haqiqiy `MOCK_*` data bilan birlashtirilgan — bu ataylab, grafikni bo'sh
  ko'rinmasligi uchun.
- **"Demo chek"**: `DemoReceiptDialog` "*** DEMO — TO'LANMAGAN ***" chekini chop
  etadi (narx-tekshirish funksiyasi) — real backendda saqlanishi kerakmi, qaror
  talab qiladi.
- **Chop etish faqat `window.print()`** — haqiqiy chek-printer/ESC-POS integratsiyasi
  yo'q; `label-print.ts` shtrix-kodlarni client-side SVG sifatida generatsiya qiladi.
- **Telegram bot integratsiyasi real** (mock emas!) — `lib/telegram.ts` haqiqiy
  `api.telegram.org`ga so'rov yuboradi, agar sozlamalarda haqiqiy bot token bo'lsa.
  Gemini AI yordamchi bot ham qisman ulangan (`lib/bot/ai/agent.ts`). Bu qism
  "prototip" emas, productionga yaqin — ehtiyotkorlik bilan tekshiring.

## Mock data — "backend" qanday simulyatsiya qilingan

Hamma data `src/lib/mock-data.ts`da (2930 qator) — oddiy JS massivlari
(`export const MOCK_X: T[] = [...]`), **real database yo'q**. Komponentlar bu
massivlarni to'g'ridan-to'g'ri o'qiydi va `src/lib/data-actions.ts` (1286 qator)
orqali mutatsiya qiladi (push/unshift/splice — massiv **shu o'zi** "database").

**Faqat 3 joy `localStorage`/`sessionStorage`ga yozadi** (qolgani reload'da
yo'qoladi): `app-context.tsx` (sozlamalar, kalit: `uzko_settings`),
`auth-context.tsx` (fake foydalanuvchilar, **parollar plain-text** — faqat
prototip uchun, production'ga shu holda chiqmasligi kerak), `saved-products.ts`.

### Asosiy entity'lar (barchasi `mock-data.ts`da)

- **Product** — narx/tannarx (valyuta bilan), `vitrinaQty` (vitrina) +
  `omborQty` (ombor) alohida kuzatiladi, `variants` (rang/o'lcham), `isKomplekt`
  (to'plam/kit — komponentlardan live hisoblanadi).
- **CreditCustomer** ("nasiyachi") — limit/qarz, `objects` (obyekt bo'yicha qarz),
  `receipts` — append-only to'lov/sotuv ledger'i.
- **LoyalCustomer** ("sodiq") — cashback % va balansi, chegirma %.
- **RegularCustomer** ("oddiy") — faqat ism/telefon directory.
- **Receipt** / **ReturnReceipt** — chek qatorlari, `paymentBreakdown`
  (naqd/karta/o'tkazma/hamyon + valyuta).
- **Employee** — rol, maosh turi (`fixed`/`fixed_plus_sales`), 4-raqamli kod.
- **Kassa/KassaTransaction** — balans on-the-fly hisoblanadi (saqlanmaydi).
- **MoneyOperation** — birlashtirilgan ledger (mijoz to'lovi YOKI ta'minotchi
  to'lovi), ko'p-valyutali qatorlar, qoldiq (`leftovers`).
- **StockCount** — inventarizatsiya, delta-based tahrir (keyingi sotuvlar
  yo'qolmasligi uchun).
- Audit massivlari (**soft-delete emas, alohida log**): `EditedProductHistory`,
  `EditedReceiptHistory`, `ProductHistoryEditLog`.

Valyuta: `Currency = string`, barcha hisob-kitob `MOCK_RATES` (UZS=1 baza) orqali.

**Demo data generatsiyasi**: qo'lda yozilgan "seed" data + `generateDemo*()`
funksiyalari (deterministik, index-based — `Math.random()` emas, shu uchun
reload'da barqaror) orqali yuzlab qo'shimcha yozuv yaratiladi
(`seedPresentationDemoData()`, module load paytida bir marta ishlaydi).

### State management

- **AppContext**: oddiy `useState<AppSettings>` + localStorage yozish. Reducer/
  Redux/Zustand yo'q. I18n (uz/uz_cyr/ru/en) + DOM-MutationObserver asosidagi
  "auto-translate" hack ham shu yerda.
- **AuthContext**: alohida context, fake hisoblar massivi.
- **mock-data.ts massivlari React state'ida EMAS** — bu eng katta cheklov:
  markazlashgan store/event bus yo'q, shuning uchun bir komponent mutatsiya
  qilganda boshqa komponentlar avtomatik qayta render bo'lmaydi (har biri o'z
  snapshot'ini oladi). Real backend qo'shilganda bu qatlam React Query/server-state
  bilan almashtiriladi.
- **data-actions.ts** — eng yaqin "fake API layer": `addSaleReceipt`,
  `recordDebtPayment`, `settleDebtPayment`, `applyStockCount` va h.k. — sinxron
  funksiyalar, lekin allaqachon `{ok, error}` discriminated-union natija shaklida
  — bu REST/RPC javobiga oson aylanadi.

### Diqqat talab qiladigan biznes-mantiq

- **`allocatePayment()`** (`lib/debt-payment.ts`) — valyutaga nisbatan neytral
  to'lov taqsimoti, **pure function**, frontend va (agar bo'lsa) backend bir xil
  natija olishi uchun ikkisi ham shu funksiyani chaqirishi kerak (izohda ochiq
  yozilgan). Noto'g'ri/yo'q FX kursida **butunlay bloklaydi** (qisman silent
  convert yo'q) — bu testlar bilan eng batafsil tekshirilgan qism, kelajakdagi
  backend endpoint uchun deyarli spec sifatida qarash mumkin.
- **Weighted-average cost** (`applyPurchaseToProduct()`) — har bir kirimda
  qayta hisoblanadi; izohda aytilgan: real backendda bu **bitta tovar qatori
  bo'yicha lock ichida tranzaksiya** bo'lishi kerak.
- **Discount**: bitta tovar — bitta active discount, `syncExpiredDiscounts()`
  app load paytida bir marta ishlaydi (cron yo'qligi uchun ataylab shunday).

### Testlar (`vitest`, faqat pure-function/biznes-qoida, komponent test yo'q)

- `debt-payment.test.ts` / `-integration.test.ts` — `allocatePayment`/
  `settleDebtPayment` to'liq qamrab olingan (ko'p valyuta, qisman to'lov, FX xato).
- `bot/period.test.ts` — Asia/Tashkent (UTC+5, DST yo'q) sana chegaralari.
- `bot/reports.test.ts`, `bot/pdf.test.ts` — hisobot invariant'lari, PDF generatsiya
  smoke-test.

## Kelgusida backend qo'shilganda e'tiborga olinishi kerak bo'lganlar

Bu bo'lim `UZKO_ERP_audit.pdf` va `docs/schema-mapping.md`dagi topilmalarga
asoslangan — **eng muhimidan boshlab**:

1. **Persistence yo'q (eng kritik)** — qo'shilgan tovar/sotuv/qarz/mijoz reload'da
   yo'qoladi. Audit buni "tizim hozirgi holatda real biznesda ishlatib
   bo'lmaydi" deb baholagan. Yechim: `MOCK_*` state'ni real backend+DB bilan
   almashtirish (localStorage vaqtincha yechim, asosiy yechim emas).
2. **Tannarx tarixi yo'q** — `ReceiptItem` sotuv payti narxini saqlaydi, lekin
   **sotuv paytidagi tannarxni emas**. Hozirgi foyda hisob-kitobi joriy
   `costPrice`dan foydalanadi — agar tannarx keyin o'zgarsa, eski davr foyda
   hisoboti **noto'g'ri** bo'ladi. Taklif qilingan yechim: `ReceiptItem`ga
   `costPriceAtSale` maydonini qo'shish (hali qilinmagan).
3. **Kirillcha qidiruv ishlamaydi** — "цемент" kabi kirill matn lotin "Sement"ni
   topmaydi (0 natija). O'zbek bozori uchun bu **jiddiy, "nice-to-have" emas**
   talab. Yechim: kirill→lotin normalizatsiya + fuzzy/typo-tolerant qidiruv
   (hozir oddiy `.includes()` substring matching).
4. **Bekor qilingan sotuv (cancelled sale) tushunchasi yo'q** — `Receipt`da
   `cancelled` maydoni yo'q; `MOCK_RECEIPT_EDIT_HISTORY`da "delete" action bor,
   lekin u haqiqatda `MOCK_RECEIPTS`dan o'chirish/hisobotdan chiqarishga
   ulanmagan.
5. **Kategoriya alohida maydon emas** — hozir "kategoriya" aslida `warehouse`
   (ombor) bilan bir xil ishlatiladi; bot/qidiruv filtrlari aslida ombor bo'yicha
   filtrlaydi. Real backendda alohida category/brand maydoni kerak.
6. **Bir martalik kirim (prixod) qatori** — hozir bitta sessiyada faqat bitta
   tovar qatori kiritiladi; haqiqiy hisob-fakturalar ko'p qatorli bo'ladi —
   bu takrorlanishga olib keladi (audit yuqori-ustuvor deb baholagan).
7. **Tovar yaratish → keyin kirim qilish** ikki bosqichli jarayon — kirim
   oldidan tovar mavjud bo'lishi shart, bu ishqalanish yaratadi.
8. **Granular ruxsat yo'q** — qurilma darajasida `PermissionKey[]` bor, lekin
   masalan "profit ko'rish ruxsati" kabi nozik ruxsatlar yo'q (taklif qilingan:
   `"bot.viewProfit"` kabi kalit).
9. **Multi-tenant/`tenant_id` yo'q** — bitta do'kon uchun mo'ljallangan; agar
   UZKO ko'p-filial bo'lsa, bu qayta ko'rib chiqilishi kerak.
10. **ID generatsiyasi** — client-side `Date.now()`/ketma-ket hisoblash orqali,
    concurrency'ga chidamli emas — real backend ID generatsiyasini o'z zimmasiga
    olishi kerak.
11. **Ikki parallel sotuv interfeysi** (`sotuv/*` vs `features/pos/*`) — qaysi
    biri asosiy ekanligi aniq emas, state ikkisida sinxron emas (yuqoridagi
    bo'limga qarang) — birini tanlash/sinxronlash kerak.
12. **Auth to'liq mock** — plaintext parollar, localStorage session. Real
    backend bilan almashtirilganda to'liq qayta yozilishi kerak (hozirgi holat
    xavfsizlik namunasi emas).

**Audit umumiy bahosi**: UX/interfeys prototip sifati 7.5/10, production/backend
tayyorligi **3.0/10**. Console xatolar yo'q (kod sifati toza), `tsc`da 2 ta
oldindan mavjud (pre-existing) type xato bor (`OnlineSalesDialog` va mock-data),
build buzilmaydi.

## Dizayn tizimi eslatmalari (`uzko-dizayn-tizimi.pdf`dan, CSS'dan chiqarilgan)

- Asosiy rang (primary): `#0c33a0` (ko'k). Destructive: `#e7000b`. Success:
  `#036a34`. Dark mode — `.dark` klass orqali, barcha ranglar teskari.
- Shrift: Tailwind default sans-stack (maxsus font ulanmagan).
- Border-radius bazasi: `0.625rem` (10px).
- Spacing: 4px ga bo'linadigan qiymatlar; mobil (≤1024px) va kichik telefon
  (≤640px)da padding kichrayadi.
- Bildirishnoma: faqat `sonner` (yuqorida UI/UX bo'limida batafsil).
- UI turli zoom darajalarida (60/80/100/160%) ham ishlashi tekshirilgan va
  tolerant bo'lishi kerak.
