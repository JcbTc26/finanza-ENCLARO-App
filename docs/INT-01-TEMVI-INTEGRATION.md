# INT-01 — ENCLARO ↔ TEMVI interoperability

Status: **proposal**. Neither application has been changed. Written on 1 January 2027 after reading, without modifying, TEMVI 0.2.1 in its local repository.

**Deferred (FM-UX-01):** a future optional extension, not part of the first releases of the financial manager. The manager stores no payment dates, so the due date is asked for when the person chooses to create a reminder, and is never guessed.

## Goal and limits

Let a person turn a payment or renewal in ENCLARO into a reminder. One direction only: ENCLARO → TEMVI or calendar.

- Both applications work fully on their own. TEMVI is never required.
- No shared database, account or server.
- Only the reminder travels: never the assessment, the budget, balances or names.
- Nothing is created without the person confirming it.
- The amount is **hidden by default**.

## What TEMVI can do today

| Capability                                                                              | State                                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Scheme `temvi-organizer://`, package `com.temvi.organizer`                              | Present                                                      |
| `reminder` screen reads `title`, `day`, `time`, `repeat`, `kind`, `place` from the link | Present; it opens a form and saves only when the person does |
| Validation of link values                                                               | Present (`linkParams.ts`)                                    |
| Receiving shared files or text (`ACTION_SEND`)                                          | Absent                                                       |
| External id to recognise duplicates                                                     | Absent                                                       |
| Note or amount field from a link                                                        | Absent                                                       |
| Published in a store                                                                    | Not verified                                                 |

So a first integration needs **no change to TEMVI**. It has not been tried on a device.

## Channels

| Channel                          | Needs TEMVI change | Use                                          |
| -------------------------------- | ------------------ | -------------------------------------------- |
| A. Android deep link to the form | No                 | Android with TEMVI installed                 |
| B. `.ics` calendar file          | No                 | Universal fallback, always offered           |
| C. Shared versioned file         | Yes                | Several reminders, reliable duplicate checks |
| D. Verified https App Links      | Yes, and a domain  | Later                                        |

### A. Deep link

