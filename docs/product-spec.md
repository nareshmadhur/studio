# InvestView Product Status, Vision, and Implementation Plan

## Document Purpose

This document consolidates:

- the current state of the repository and product
- the target product vision based on user input and external research
- the recommended implementation order
- the open decisions that still need founder input

This should be treated as the active planning document for InvestView. The existing `docs/blueprint.md` is useful as historical context, but it is not detailed enough to guide the next implementation phases.

Related execution docs:

- `docs/sprint-1-plan.md` for the detailed setup and task breakdown of Sprint 1

Current confirmed implementation decisions:

- backend direction: `Supabase`
- first preset importer: `Groww`
- UI direction: `dense professional product UI with guided storyline`

## Executive Summary

InvestView should evolve into an India-first portfolio intelligence SaaS for retail investors with holdings spread across multiple brokers and account statements.

The near-term product should focus on three things:

- reliable imports from generic Excel and CSV files, with reusable mappings and broker presets
- trustworthy realized and unrealized P&L with explainable math
- a consolidated dashboard that helps users understand performance, concentration, and account fragmentation

AI should not be the centerpiece of v1. It should be added only after the data model, import engine, and accounting logic are trustworthy.

## Current Status

### What the current project already does

- Uploads CSV files from the main dashboard
- Supports two input modes: `default` and `groww`
- Parses transactions client-side
- Fetches live prices through a server action using Yahoo Finance
- Computes a basic holdings view
- Shows KPI cards, transaction tables, and a yearly activity chart
- Includes an admin/debug panel with parsing logs and price-fetch summaries
- Stores data locally in browser `localStorage`
- Generates a lightweight AI text summary using Genkit

### What the project currently is

The current app is a local-first prototype for a portfolio CSV parser and visualizer.

It is not yet a SaaS foundation because it does not currently include:

- authentication
- durable backend persistence
- user accounts or workspaces
- import history
- background processing
- normalized financial data storage
- production-grade portfolio accounting rules

### Strengths in the current implementation

- The end-to-end loop is tangible and easy to understand
- The parsing logs are helpful for debugging input quality problems
- The UI already demonstrates the core mental model of upload -> parse -> enrich -> inspect
- The project has a good starting point for interactive portfolio drilldowns

### Critical product and engineering gaps

- Import reliability is low because parsing currently uses string splitting instead of a robust CSV/XLSX parser
- Excel import does not exist yet
- Generic column mapping does not exist yet
- The Groww schema is hardcoded, even though the docs imply configurable schema support
- The default parser treats every row as a `BUY`, which makes realized P&L untrustworthy
- Holdings-only data and transaction-history data are not clearly separated as different trust levels
- The AI feature asks for insights that are not grounded in available data such as sectors, benchmarks, or risk categories
- The app is still local-only and cannot support a multi-device SaaS workflow
- The current repo has build-health drift and configuration issues that should be cleaned up before major expansion
- There are no automated tests covering import, accounting, or KPI correctness

### Current trust rating by capability

| Capability | Current Status | Trust Level | Notes |
| --- | --- | --- | --- |
| Unrealized P&L from parsed holdings | Partially implemented | Medium | Depends on parser correctness and live price quality |
| Realized P&L | Partially implemented | Low | Not robust across input formats and accounting cases |
| Generic import | Not implemented | Low | Only narrow CSV assumptions exist |
| Excel import | Not implemented | Low | Required for v1 direction |
| Multi-broker consolidation | Not implemented as a normalized system | Low | Prototype can accept files, but not account-level consolidation |
| Explainable math | Partially implemented | Medium | Some breakdowns exist, but not lot-level accounting |
| AI insights | Implemented as a prototype | Low | Not yet grounded enough for trust |

## Research-Backed Product Direction

### Confirmed target user

- Primary user: Indian retail investor
- Typical user shape: invests across multiple brokers, may also hold mutual funds, wants simple but trustworthy performance visibility
- Product posture: India-first now, international later

### What current research suggests

Research from SEBI and related industry sources suggests:

