# ZeroEgress

> **Client-Side PII Sanitization & Deterministic Redaction Workbench.**  
> Zero raw text or PII tokens ever leave your browser. Cryptographically & mathematically verified PII classification and deterministic sanitization backed by an authenticated metadata & synthetic-dataset control plane.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-cyan.svg)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8.svg)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.21-lightgrey.svg)](https://expressjs.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Auth-emerald.svg)](https://supabase.com/)
[![Render](https://img.shields.io/badge/Render-Deploy%20Ready-46e3b7.svg)](https://render.com/)

---

## Architecture: Zero-Server PII Boundary

ZeroEgress is architected around a **Hard Client-Side Isolation Invariant**:

```
+-----------------------------------------------------------------------------------------+
|                                CLIENT BROWSER RUNTIME                                   |
|                                                                                         |
|  [ Raw Text / CSV Upload ]                                                              |
|            │                                                                            |
|            ▼                                                                            |
|  [ Regex Scan + Mathematical Checksum Engine ]                                          |
|    • Luhn Mod-10 (Credit Cards)                                                         |
|    • Verhoeff Dihedral D5 (Indian Aadhaar)                                              |
|    • Entity Grammar Check (Indian PAN Tax ID)                                           |
|    • Strict Octet 0-255 Bounds (IPv4 / IPv6)                                            |
|    • RFC-5322 Email & E.164 / +91 Phone Normalization                                   |
|            │                                                                            |
|            ▼                                                                            |
|  [ Deterministic Redactor Engine ]                                                      |
|    ├── Full Mask: [REDACTED_CARD], [REDACTED_EMAIL], etc.                               |
|    ├── Partial Mask: XXXX-XXXX-XXXX-1234, j***@domain.com, etc.                         |
|    └── Consistent Pseudonym: Deterministic Map<Token, Pseudonym> (Ephemeral)            |
|            │                                                                            |
|            ▼                                                                            |
|  [ Side-by-Side Diff Workbench + Clean File Export (.txt / .csv Blob) ]                 |
+-----------------------------------------------------------------------------------------+
                                          │
                   ONLY ANONYMIZED AGGREGATE METRICS & TELEMETRY
                   (Entity counts, document domain, latency ms — NEVER raw text)
                                          │
                                          ▼
+-----------------------------------------------------------------------------------------+
|                              SERVER & CLOUD CONTROL PLANE                               |
|                                                                                         |
|  [ Hard Privacy Firewall Middleware ] (Blocks rawText, PII keys, payloads > 500 chars)   |
|            │                                                                            |
|            ├── Express API: Manages user presets & anonymized audit history receipts    |
|            ├── Supabase DB: Stores encrypted presets & anonymized telemetry with RLS    |
|            └── Google Gemini (gemini-2.5-flash): Generates synthetic noisy test data    |
+-----------------------------------------------------------------------------------------+
```

1. **Zero Outbound Raw Bytes:** 100% of user text, uploaded `.txt` and `.csv` files, PII detection, checksum verification, and redaction execute in the client's browser memory using `FileReader` and pure in-memory algorithms.
2. **Server Privacy Firewall:** The Express backend enforces a hard recursive firewall middleware that immediately rejects any incoming payload containing raw text keys (`rawText`, `originalText`, `sanitizedText`, `fileContent`, `matches`, `tokens`) or any string exceeding 500 characters with `HTTP 400 PRIVACY_BOUNDARY_VIOLATION`.
3. **Control Plane Isolation:** The server only receives aggregate anonymized metrics (`total_entities_redacted`, `category_counts`, `processing_time_ms`) to store audit receipts and generate governance briefs.

---

## Deterministic Validation & Checksum Algorithms

| Entity Type | Regex Structure | Checksum & Structural Validation |
| :--- | :--- | :--- |
| **Credit Cards** | `(?<!\d)(?:4\d{3}\|5[1-5]\d{2}\|3[47]\d{1}\|6(?:011\|5\d{2}))[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,4}(?!\d)` | **Luhn Mod-10 Checksum:** Eliminates false positives on 16-digit order IDs and timestamps. |
| **Indian Aadhaar** | `(?<!\d)[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?!\d)` | **Verhoeff Dihedral D5 Checksum:** Validates check digit via permutation matrices ($P$) and dihedral group ($D_5$) multiplication tables. Rejects leading 0 and 1. |
| **Indian PAN** | `[A-Z]{3}[PCHFATBLJGD][A-Z][0-9]{4}[A-Z]` | **Entity Status Grammar:** Verifies 4th character holder-status code (`P`=Individual, `C`=Company, `H`=HUF, `F`=Firm, `A`=AOP, `T`=Trust, `B`=BOI, `L`=Local Authority, `J`=AJP, `G`=Government, `D`=Defense/Entity). |
| **IP Addresses** | `(?<!\d)(?:\d{1,3}\.){3}\d{1,3}(?!\d)` | **Strict Octet Range (0–255):** Validates every octet $\le 255$. Filters software version strings and invalid addresses. Supports full/compressed IPv6. |
| **Email Addresses**| RFC-5322 email syntax with tag support | Standard and subdomain emails (e.g. `user.name+tag@company.co.in`). |
| **Phone Numbers**  | International E.164, Indian mobile, US NANP | Validates country prefixes (`+91`, `+1`), 10-digit Indian mobile `[6-9]\d{9}`, and US/standard formats. |

---

## Three Deterministic Redaction Modes

1. **Full Mask:** Replaces sensitive tokens with standardized category tags:
   * `[REDACTED_EMAIL]`, `[REDACTED_CARD]`, `[REDACTED_AADHAAR]`, `[REDACTED_PAN]`, `[REDACTED_PHONE]`, `[REDACTED_IP]` (or uniform `[REDACTED]` blocks).
2. **Partial Mask:** Retains verifiable context while obscuring sensitive cores:
   * Credit Card: `XXXX-XXXX-XXXX-1234` (retains last 4 digits)
   * Aadhaar: `XXXX-XXXX-9012` (retains last 4 digits)
   * PAN: `ABCXXXX89Z` (retains first 3 and last 2 characters)
   * Email: `j***@domain.com` (retains first character and domain)
   * Phone: `+91-XXXXXX3210` (retains country code and last 4 digits)
   * IPv4: `192.168.XXX.XXX` (retains first two octets)
3. **Consistent Pseudonymization:** Uses an in-memory session `Map<string, string>` to map identical tokens to identical pseudonyms across multi-paragraph documents and CSV rows (e.g., `user_1@pseudonym.local`, `+91-9999900001`). Never persisted to disk or transmitted to the server.

---

## RFC-4180 CSV-Aware Sanitization

ZeroEgress parses CSV files cell-by-cell using an RFC-4180 compliant state-machine parser:
* Preserves commas inside quoted fields (`"Smith, Dr. John"`).
* Preserves row count, column structure, delimiters, and line breaks.
* Redacts cells individually without disrupting tabular alignment.

---

## Local Setup & Development

### Prerequisites
* Node.js v18+ (Node v20+ recommended)
* npm v9+

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/zeroegress.git
cd zeroegress

# Install root dependencies
npm install

# Install client and server dependencies
npm --prefix client install
npm --prefix server install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in both packages:

```bash
# Server environment
cp server/.env.example server/.env

# Client environment
cp client/.env.example client/.env
```

*(Note: ZeroEgress works completely offline in local guest mode if Supabase and Gemini keys are omitted.)*

### 3. Start Development Servers
```bash
# Start both client and server concurrently
npm run dev:server   # Backend running on http://localhost:4000
npm run dev:client   # Frontend running on http://localhost:5173
```

Visit **http://localhost:5173** to launch the workbench.

### 4. Run Automated Tests
```bash
# Run all 34 client and server unit tests
npm test

# Typecheck both workspaces
npm run typecheck
```

---

## Production Cloud Deployment

ZeroEgress is production-ready for deployment on **Render** (Frontend Static Site + Backend Web Service) and **Supabase** (PostgreSQL + Auth).

### Step 1: Deploy Database on Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in the Supabase Dashboard.
3. Paste and run the migration file from [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql).
4. Copy your project's **Project URL**, **Anon Key**, and **Service Role Key** from **Settings > API**.

### Step 2: Deploy on Render via Blueprint (`render.yaml`)

ZeroEgress includes a pre-configured [render.yaml](render.yaml) Blueprint:

1. Push your repository to GitHub or GitLab.
2. Log into [Render](https://render.com) and click **New > Blueprint**.
3. Connect your repository. Render will automatically detect `render.yaml` and configure two services:
   * **`zeroegress-api`** (Node.js Web Service)
   * **`zeroegress`** (Static Site)
4. Populate the environment variables in the Render Dashboard:

#### Backend (`zeroegress-api`) Environment Variables
| Key | Description | Example / Default |
| :--- | :--- | :--- |
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Web service listening port | `4000` |
| `CLIENT_ORIGIN` | Allowed frontend origin(s) | `https://zeroegress.onrender.com` |
| `SUPABASE_URL` | Supabase Project URL | `https://your-project.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Admin Secret Key | `eyJhbGciOi...` |
| `GEMINI_API_KEY` | Google Gemini API Key | `AIzaSy...` |

#### Frontend (`zeroegress`) Environment Variables
| Key | Description | Example / Default |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | URL to `zeroegress-api` | `https://zeroegress-api.onrender.com/api` |
| `VITE_SUPABASE_URL` | Supabase Project URL | `https://your-project.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase Public Anon Key | `eyJhbGciOi...` |

5. Click **Apply**. Render will automatically build both services.
6. The `public/_redirects` file (`/* /index.html 200`) ensures client-side routing on routes like `/presets`, `/synthetic-lab`, and `/audit-history` functions with zero 404 errors.

---

## License

MIT License. Designed and engineered for privacy-preserving data governance.
