# InvestView: Your Personal Portfolio Dashboard

InvestView is a sophisticated, interactive web application designed to help users visualize, analyze, and gain insights from their investment portfolios. By uploading a CSV or XLSX file of transaction history, users can unlock a powerful dashboard that brings their investment data to life with live market prices, dynamic charts, and AI-powered suggestions.

![InvestView Dashboard](./public/investview-dashboard.png?raw=true "InvestView Dashboard")

## Key Features

- **Interactive Dashboard**: At a glance, view key performance indicators (KPIs) like total portfolio value, realized and unrealized profit/loss, and transaction counts.
- **Dynamic Info Pane**: The dashboard is a fully interactive cockpit. Click on any KPI or "Top Mover" to dynamically update the main content pane, revealing detailed breakdowns of holdings, transaction logs, and performance metrics for specific assets.
- **Live Price Fetching**: Integrates with the Yahoo Finance API to fetch real-time market prices for your assets, providing an up-to-date valuation of your entire portfolio.
- **Versatile Import Parsing**:
  - Supports CSV and XLSX files, including a generic **Default** template and a specific template for transaction reports from **Groww**.
  - The parsing logic correctly handles different transaction types (BUY/SELL) to aggregate net holdings and calculate average purchase prices and realized profits.
- **AI-Powered Analysis**: Leverages Google's Gemini models via **Genkit** to analyze your portfolio composition and generate high-level investment suggestions, helping you identify potential strengths and weaknesses.
- **Advanced Admin Panel**: A dedicated "cockpit" for power-users and developers. The admin panel provides:
  - Detailed, step-by-step logs of the entire import parsing process for easy debugging.
  - A raw data viewer to inspect aggregated assets before they are displayed on the main dashboard.
  - A summary of the live price fetching process, showing which assets were successfully updated and which failed.
- **Modern Tech Stack**: Built with Next.js (App Router), React, and TypeScript for a robust and performant user experience.
- **Polished UI/UX**:
  - Styled with Tailwind CSS and pre-built, production-ready components from **shadcn/ui**.
  - Includes a seamless **Day/Night mode** theme switcher that persists across sessions.
  - Fully responsive design that works beautifully on desktop and mobile devices.

## Tech Stack & Architecture

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **UI Components**: shadcn/ui, Radix UI
- **Styling**: Tailwind CSS
- **Charting**: Recharts
- **AI/Generative**: Google Gemini via Genkit
- **State Management**: React Hooks (useState, useMemo, useEffect) & Context API for theming.
- **Data Persistence**: Supabase stores authenticated workspaces, reusable import mappings, import files/jobs, row-level validation results, canonical holdings, and canonical transactions.

### Core Architectural Concepts

1.  **Authenticated Workspace Flow**: Supabase Auth gates the dashboard and admin routes. Each user gets one default portfolio workspace for Sprint 1.
2.  **Hybrid Import Processing**: CSV/XLSX parsing, portfolio calculations, and live-price enrichment still happen in the browser for fast feedback. The normalized import result is then persisted through server actions.
3.  **Canonical Import Storage**: Uploads are saved as import files and import jobs. Each parsed source row stores its original row number, original values, normalized payload, validation status, and validation errors.
4.  **Server Actions for Data Fetching and Persistence**: Next.js Server Actions (`'use server'`) fetch live stock prices from Yahoo Finance and write authenticated import records to Supabase.
5.  **Component-Based Design**: The UI is broken down into reusable React components located in `src/components`. This includes UI primitives (`/ui`), dashboard-specific components (`/investview`), and a theme provider.
6.  **Genkit for AI**: AI functionality is neatly encapsulated in `src/ai/flows`. The `provide-investment-suggestions.ts` flow defines the prompt, input/output schemas (using Zod), and the logic for interacting with the Gemini model.

## How It Works: From File to Dashboard

1.  **Upload**: The user selects an import template (`Default` or `Groww`) and uploads a CSV or XLSX transaction file.
2.  **Parse**: XLSX workbooks are converted from the first matching worksheet, then `parseCSV` in `src/lib/csv-parser.ts` identifies the data based on the selected template and processes each row.
    - It aggregates all BUY and SELL transactions to calculate the final quantity and average purchase price for each unique asset.
    - It calculates total realized profit from all SELL transactions.
    - It generates a unique, queryable `asset` ticker (e.g., `RELIANCE.NS`) for API calls.
3.  **Fetch Live Prices**: Once the assets are parsed, a Server Action (`getYahooFinancePrice`) is triggered for each asset. It calls the Yahoo Finance API to get the latest market price.
4.  **Calculate Metrics**: With live prices, the application calculates the final portfolio metrics: total current value, unrealized P/L, top gainers/losers, etc.
5.  **Persist Import**: The normalized rows, validation output, reusable mapping, current holdings, and transactions are saved to Supabase under the authenticated workspace.
6.  **Render Dashboard**: The complete `Portfolio` object is passed to the main page components, which render the KPI cards, charts, and the dynamic "Info Pane."
7.  **Interact**: The user can then click on various UI elements to trigger state updates, which dynamically changes the view in the "Info Pane" to show more granular details.

## Getting Started

To run this project locally:

1.  **Use Node 20 or newer**:
    ```bash
    nvm use
    ```
2.  **Install Dependencies**:
    ```bash
    npm install
    ```
3.  **Set Up Environment Variables**:
    Create a `.env.local` file in the root of the project:
    ```
    NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
    NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
    GEMINI_API_KEY=YOUR_GOOGLE_AI_KEY
    ```
4.  **Apply the Supabase Migration**:
    Apply `supabase/migrations/20260412000000_app_and_import_foundation.sql` to your Supabase project. The migration creates the workspace, auth-scoped import, canonical holdings, and canonical transaction tables.
5.  **Run the Development Server**:
    ```bash
    npm run dev
    ```
    The application will be available at `http://localhost:9002`.

## Deployment

The Next.js application is hosted on Vercel. Supabase is the backend for authentication, workspace data, import storage, mappings, holdings, and transactions.

Configure these environment variables in Vercel Project Settings:

```
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
GEMINI_API_KEY=YOUR_GOOGLE_AI_KEY
```