- investors struggle with performance tracking and understanding statements
- investors struggle to manage multiple investments and account sources
- there is meaningful demand for consolidated views and simple explanations
- mutual funds are highly relevant and should not be treated as a niche add-on
- language accessibility will matter over time, even if the product starts in English

### Product implications from research

- Holdings-only views are relevant for many users, but only for unrealized P&L and monitoring
- Realized P&L should only be shown when transaction history is available or an official capital-gains source is available
- A combined portfolio view should be the default experience
- Drilldowns by broker, account, and import source should exist under the combined view
- Mutual funds should be added soon after the first reliable stock and ETF pipeline, or included in the MVP if data quality allows
- AI should summarize deterministic outputs instead of inventing insights from incomplete context

## Product Vision

### Vision statement

InvestView helps Indian retail investors understand their real portfolio performance across brokers and statements through trustworthy math, explainable breakdowns, and progressively smarter insights.

### Core product promise

If a user uploads their files, InvestView should tell them:

- what they currently own
- what their portfolio is worth
- how much they have actually gained or lost
- where that gain or loss comes from
- how concentrated or fragmented their investments are

### Product principles

- Trust before cleverness
- Explain every important number
- Combined view first, drilldowns second
- Import flexibility is a product advantage
- Deterministic insights before AI summaries
- India-first workflows and terminology

### Non-goals for the first major version

- options and futures analytics
- wealth-management style advisory recommendations
- social or community features
- execution or trading integrations
- complex goal-planning features

## User Problem Definition

### Main jobs to be done

1. "I want to combine my investments across brokers and statement formats in one place."
2. "I want to know my real realized and unrealized P&L with math I can audit."
3. "I want to understand where my risk and exposure are concentrated."
4. "I want a simple explanation of what changed and what needs attention."

### Main pains to solve

- files from different brokers do not look the same
- statements are hard to understand
- portfolio views are fragmented across apps and accounts
- realized P&L is difficult to calculate correctly
- current broker apps often show holdings but not a clear consolidated story

## Recommended v1 Product Scope

### In scope

- Generic Excel and CSV import wizard
- Saved column mappings for repeat imports
- Broker presets for high-priority Indian brokers
- Holdings and transaction normalization into a common internal model
- Support for Indian stocks and ETFs
- Mutual funds if the import path is stable enough during implementation
- Unrealized P&L for holdings with current market values
- Realized P&L for transaction-history imports using standard accounting rules
- Combined dashboard with account and broker drilldowns
- Deterministic insights and anomaly detection
- Math breakdowns for every core KPI

### Out of scope for v1

- F&O
- tax filing workflows
- automatic harvesting execution
- international assets as a first-class feature
- free-form AI advice
- PDF OCR-heavy ingestion unless a structured CAS path is implemented carefully

## Accounting and Trust Rules

### Data trust levels

The product should explicitly distinguish between three data situations:

#### Level 1: Holdings snapshot only

Inputs:

- asset identifier
- quantity
- current or recent market price
- optional average cost

Allowed outputs:

- holdings summary
- current portfolio value
- unrealized P&L if cost basis exists
- concentration and allocation insights

Disallowed outputs:

- authoritative realized P&L
- tax-loss harvesting recommendations
- sale-by-sale accounting reports

#### Level 2: Full transaction history

Inputs:

- buys
- sells
- dates
- prices
- fees and charges when available
- account and broker source

Allowed outputs:

- realized P&L
- unrealized P&L
- lot-level breakdowns
- tax buckets such as short-term and long-term grouping
- transaction audit trail

#### Level 3: Official capital-gains or statement-derived sources

Inputs:

- official gain statements from trusted sources such as fund registrars or broker reports

Allowed outputs:

- reconciliation views
- comparison between computed and official realized P&L
- user trust enhancement through source-backed validation

### Recommended accounting standard

- Listed Indian equities and ETFs: use FIFO as the canonical method for realized P&L
- Mutual funds: use official gain statements when available; compute internally only when transaction history is complete and the rules are clearly defined
- Fees and taxes: design the engine so brokerage, STT, exchange fees, and other charges can be included later even if v1 starts with a simplified model

