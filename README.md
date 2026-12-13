# PathologyLabPro

Source code extracted from the supplied `PathologyLabPro.rar` archive.

## Included

- `main.py` — desktop application entry point
- `database.py` — SQLite schema, seed data, and data access helpers
- `report_pdf.py` — PDF report generation
- PyInstaller spec files

## Requirements

- Python 3.8+
- `reportlab`
- Tkinter

The application creates/uses `pathology_lab.db` beside the source at runtime. The database is intentionally not committed because the supplied archive contains patient records, user password hashes, and license keys.
