# FM-01 — Financial Manager: user experience

Status: **simplified by FM-UX-01. Not tested with people.** Implemented locally: the four sections. Evolución compares planned and actual; the starting balance and category management are not built. Categories are free text, filled by the shortcuts or by hand.

## Principles

1. Written for someone who is not an accountant.
2. Three fields to add anything; everything else waits until asked for.
3. Never type the same thing twice.
4. Say what is unknown instead of filling it in.

## Navigation

Bottom bar: **Inicio · Presupuesto · Evolución · Ajustes**. A **+ Añadir** button on Inicio and Presupuesto.

## First use

One screen: what is stored, where, and that the browser can erase it. **Guardar en este dispositivo** / **Ahora no**. Then Inicio, empty, with **Añadir ingreso** and **Añadir gasto**. Coming from the diagnosis, the same screen leads to the list of figures to copy. No other questions.

## Adding

```
┌───────────────────────────────┐
│ Nuevo gasto                    │
│ Concepto   [ Seguro del coche ]│
│ Importe    [ 300          ] €  │
│ Cada       [ Año          ▾]   │
│ ¿En qué mes? (opcional) [ ▾ ]  │  ← only for this kind of frequency
│ › Más opciones                 │
│ [ Guardar ]  Guardar y otro    │
└───────────────────────────────┘
```

## Inicio

```
┌───────────────────────────────┐
│ Enero 2027                     │
│ Te quedan 214,50 €  este mes   │
│ Entra 1.800 · Sale 1.585,50    │
│ Este año: 2.350 € de margen    │
│ ⚠ En marzo no llega            │
│ [ Confirmar enero ]            │
│ [ + Añadir ]                   │
└───────────────────────────────┘
```

At most one warning and one suggested action. Incomplete totals say what is missing.

## Presupuesto

Switch **Mes / Año**.

- **Mes:** Ingresos, Gastos, Deudas, Ahorro. Each line: concept, previsto, real. Tap a line to change this month only or every month. **Fue como estaba previsto** confirms all. Below, "Sin mes asignado".
- **Año:** twelve rows with income, out and margin, and the yearly total. Months that do not add up are marked in words.

## Evolución

Planned against actual for confirmed months, savings towards targets, and, if a starting balance was given, the balance at the end of each month. Empty months stay empty. Every chart has its table.

## Ajustes

Language; personal or household; starting balance; categories; copy figures from the assessment; **Guardar copia cifrada**, **Restaurar copia**, **Borrar todo**; last backup date.

Nothing here is needed to start.

## Accessibility and states

WCAG 2.2 AA, 44 px targets, state in words and not only colour, 200 % text, 320/375/768/desktop. Designed states for empty, incomplete, offline and storage refused by the browser.

## To validate with people

Whether someone adds a first income and expense without help; whether "previsto" and "real" are understood; whether "sin mes asignado" makes sense; whether the monthly warning is read as monthly.
