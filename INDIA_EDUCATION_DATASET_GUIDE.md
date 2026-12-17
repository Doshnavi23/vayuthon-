# INDIA_EDUCATION_DATASET_GUIDE — Official Sources & Import

## 1. Official Authoritative Dataset Sources
- **Local Government Directory (LGD — States & Districts):** `https://lgdirectory.gov.in/`
- **AICTE Approved Institutions Directory:** `https://facilities.aicte-india.org/dashboard/pages/dashboardaicte.php`
- **AISHE (All India Survey on Higher Education):** `https://aishe.gov.in/`
- **UGC Universities Directory:** `https://www.ugc.gov.in/`
- **Open Government Data Platform India:** `https://data.gov.in/`

## 2. Database Migration
Run `supabase/migrations/0005_india_locations_and_institutions.sql` in your Supabase SQL Editor.

## 3. Repeatable Import Procedure
Place downloaded CSV/JSON files in `data/india/` and run:
```powershell
node scripts/import-india-education-data.mjs --input data/india/aicte_institutions.csv --source AICTE --year 2025-26
```