From a tap, with [Chrome's intent syntax](https://developer.chrome.com/docs/android/intents), naming the package so that another application claiming the same scheme does not receive it:

```
intent://reminder?title=…&day=21177&time=09%3A00&repeat=yearly&kind=general
  #Intent;scheme=temvi-organizer;package=com.temvi.organizer;end
```

(One line in practice.)

- `day` is the number of calendar days since 1970-01-01, as in TEMVI: `Date.UTC(y, m - 1, d) / 86 400 000`.
- `title` is at most 80 characters; TEMVI moves a past `day` to today.
- The web cannot know whether TEMVI is installed or the reminder was saved. No automatic fallback navigation is configured, because leaving the page could lose unsaved work; the calendar button is always visible.
- To test: behaviour without TEMVI (Chrome may open the store), from the installed PWA, and in other browsers.

### B. Calendar file (ICS)

An [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545) all-day event **on the reminder date**, with the due date in its title, so it does not depend on the calendar honouring alarms. Stable `UID` (the reminder id), `SEQUENCE` increased on change, no amount unless chosen.

Delivered by download; where `navigator.canShare` accepts it, also by the share sheet (accepted by Chrome 159 on Windows; **not checked on Android**). Whether each calendar app opens the file must be tested: Google documents import on [computer](https://support.google.com/calendar/answer/45654), and support in its Android app is not confirmed. ENCLARO cannot see whether the event was added.

### C. Shared file (future)

TEMVI declares an `ACTION_SEND` / `VIEW` filter for the format below, shows the reminders and saves those the person confirms.

### Not relied on

Opening the Android calendar's "new event" screen from a web page (calendar apps are not expected to accept it from a browser; unverified) and web notifications, whose local scheduling was [discontinued](https://developer.chrome.com/docs/web-platform/notification-triggers).

## Exchange format `enclaro.reminder`, version 1

```json
{
  "format": "enclaro.reminder",
  "version": 1,
  "reminders": [
    {
      "id": "7f0c9a52-6a43-4f0e-9d55-2d6a3b1c8e10",
      "revision": 1,
      "type": "payment",
      "title": "Seguro del coche",
      "dueDate": "2028-01-01",
      "remindDate": "2027-12-25",
      "time": "09:00",
      "repeat": "yearly",
      "amount": null
    }
  ]
}
```

| Field                   | Rule                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `id`                    | Random, stable for the item and due date; for a repeating reminder, for the series |
| `revision`              | Integer, increased when title or dates change                                      |
| `type`                  | `payment` or `renewal`                                                             |
| `title`                 | 1–80 characters, no control characters                                             |
| `dueDate`, `remindDate` | `YYYY-MM-DD`; reminder not after due date                                          |
| `time`                  | `HH:MM` local                                                                      |
| `repeat`                | `once`, `weekly`, `biweekly`, `monthly`, `halfyearly`, `yearly`                    |
| `amount`                | `null` when hidden, otherwise `{ "cents": 30000, "currency": "EUR" }`              |

Receivers ignore unknown fields, and refuse a higher `version` with a message. At most 100 reminders and 64 KB. Content is untrusted input.

### Repetition

A repetition is sent only if the other application will land on "due date − offset" every time. Seven days before the 15th is always the 8th; seven days before the 1st falls on a different day each month. When it is not exact, ENCLARO sends **one reminder** and offers the next one later.

## Worked example

Car insurance, 300 €, due 1 January 2028, remind 7 days before.

1. ENCLARO computes 25 December 2027 and shows the preview: «Pagar seguro del coche (vence el 1 ene)». Amount unticked.
2. **Abrir en TEMVI:** `day=21177`, `time=09:00`, `repeat=yearly`, `kind=general`. TEMVI opens its form filled in; the person saves or discards it.
3. **Calendario:** `.ics` with `DTSTART;VALUE=DATE:20271225` and the same title.
4. If the person ticks "include amount", the title becomes «Pagar seguro del coche: 300 € (vence el 1 ene)» and may show on the lock screen; the screen says so.

## Duplicate prevention

- ENCLARO records what it sent (to be added to the data model with this extension) and asks before sending the same reminder again, or says what changed.
- It records "sent", not "created": there is no reply channel.
- ICS: the stable `UID` lets calendars update rather than duplicate, where they support it.
- TEMVI today cannot detect duplicates. INT-05 adds the external id.

## Privacy and security

- Preview of the exact text before every export; amount opt-in each time.
- Once handed over, the text lives in the other application, its notifications and its backups; deleting in ENCLARO does not remove it.
- A calendar may sync the event to the provider's cloud; the screen says so.
- No balances, income, debts, names of people or assessment answers, ever.

## Phases

| Phase  | Delivers                                                            | Changes TEMVI | Acceptance                                                                      |
| ------ | ------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------- |
| INT-01 | This design and format v1                                           | No            | Decisions below answered                                                        |
| INT-02 | ICS export with preview, hidden amount and record of sent           | No            | File valid per RFC 5545; tried in Google Calendar, Samsung and Apple calendars  |
| INT-03 | Deep link to TEMVI's form                                           | No            | Real device: installed, not installed, browser and PWA; fields arrive correctly |
| INT-04 | TEMVI receives the versioned file with confirmation                 | Yes           | Invalid or newer files refused safely                                           |
| INT-05 | External id and duplicate detection in TEMVI, with data migration   | Yes           | Sending twice creates one; existing reminders untouched                         |
| INT-06 | Changes and cancellations                                           | Yes           | A revision updates only after confirmation                                      |
| INT-07 | Verified App Links on the final domain and end-to-end release check | Yes           | Both applications pass their own release gates independently                    |

## Decisions requiring approval

| #   | Decision                                           | Recommendation                                          |
| --- | -------------------------------------------------- | ------------------------------------------------------- |
| I1  | Start with ICS and the existing link               | Yes: no TEMVI change                                    |
| I2  | TEMVI reminder kind for payments                   | `general` (`paperwork` would use the alarm-style alert) |
| I3  | Default time and notice                            | 09:00 and 7 days, both editable                         |
| I4  | Ask for the due date only when creating a reminder | Yes (FM-UX-01)                                          |
| I5  | Future TEMVI changes (INT-04 to INT-07)            | Decide in TEMVI's own roadmap and authorisation rules   |
