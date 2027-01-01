# FM-01 — Financial Manager: data model

Status: **implemented in `src/lib/manager` (schema version 1).** Companion of the [specification](FM-01-FINANCIAL-MANAGER-SPEC.md).

## Conventions

- Money is integer euro cents (`src/lib/questionnaire/money.ts`, same `MAX_CENTS`).
- Unknown is `null`, never zero.
- Months are `YYYY-MM`. **There are no payment dates.**
- Ids are random UUIDs.
- Budgets, totals and balances are computed, never stored.

## Entities

The source of truth is the Zod schema in `src/lib/manager/model.ts`.

```ts
type Month = string; // YYYY-MM
type Kind = 'income' | 'expense' | 'saving' | 'debt';
type Frequency =
  | 'weekly'
  | 'fortnightly'
  | 'monthly'
  | 'quarterly'
  | 'halfYearly'
  | 'yearly'
  | 'pays14'
  | 'once';

interface Dataset {
  schemaVersion: 1;
  settings: {
    scope: 'personal' | 'household';
    consent: { version: number; givenAt: string };
    lastBackupAt: string | null;
  };
  lines: Line[]; // at most 500
  records: MonthRecord[]; // at most 20 000, one per line and month
}

/** The only thing the person has to create. */
interface Line {
  id: string;
  kind: Kind;
  concept: string;
  amount: number | null;
  frequency: Frequency;
  from: Month; // first month it counts
  // Optional
  endsIn?: Month;
  payMonth?: number; // 1–12, quarterly, half-yearly and yearly
  extraMonths?: number[]; // the two extra payments of pays14
  onceIn?: Month; // one-off movements
  varies?: boolean;
  investment?: boolean; // savings only
  category?: string; // free text
}

/** Only exists when the person changes or confirms a month. */
interface MonthRecord {
  lineId: string;
  month: Month;
  planned?: number | null;
  actual?: number;
}
```

Not in version 1: starting balance and savings targets (they will need a migration).

## Derived values

| Value             | Rule                                                                            |
| ----------------- | ------------------------------------------------------------------------------- |
| Month amount      | Weekly, fortnightly, monthly: monthly equivalent. Others: full, in their months |
| No payment month  | Yearly total and average only                                                   |
| Yearly total      | Exact yearly cents of each line, plus adjustments                               |
| Monthly average   | `monthlyFromAnnual` of the yearly total                                         |
| Set aside a month | Ceiling of amount ÷ months left, for yearly expenses with a month               |

## Invariants

1. A `null` amount makes every total that uses it incomplete.
2. `actual` is only what the person typed or confirmed.
3. A new amount or frequency applies from the current month; earlier months keep their planned figure. Filling in a payment month applies to the whole line.
4. Savings are not expenses, and debt payments are their own kind. Transfers between own accounts are not movements.
5. A recurring payment without a month counts its whole year if the line is active at any time in it.

## Storage and backup

IndexedDB database `enclaro-manager`, created only after consent. One object store holds one record, `{ data: Dataset, revision }`: every write is atomic and a writer with an old revision is refused. The database is not encrypted.

At this size (hundreds of lines) a single document is enough; separate stores would be a migration.

The backup file has a readable header and an encrypted body:

```json
{
  "format": "enclaro.manager.backup",
  "schemaVersion": 1,
  "exportedAt": "…",
  "kdf": {
    "name": "PBKDF2",
    "hash": "SHA-256",
    "iterations": 600000,
    "salt": "…"
  },
  "cipher": { "name": "AES-GCM", "iv": "…" },
  "data": "…"
}
```

The header is authenticated with the data. Restoring: check size and format, decrypt, validate with Zod, show a summary, confirm, replace inside one transaction.

Migrations are one pure function per version, used for both the database and old backups.

## From the assessment

| Assessment              | Line                                 |
| ----------------------- | ------------------------------------ |
| Income per adult        | Income, with its declared frequency  |
| Expense categories      | Expense, monthly                     |
| Annual expenses         | Expense, yearly, no month            |
| Debt instalments        | Debt payment                         |
| Available cash          | Not copied (no starting balance yet) |
| Ranges                  | The person chooses one figure        |
| Unknown or not answered | Nothing                              |
