# Royals Aqua Lab — Water Analysis Management System

A complete, offline-capable, **frontend-only** laboratory water analysis management system built for **Royals Aqua Lab** (Bhimavaram).

No backend server, database server, or external API is required. All calculations, Excel processing, data persistence, PDF generation, and ZIP backups run entirely in the browser.

## Features

- **Dashboard**: Live statistics from IndexedDB (reports, today's count, customers, tank samples, drafts, pending reviews), quick actions, and searchable/sortable recent reports.
- **Excel Calculations (Mode A — Upload)**: Drag-and-drop `.xlsx`/`.xls` upload via SheetJS, worksheet selector, automatic detection of the `Calcul.` single-sample sheet, configurable column mapping (saved locally), calculation preview, audit inspection, and multi-row import to reports. Original workbooks are archived in IndexedDB.
- **Manual Burette Entry (Mode B)**: Excel-like editable grid calling the exact same calculation engine with instant recalculation and keyboard navigation (`Tab` / `Enter`).
- **Water Analysis Report**: Recreates `Basic Report.docx` with grouped headers (`Alkalinity`, `Hardness`, `Ammonia`), all 20 columns, multiple independent tank rows, inline burette calculator, optimum range validation, source indicators (`Calculated` / `Excel Imported`), remarks, and signature areas.
- **PDF Generation**: Generates A4 landscape PDFs directly in the browser using `jsPDF` + `jspdf-autotable` matching the original Royals Aqua Lab report layout. PDFs are archived as Blobs in IndexedDB.
- **Report History**: Search and filter by report number, customer, village, phone, tank, status, and date range. View/edit, download, print, duplicate, delete with confirmation, and view revisions.
- **Customer Management**: Full CRUD with React Hook Form + Zod validation, duplicate phone detection, and per-customer report history.
- **Backup & Restore**: Full ZIP backup (via JSZip) including JSON stores, archived Excel files, and generated PDFs. Supports transactional **Merge** and **Full Replace** restore.
- **Settings**: Branding, report numbering prefix, date format, signature labels/images, editable optimum ranges, read-only verified formula constants (`v1.0`), and guarded database clear.
- **PWA / Offline Ready**: Service worker caching and web app manifest via `vite-plugin-pwa`.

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
npm run build       # Build static production bundle (dist/)
npm run preview     # Preview built bundle locally
```

## Important Data Safety Note

All records are stored locally in the browser's IndexedDB (`RoyalsAquaLabDB`). Clearing browser site data can remove local records. Use **Backup & Restore → Export Backup ZIP** regularly to keep an offline copy.
