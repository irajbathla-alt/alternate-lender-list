# Real Estate Vastu — Property Intelligence v1.3

Open `index.html` via a static web server. The client questionnaire, animated 81-Pada Mandala, detailed report, research synopsis, searchable page registers and Āyādi calculator are one integrated application. The former `site/index.html` now redirects to the research section. No answer data is transmitted by the app.

## Research status
- Reference 01: 827/827 pages documented at sequential visual-overview level.
- Reference 02: 116/882 pages documented at topic level, with first 100 and pages 101–116 stored in separate CSV files. Earlier v1.2 partial status superseded.
- Reference 03: 524 indexed pages; sequential review pending.
- 943/2,233 pages documented at overview level. Complete verse-level verification and final scoring weights remain pending.

The baseline v1.1 master register remains in 15 JSONL parts; Reference 02 review notes are separate CSV overlays read by the website. `build.py` verifies the baseline checksum and rebuilds Reference 01 browser data only; it no longer overwrites the live interface. Prior research versions remain intact.

## Assessment and limitations
The four-step form produces a conditional purchase recommendation and a source-linked report of traditional matches, concerns, gaps, applicable remedies, practical due diligence and actions. Report is printable / saveable as PDF through browser print and downloadable as JSON. The tool is not a professional appraisal, inspection or a scientifically validated predictor of wealth or health. No final 100-point score is assigned. Original books are retained separately. Public GitHub repository authorized by owner; noindex is not access control.

## Verification
The v1.3 HTML passed JavaScript syntax and 12 rule-logic tests. Local Chromium tests covered mobile and desktop widths, 81-cell grid, form/report, verdict changes, REF-001 search and reset, with no page JavaScript errors; Reference 02 CSV network responses were mocked in the local browser test. Production hosting not independently verified.

Next source page for sequential research: REF-002 PDF 117.
