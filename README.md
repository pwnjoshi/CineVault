# CineVault Studio by Tech Sangi

**Archival Footage Ingest, Rights Clearance & NLE Interchange Platform**

CineVault Studio is a commercial post-production platform built by **Tech Sangi** ([techsangi.com.np](https://techsangi.com.np)) for documentary filmmakers, video editors, agencies, and broadcast teams. Search 25 institutional and open-media film vaults, verify statutory public-domain clearance (`17 U.S.C. § 105`), trim clips in SMPTE timecode, grade with calibrated 3D `.cube` film LUTs, and export cutlists directly to Adobe Premiere Pro and DaVinci Resolve.

- **Live Production App**: [https://cinevault.techsangi.com.np](https://cinevault.techsangi.com.np)
- **Studio Workspace**: [https://cinevault.techsangi.com.np/dashboard](https://cinevault.techsangi.com.np/dashboard)
- **Premiere Pro Panel**: [https://cinevault.techsangi.com.np/premiere/index.html](https://cinevault.techsangi.com.np/premiere/index.html)
- **Repository**: [https://github.com/pwnjoshi/CineVault](https://github.com/pwnjoshi/CineVault)

---

## Key Features

- **25-Vault Federated Search**: Concurrent search across NARA, Library of Congress, NASA Image & Video Library, Prelinger Archives, Wikimedia Commons Moving Images, BFI, INA, UCLA, European Film Gateway, Smithsonian, NOAA, USGS, CERN, and more.
- **Interactive SMPTE Master Viewfinder**: Live 24 fps playhead tracking, `Mark In [I]` / `Mark Out [O]`, `J/K/L` shuttle controls, real-time film emulsion LUT previews (`Kodachrome 64`, `Technicolor`, `16mm Tri-X B&W`, `Sepia Nitrate`, `Fuji Eterna 500T`), `.cube` LUT export, and shot boundary / optical slate OCR analysis.
- **Multi-Project Bins & Live NLE Sync**: Create separate production bins, reorder sequences (`↑` / `↓`), and sync in real time over SSE (`/api/live-sync`) with the **Adobe Premiere Pro UXP Panel** (`/premiere/index.html`).
- **One-Click NLE & Compliance Exports**: Export Premiere XML (`.xml`), DaVinci Resolve FCPXML (`.fcpxml`), CMX 3600 EDL (`.edl`), Broadcast Cue Sheets (`.csv`), and printable **Chain-of-Title Provenance Records** with live `SHA-256` digests.
- **Script & Voiceover-to-B-Roll Alignment**: Deconstruct screenplay treatments and `[HH:MM:SS - HH:MM:SS]` timestamped narration directly into matched archival timelines.
- **Autonomous AI Producer & 12-Tool MCP Server**: Built-in Copilot (`/api/copilot`) and dual-transport MCP server (`POST /api/mcp` & `stdio`).

---

## Security & Authentication

- **Route Protection (`src/middleware.ts`)**: Powered by `@clerk/nextjs` `clerkMiddleware`, protecting `/dashboard` and workspace routes with `/sign-in` and `/sign-up` flows.
- **API Authorization (`server/auth.ts`, `server/index.ts`)**: All workspace, bin, licensing, monitor, certificate, MCP, and copilot endpoints enforce `requireAuth` (verifying Clerk session cookies or `Authorization: Bearer` tokens) plus tiered rate limiting (`server/rate-limiter.ts`), strict CORS allowlisting, and security headers (`HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

---

## Project Structure

```text
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Tech Sangi CineVault commercial landing page
│   │   ├── dashboard/page.tsx        # Protected Studio Workspace
│   │   ├── sign-in/ & sign-up/       # Clerk auth routes
│   │   └── error.tsx & not-found.tsx # Production recovery views
│   ├── components/                   # Header, Viewfinder, TelemetryHud, LegalCertificateModal
│   ├── lib/                          # Typed API client & domain interfaces
│   └── middleware.ts                 # Clerk edge route protection
├── server/
│   ├── index.ts                      # Express API gateway (standalone + Vercel serverless)
│   ├── auth.ts                       # Clerk + RBAC session verification
│   ├── library-catalog.ts            # 25 institutional vaults & curated library
│   ├── parallel-client.ts            # Federated live gateways + Parallel API
│   ├── gemini-agent-client.ts        # Query decomposition & script-to-timeline engine
│   ├── mcp-server.ts                 # 12-tool + 4-resource MCP server
│   ├── store.ts                      # Multi-project bins, monitors & license records
│   └── routes/                       # REST + MCP + Copilot + Export endpoints
├── premiere-panel/                   # Adobe Premiere Pro UXP Panel (also synced to public/premiere/)
├── start.js                          # Unified local runner (Express :5000 + Next.js :4000)
└── vercel.json                       # Vercel Next.js + Express production routing
```

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   npm --prefix server install
   ```
2. **Configure environment variables** in `.env` and `server/.env`:
   ```env
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
   CLERK_PUBLISHABLE_KEY=pk_...
   CLERK_SECRET_KEY=sk_...
   GEMINI_API_KEY=...
   PARALLEL_API_KEY=...
   ```
3. **Build & Run**:
   ```bash
   npm --prefix server run build
   npm run build
   node start.js
   ```
4. **Run End-to-End Security & API Audit**:
   ```bash
   node server/audit.js
   ```

---

## Vercel Production Deployment

Deployed on Vercel (`pwnjoshis-projects/cinevault`) at **[cinevault.techsangi.com.np](https://cinevault.techsangi.com.np)** with `vercel.json` routing `/api/*` to `server/index.ts` and frontend routes to Next.js:

```bash
vercel --prod --yes
vercel domains add cinevault.techsangi.com.np
```

&copy; 2026 **Tech Sangi** ([techsangi.com.np](https://techsangi.com.np)). MIT License.
