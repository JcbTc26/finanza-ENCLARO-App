# FM-01 — Financial Manager: specification

Status: **simplified by FM-UX-01. FM-02, FM-03, FM-04 (monthly and annual budget) and FM-06 implemented locally (1 January 2027), disabled in public builds.** Financial evolution shows planned against actual; not yet built: starting balance, month-end balance and savings targets (FM-07, FM-08). The calendar, formerly FM-04, is now FM-10.

Companion documents: [data model](FM-01-DATA-MODEL.md), [user experience](FM-01-UX.md), [TEMVI interoperability](INT-01-TEMVI-INTEGRATION.md) (future, optional).

## Purpose

Help an ordinary person, not an accountant, know what comes in, what goes out and how the year looks. Adding a movement takes a concept, an amount and a frequency. The budgets build themselves.

It records and projects what the person declares. It does not recommend products or investments, does not score and does not invent thresholds, dates or figures.

## Initial scope

- Four sections: **Home, Budget, Financial evolution, Settings**.
- Personal or household budget.
- Income, expenses, savings or investment, and debt payments, kept apart.
- Recurring and one-off movements; optional payment months.
- Monthly and annual budgets generated automatically, adjustable month by month.
- Planned versus actual, typed as one figure per line and month.
- Optional savings targets and starting balance.
- Optional categories, including the person's own.
- Reuse of the current assessment, with consent.
- Local storage, encrypted backup, restore and deletion.
- Spanish (es-ES) and English (en-GB).

## Out of the initial scope

Calendar and agenda; reminders; payment dates; daily cash-flow forecast; individual transaction tracking; several accounts; per-person breakdown; advanced onboarding settings; CSV export; TEMVI integration; bank connections, accounts, backend, sync.

Payment dates and a daily forecast can return later as optional additions. **Consequence of leaving them out:** ENCLARO can warn that a month does not add up, not that money will run short on a given day within a month.

## Rules

### Adding a movement

The person picks **Ingreso, Gasto, Ahorro** or **Deuda** and fills in:

| Field     | Required | Notes                                                                                       |
| --------- | -------- | ------------------------------------------------------------------------------------------- |
| Concept   | Yes      | Free text                                                                                   |
| Amount    | Yes      | May be marked "no lo sé"; totals then show as incomplete                                    |
| Frequency | Yes      | Weekly, fortnightly, monthly, quarterly, half-yearly, yearly, 14 payments (income), one-off |

Optional, and shown only when they apply or under "Más opciones":

| Field                   | Shown for                                            |
| ----------------------- | ---------------------------------------------------- |
| Payment month           | Quarterly, half-yearly, yearly, 14 payments, one-off |
| "Varies" (aprox.)       | Any                                                  |
| Category                | Any                                                  |
| End month               | Recurring                                            |
| Investment              | Savings                                              |
| Target amount and month | Savings                                              |

### Automatic budgets

- Weekly, fortnightly and monthly movements appear in every month at their monthly equivalent (existing method: yearly amount ÷ 12).
- Less frequent movements appear in full in their payment months. Quarterly and half-yearly follow from the first month chosen.
- **Without a payment month** they count in the yearly total and in the monthly average, and are listed apart as "sin mes asignado". They are never placed in a month.
- Yearly totals are computed from exact yearly amounts, not by adding rounded months.
- Margin = income − expenses − debt payments. Savings and investment show what is done with it.

### Adjusting and recording

- A month can change its planned figure without changing the others.
- "Real" is one figure per line and month. "Fue como estaba previsto" confirms a whole month.
- A month with no real figure is "sin confirmar"; it is never assumed.

### Helpful figures, with no extra data

- A yearly expense with a month shows how much to set aside each month: amount ÷ months left, rounded up to the cent.
- A savings line with a target shows what is still missing; with a target month, the monthly amount needed.
- With a starting balance, Financial evolution shows the balance at the end of each month and marks the first one below zero. Without it, only monthly margins.

### Reusing the assessment