### Explainability requirement

Every major P&L number should be inspectable through a breakdown that answers:

- which lots were matched
- what was the acquisition cost
- what was the sale value
- what fees were included or excluded
- which source file and account the transactions came from

## Import and Normalization Specification

### Recommended import strategy

The user asked to prioritize generic Excel import. That should be the v1 onboarding path.

The recommended product shape is:

1. Generic Excel and CSV upload wizard
2. Saved reusable column mappings
3. Broker preset templates
4. Statement-specific importers such as CAS or mutual-fund registrar exports

This preserves flexibility while still allowing a path toward higher-trust presets.

### Import modes

#### Mode A: Generic holdings import

Use case:

- user has a spreadsheet from anywhere
- user wants a fast combined holdings view

Required fields:

- asset symbol or ISIN
- quantity
- optional average buy price
- optional current price
- optional account
- optional broker

Outputs:

- holdings dashboard
- unrealized P&L if average cost is available

#### Mode B: Generic transaction import

Use case:

- user has a spreadsheet with buy and sell rows
- user wants realized and unrealized P&L

Required fields:

- asset identifier
- transaction type
- quantity
- price
- transaction date

Recommended optional fields:

- account
- broker
- fees
- taxes
- order id
- notes

Outputs:

- holdings reconstruction
- realized P&L
- unrealized P&L
- audit trail

#### Mode C: Preset import

Use case:

- user selects a known broker or statement format

Benefits:

- lower setup friction
- higher parser accuracy
- better support and debugging

### Import pipeline requirements

- file upload should support `.csv` and `.xlsx`
- import should preview detected columns before final confirmation
- the user should choose whether the file is holdings-only or transaction history unless the parser is certain
- the system should let users save a mapping with a name such as "My Zerodha export"
- the system should validate missing fields and show errors before import commit
- every import should create an auditable import record
- every row should be traceable to normalized output

### Recommended initial preset candidates

- Groww
- Zerodha
- Upstox
- Angel One
- INDmoney

These should not block generic import. Generic import should land first.

## Dashboard and Screen Specification

### Proposed v1 screens

#### 1. Landing and import screen

Purpose:

- explain what InvestView does
- let users choose import type
- guide them into the import flow

Main elements:

- primary call to action for file upload
- choice between holdings import and transaction import
- option to select preset or generic mapping
- lightweight trust copy explaining what outputs are available for each import type

#### 2. Import mapping screen

Purpose:

- map uploaded columns to the internal schema

Main elements:

- detected sheet selector for Excel files
- column mapping form
- row preview
- validation summary
- ability to save mapping template

#### 3. Import review screen

Purpose:

- confirm what the system understood before data is committed

Main elements:

- file summary
- detected records count
- missing values summary
- inferred data type: holdings or transactions
- warning banners for fields that reduce trust

#### 4. Portfolio overview dashboard

Purpose:

- give the user the combined portfolio story

Main elements:

- total portfolio value
- unrealized P&L
- realized P&L when available
- day change if market data supports it later
- top holdings
- allocation by sector and asset type
- broker and account split
- anomaly and insight cards

#### 5. Holdings screen

Purpose:

- inspect current positions in detail

Main elements:

- sortable holdings table
- cost basis
- current value
- unrealized P&L
- account and broker tags
- drilldown into lot details when available

#### 6. Realized P&L screen

Purpose:

- make realized P&L trustworthy

Main elements:

- summary totals
- asset-level realized P&L
- sale-level realized P&L
- lot matching details
- short-term versus long-term buckets

#### 7. Accounts and brokers screen

Purpose:

- show fragmentation and performance by source

Main elements:

- broker summary
- account summary
- imported files history
- duplicate holdings across brokers

#### 8. Import history and diagnostics screen

Purpose:

- keep the useful parts of the current admin tooling without exposing raw internal UI

Main elements:

- import records
- parser warnings
- failed rows
- mapping templates
- reconciliation notes

### Founder input needed for screen design

