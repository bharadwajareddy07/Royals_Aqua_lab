# Royals Aqua Lab — Water Analysis Calculator & PDF Generator

A lightweight, **frontend-only, temporary-session** utility website for **Royals Aqua Lab** (Bhimavaram).

Enter or upload water analysis burette readings, verify calculated parameters, preview the exact official report layout, and download the PDF — with **no login, no database, no browser storage, and no backend**.

## Privacy & Architecture

- **Memory-only:** All customer details, Excel files, readings, and calculated results live exclusively in temporary React memory.
- **No persistence:** No IndexedDB, no `localStorage`, no `sessionStorage`, no cloud storage, no APIs.
- **Zero accounts:** Open the page, generate your PDF, and leave (or click **Clear Session**).
- **Cloudflare Pages ready:** Outputs a pure static bundle in `dist/`.

## Workflow

1. **Start Analysis** from the landing page.
2. **Customer & Sample Details** — Name, Village, Phone, Date, optional Remarks (validated with React Hook Form + Zod).
3. **Enter or Upload Readings** —
   - **Manual Entry:** Editable multi-tank table; blank values stay blank (never silently converted to `0`).
   - **Excel Upload:** Drag-and-drop `.xlsx`/`.xls` parsed in memory with SheetJS, worksheet selection, auto-detection of the `Calcul.` sheet, and column mapping.
4. **Review & Edit Results** — Original burette inputs shown separately from calculated values, optimum range highlighting, warnings, and editable final values before PDF export.
5. **Preview & Download PDF** — HTML preview and A4 landscape PDF generated with `jsPDF` + `jspdf-autotable` matching `Basic Report.docx`.

## Verified Laboratory Formulas (`v1.0`)

Verified against `Calculations.xlsx` (`Calcul.` and `07-06-2022` worksheets):

- `CO3 (ppm) = (E × 1000) / 25`
- `HCO3 (ppm) = (G × 1000) / 25`
- `Total Alkalinity = CO3 + HCO3`
- `Total Hardness (ppm) = (J × 0.01 × 100.1 × 1000) / 10`
- `Ca Hardness (ppm) = (L × 0.01 × 100.1 × 1000) / 10`
- `Ca++ (ppm) = Ca Hardness / 2.496`
- `Mg Hardness = Total Hardness − Ca Hardness`
- `Mg++ (ppm) = Mg Hardness / 4.119`
- `f_UIA = 1 / (10^((0.0901821 + 2729.92 / (273.15 + Temp)) − pH) + 1)`
- `Unionised Ammonia (ppm) = TAN × f_UIA`

## Commands

```bash
npm install
npm run dev         # Start local Vite dev server
npm run test:calc   # Verify calculation engine against Calculations.xlsx
npm run build       # Build static bundle (dist/) for Cloudflare Pages
npm run preview     # Preview built bundle locally
```

## Deploy to Cloudflare Pages

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Framework preset:** Vite (or None)