Offered from the diagnosis, in the same session, after an explicit choice. A preview lists the lines to create and the person selects them. Ranges must be turned into one figure; unknown values are not copied; no payment month is guessed; the name, habits and other adults' personal answers are never copied.

## Architecture decisions

**AD-1. Same stack, separate module.** Page `/gestor`, its own React island, pure domain in `src/lib/manager`. The assessment does not change.

**AD-2. IndexedDB behind a storage port**, so a native app can use SQLite later.

**AD-3. Assessment stays in memory.** The manager stores only after consent. Declining writes nothing.

**AD-4. Browser storage is not safe storage.** It can be [evicted](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria); Safari has deleted it after [seven days of use without visiting the site](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/). Request persistent storage, never promise permanence, and ship encrypted backup and restore with the first stored figure.

**AD-5. One encrypted backup format.** Password-protected file using the browser's Web Crypto (PBKDF2 and AES-GCM). A forgotten password cannot be recovered. A wrong password or an invalid file changes nothing.

**AD-6. Deletion is complete.** One action removes the database; downloaded backups and PDFs remain, and the screen says so.

**AD-7. Migrations are forward-only, transactional and tested.** A backup from a newer version is refused.

**AD-8. Offline-first, no network.** Files precached by the existing service worker; `connect-src 'none'` stays.

**AD-9. No new dependencies.** IndexedDB, Web Crypto, Zod (already present) and the current message catalogue are enough.

## Risks

| Risk                                            | Mitigation                                                           |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| The browser deletes the data                    | AD-4; show the date of the last backup                               |
| A change of domain hides stored data            | No real use before the final domain; backup and restore              |
| Data unencrypted on the device                  | Say so at consent; only backups are encrypted                        |
| A monthly view hides a shortfall within a month | Say that the view is monthly                                         |
| A monthly average read as a real month          | Label it "media"; list what has no month                             |
| Legal: tailored information on credit           | Record and project only; part of [LEGAL-01](LEGAL-01-PREPARATION.md) |

## Phases

Local development was approved before FINAL-RELEASE; publishing was not. Identifiers follow the [roadmap](ROADMAP.md).

**First release**

| Phase | Delivers                                                                                  | Acceptance criteria                                                                                                                                                                  |
| ----- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FM-02 | Consent, storage, movements, reuse of the assessment, encrypted backup, restore, deletion | Nothing stored before consent; a movement needs three fields; backup → delete → restore gives identical figures; wrong password changes nothing; the assessment still stores nothing |
| FM-03 | Automatic monthly and annual budgets with adjustments                                     | Yearly totals exact; no month invented; 14 payments and quarterly months correct                                                                                                     |
| FM-06 | Planned versus actual                                                                     | Unconfirmed months are never counted as real                                                                                                                                         |

**Second release**

| Phase | Delivers                              | Acceptance criteria                                    |
| ----- | ------------------------------------- | ------------------------------------------------------ |
| FM-07 | Savings targets                       | Figures only with the data they need                   |
| FM-08 | Financial evolution and month balance | Only recorded months are shown as real; gaps stay gaps |

**Deferred:** FM-04 (calendar), FM-05 (daily forecast and reminders), CSV export, TEMVI (INT). FM-09 (backup) is absorbed into FM-02.

Every phase: Spanish and English, keyboard and screen reader, 320 px to desktop, and a real phone.

## Decisions

| #   | Decision                                       | State                                |
| --- | ---------------------------------------------- | ------------------------------------ |
| D1  | Store financial data locally, after consent    | Approved (FM-UX-01)                  |
| D2  | Encrypted backups                              | Approved (FM-UX-01)                  |
| D3  | Also encrypt the database on the device        | Decided: not in this version; say so |
| D4  | Monthly view only, with no invented dates      | Approved (FM-UX-01)                  |
| D5  | Develop before FINAL-RELEASE; publish later    | Approved (FM-02); publication open   |
| D6  | Expert review of wording before public release | Open. Recommended: required          |

D1 changed a central project rule: `AGENTS.md` and `PRIVACY.md` were updated with FM-02.