#### Decision: visual direction

Recommended default:

- calm, premium, information-dense consumer finance UI
- less developer cockpit
- more guided and confidence-building

Input needed:

- Should the product feel more like a pro terminal, a modern retail finance app, or a clean utility dashboard?

#### Decision: dashboard density

Recommended default:

- summary cards on top
- one primary table
- one or two charts only
- drilldown for the rest

Input needed:

- Do you want a compact, high-density dashboard for power users, or a simpler overview for broader retail users?

#### Decision: navigation model

Recommended default:

- top-level app navigation with sidebar on desktop and bottom-sheet or compact menu on mobile

Input needed:

- Should import remain a sidebar action, or become a first-class primary workflow with a separate guided flow?

## SaaS and Backend Specification

### Why a backend is required

The product direction now includes SaaS goals, repeat use, import history, and explainable accounting. That requires durable storage and asynchronous processing.

### Recommended backend shape

- Next.js app router frontend and application layer
- Managed Postgres database
- Object storage for uploaded files
- Background job processing for imports, parsing, and price refreshes
- Daily or periodic market-data sync

### Recommended core entities

#### User and workspace layer

- `users`
- `user_profiles`
- `workspaces` or `portfolios`
- `workspace_members` if multi-user collaboration is ever introduced later

#### Import layer

- `import_files`
- `import_jobs`
- `import_templates`
- `import_row_errors`
- `source_accounts`
- `brokers`

#### Portfolio data layer

- `assets`
- `asset_identifiers`
- `asset_metadata`
- `transactions`
- `holdings_snapshots`
- `lots`
- `realized_pnl_events`

#### Market data layer

- `price_points`
- `market_data_sources`

#### Insight layer

- `insight_runs`
- `insight_items`
- `ai_summaries`

### Recommended data model behavior

- raw uploaded file should always be preserved
- normalized rows should always reference source file and source row
- derived holdings should be computed from transactions when available
- lot records should support FIFO matching
- portfolio KPIs should be computed from normalized canonical data, not ad hoc UI math

### Major backend dependencies

#### Database

Recommended:

- Postgres from the start

Why:

- relational data fits imports, transactions, lots, and auditability well
- later reporting and filtering needs will be easier
- easier to build trustworthy accounting models than with schemaless storage

Founder input needed:

- Choose whether you want a hosted developer-friendly stack such as Supabase or Neon plus your own ORM and auth stack

#### File storage

Recommended:

- object storage for uploads and archived import files

Founder input needed:

- Decide whether you want uploads stored inside one integrated platform or as separate cloud storage

#### Background processing

Recommended:

- queue-backed jobs for import parsing, reconciliation, and periodic price refresh

Founder input needed:

- Are you comfortable introducing a queue system in the first backend phase, or do you want to keep early processing synchronous and simpler?

#### Authentication

Recommended:

- simple auth first, likely email and Google

Founder input needed:

- Should v1 prioritize Google sign-in for faster onboarding, or email-first for broader compatibility?

## Insights and AI Specification

### Deterministic insights that should come first

- concentration risk by stock
- sector concentration
- broker and account fragmentation
- unrealized winners and losers
- realized versus unrealized split
- duplicate holdings across accounts
- stale or missing cost basis
- possible tax-bucket candidates once transaction data is stable

### AI role in the product

AI should be a second-order layer on top of trusted data.

The first useful AI features should be:

- plain-language summary of the portfolio based only on computed metrics
- explanation of why a number changed
- explanation of warnings and anomalies
- prioritized summary of concentration or performance risks

AI should not initially:

- recommend trades
- claim sector intelligence without explicit sector data
- behave like an advisor
- hide the source math

## Proposed Prioritized Implementation Plan

### P0: Foundation reset

Goal:

- make the codebase safe to build on

Deliverables:

- fix build and typecheck issues
- remove or rewrite misleading docs
- add test scaffolding
- separate portfolio math from UI components
- establish canonical import and accounting types

Success criteria:

- clean typecheck
- clean production build
- basic parser and accounting unit tests

