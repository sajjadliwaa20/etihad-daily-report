# Feed & Premix — Executive PDF report

## Changes

- A new **تصدير تقرير PDF** button appears in the Feed & Premix command header.
- Export is fully client-side; it uses **the already-loaded fields of the selected report date** (`reportDateKey`).
- The module does **not write to Supabase**, alter archive entries, or change production calculations.
- PDF name: `تقرير-مصنع-الأعلاف-YYYY-MM-DD.pdf`.
- Layout: Arabic RTL, A4 portrait, company branding, dashboard KPIs, line production charts, shift production share, consumption mix, line production table, stock, premix, stoppage reasons, operational/quality/safety notes.
- Missing numeric fields show `—` in detail tables. If the entire current report is empty, export refuses to create an empty PDF.
- Available to the read-only Executive view without adding any write permission.

## Affected files

1. `index.html`: stylesheet reference, feed-header button, exporter script tag (loaded after html2pdf.js).
2. `css/feed-pdf-export.css`: responsive, accessible button styling only.
3. `js/feed-pdf-export.js`: all report collection, rendering, exporting and optional photo-extension logic.

## Future supporting photos

The current export supports optional approved photos if the page is configured before export:

```js
window.feedReportImages = [
  { src: "assets/feed/report-photo-1.jpg", caption: "خط الإنتاج الأول" },
  { src: "assets/feed/report-photo-2.jpg", caption: "مخزون المواد الخام" }
];
```

Photo URLs must be on the same origin as the site, or approved inline base64 image data. Do not add confidential images to a public repo unless authorized. When photos are provided, confirm hosting/permissions and add them intentionally.

## Validation performed

- JavaScript syntax check: passed.
- Mocked run using production, returns, raw materials, premix, and an HTML-injection-like note: generated report HTML, PDF options, escaped untrusted text, restored button state.
- Mocked run with empty data: aborted with a user-facing warning instead of exporting a misleading report.
- **Not yet visually verified in real Chrome/Android PDF rendering**; review on desktop and mobile in a staging deployment before merging.

## Manual review before release

1. In a preview deployment, sign in as a user permitted to view Feed & Premix, select a day with confirmed saved data, wait for data to load, and select Feed.
2. Press **تصدير تقرير PDF** and verify the PDF includes the correct date, real values, six lines, shifts, stock, consumption, reasons and notes.
3. Verify missing fields are rendered as `—`; check that no cropped text, cut charts, or empty/extra pages appear.
4. Test from Android and the Executive direct-access login.
5. Confirm the export neither saves nor changes the daily report or any archived records.
