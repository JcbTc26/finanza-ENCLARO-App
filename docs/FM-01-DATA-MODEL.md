# FM-01 — Financial Manager: data model

Status: **simplified by FM-UX-01. Nothing is implemented.** Companion of the [specification](FM-01-FINANCIAL-MANAGER-SPEC.md).

## Conventions

- Money is integer euro cents (`src/lib/questionnaire/money.ts`, same `MAX_CENTS`).
- Unknown is `null`, never zero.
- Months are `YYYY-MM`. **There are no payment dates.**
- Ids are random UUIDs.
- Budgets, totals and balances are computed, never stored.

## Entities

```ts
type Month = string; // YYYY-MM

type Kind = 'income' | 'expense' | 'saving' | 'debtPayment';

type Frequency =
  | 'weekly'
  | 'fortnightly'
  | 'monthly'
  | 'quarterly'
  | 'halfYearly'
  | 'yearly'
  | 'pays14'
  | 'once';

interface Settings {
  schemaVersion: 1;
  scope: 'personal' | 'household';
  consent: { version: number; givenAt: string };
  startingBalance: { month: Month; amount: number } | null;
  lastBackupAt: string | null;
}

/** The only thing the person has to create. */
interface Line {
  id: string;
  kind: Kind;
  concept: string;
  amount: number | null;
  frequency: Frequency;
  createdIn: Month;
  // Optional
  months?: number[]; // 1–12: payment month(s); absent means not known
  year?: number; // one-off movements with a month
  varies?: boolean;
  categoryId?: string;
  endsIn?: Month;
  investment?: boolean; // savings only
  target?: { amount: number; month?: Month }; // savings only
}

/** Only exists when the person changes or confirms a month. */
interface MonthRecord {
  lineId: string;
  month: Month;
  planned?: number | null;
  actual?: number;
}

interface Category {
  id: string;
  builtIn: string | null;
  name: string | null;
}
```

## Derived values

| Value             | Rule                                                                            |
| ----------------- | ------------------------------------------------------------------------------- |
| Month amount      | Weekly, fortnightly, monthly: monthly equivalent. Others: full, in their months |
| No payment month  | Yearly total and average only                                                   |
| Yearly total      | Exact yearly cents of each line, plus adjustments                               |
| Monthly average   | `monthlyFromAnnual` of the yearly total                                         |
| Set aside a month | Ceiling of amount ÷ months left, for yearly expenses with a month               |
| Month-end balance | Starting balance + margin − savings, month by month                             |

## Invariants

1. A `null` amount makes every total that uses it incomplete.
2. `actual` is only what the person typed or confirmed.
3. Editing a line changes future months; months with a record keep it.
4. Savings are not expenses.

## Storage and backup

IndexedDB database `enclaro-manager`, created only after consent: stores `settings`, `lines`, `monthRecords` (key `[lineId, month]`) and `categories`.

The backup file has a readable header and an encrypted body:

```json
{
  "format": "enclaro.manager.backup",
  "schemaVersion": 1,
  "kdf": { "name": "PBKDF2", "hash": "SHA-256", "iterations": 0, "salt": "…" },
  "cipher": { "name": "AES-GCM", "iv": "…" },
  "data": "…"
}
```

The iteration count is set at implementation time from current security guidance. Restoring: check size and format, decrypt, validate with Zod, show a summary, confirm, replace inside one transaction.

Migrations are one pure function per version, used for both the database and old backups.

## From the assessment

| Assessment              | Line                                 |
| ----------------------- | ------------------------------------ |
| Income per adult        | Income, with its declared frequency  |
| Expense categories      | Expense, monthly                     |
| Annual expenses         | Expense, yearly, no month            |
| Debt instalments        | Debt payment                         |
| Available cash          | Starting balance, offered separately |
| Ranges                  | The person chooses one figure        |
| Unknown or not answered | Nothing                              |