### P1: Generic import and canonical portfolio engine

Goal:

- support generic Excel and CSV import in a trustworthy way

Deliverables:

- `.xlsx` and `.csv` support
- mapping wizard
- saved mapping templates
- holdings-only import mode
- transaction import mode
- normalized internal schema

Success criteria:

- user can import a generic spreadsheet without code changes
- system can distinguish holdings-only versus transaction-history workflows
- imported data can be traced back to original rows

### P2: Trustworthy P&L engine

Goal:

- make realized and unrealized P&L reliable and explainable

Deliverables:

- FIFO lot matching for stocks and ETFs
- current holdings reconstruction from transaction history
- realized P&L by sale
- unrealized P&L by holding
- explanation UI for cost basis and lot matching

Success criteria:

- every major P&L number has a drilldown
- holdings-only imports never claim authoritative realized P&L

### P3: Core dashboard and user experience

Goal:

- turn the import engine into a product people can actually use repeatedly

Deliverables:

- redesigned portfolio overview
- holdings and realized P&L screens
- account and broker breakdowns
- import history and diagnostics UI

Success criteria:

- core metrics are understandable without using a debug panel
- admin concepts are hidden behind productized diagnostics

### P4: SaaS backend and persistence

Goal:

- move from browser-only prototype to product infrastructure

Deliverables:

- auth
- Postgres-backed persistence
- file storage
- import history
- saved portfolios
- account-level records

Success criteria:

- user can log in and return to prior imports and dashboards across devices

### P5: Presets, mutual funds, and richer India-first coverage

Goal:

- improve import quality and broaden relevance

Deliverables:

- broker presets
- mutual fund support
- statement-specific importers
- reconciliation against official statements when possible

Success criteria:

- fewer manual mapping steps for common users
- support for both direct equities and mutual funds

### P6: Deterministic insights and AI summaries

Goal:

- improve interpretation without reducing trust

Deliverables:

- concentration insights
- anomaly detection
- tax-bucket summaries
- grounded AI summarization of computed facts

Success criteria:

- users get useful summaries that always match the visible math

## Major Founder Decisions Needed

The following decisions require direct input before implementation gets too deep.

| Decision Area | Recommended Default | Why It Matters | Founder Input Needed |
| --- | --- | --- | --- |
| v1 import hero flow | Generic Excel and CSV mapping wizard | Matches immediate need and widest compatibility | Confirm whether this should be the default landing action |
| broker preset priority | Groww, Zerodha, Upstox, Angel One, INDmoney | Helps sequence implementation after generic import | Confirm if any broker should move up or down |
| mutual funds timing | Include in MVP if import quality is stable, otherwise immediately after | Research suggests MFs are highly relevant in India | Confirm whether MVP should hard-include MFs |
| dashboard style | Premium, calm, consumer-friendly finance UI | Sets the whole brand and information density | Choose between retail-friendly and pro-terminal feel |
| combined versus segmented view | Combined portfolio by default with broker drilldowns | Solves fragmentation first | Confirm if any users should land on account-specific views first |
| backend platform | Managed Postgres plus object storage | Strong fit for accounting and auditability | Choose preferred platform direction |
| auth | Google plus email | Balances onboarding speed and compatibility | Confirm preferred first sign-in mode |
| queue and jobs | Add when moving to SaaS phase | Impacts import architecture and complexity | Confirm whether synchronous-only early backend is preferred |

## Immediate Next Recommended Actions

1. Clean the codebase and fix build and type health issues.
2. Replace current parsing with a real CSV and Excel import layer.
3. Design the canonical internal data model for holdings, transactions, lots, and imports.
4. Implement the mapping wizard and import review flow.
5. Build the realized and unrealized P&L engine with FIFO and explainability.
6. Redesign the dashboard around trust, not around debug tooling.

## References

- SEBI Investor Survey 2025 Main Report
- SEBI Consolidated Account Statement investor resources
- CDSL CAS documentation
- Income Tax India capital gains guidance for demat securities
- MFCentral
- CAMS and related registrar ecosystem material
- AMFI industry data
