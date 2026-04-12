# InvestView Sprint 1 Plan

## Sprint Summary

- Sprint: `Sprint 1`
- Proposed duration: `2 weeks`
- Goal: establish the product foundation and ship the first trustworthy import workflow
- MVP phase: `P0 + P1 foundation work from product-spec`

## Current Sprint 1 Status

The implementation has started with the platform and data-model foundation.

### Completed foundation slice

- Supabase dependencies added
- environment template added
- authenticated route structure added
- unauthenticated users route to sign-in
- signed-in users can access one default workspace
- dashboard moved behind `/dashboard`
- admin route is protected
- portfolio imports can persist to Supabase
- migration added for workspaces, mapping templates, import files, import jobs, import rows, securities, holdings, and transactions
- row-level import metadata can be stored with source row numbers and validation status

### Partially completed import slice

- CSV and XLSX uploads are accepted
- Groww is the first preset path
- XLSX workbooks are read with header-alias detection
- mapping-template records are written to the backend
- import source type and workbook sheet metadata can be persisted

### Not complete yet

- generic mapping wizard
- admin template manager
- import preview before commit
- import issues UI
- raw file archival in object storage
- robust CSV parser for quoted comma-heavy CSV files
- automated parser/accounting tests
- FIFO realized P&L engine

### Immediate next Sprint 1 slice

The next implementation slice should be `Import Review and Trust Issues`.

This means the app should detect and show:

- sell before buy
- more sells than known buys
- missing cost basis
- missing required fields
- skipped rows
- rows excluded from trusted realized P&L

This should happen before adding Zerodha or other broker presets, because new broker coverage without visible trust issues will multiply hidden accounting risk.

## Sprint Goal

By the end of Sprint 1, a signed-in user should be able to:

- create or access a portfolio workspace
- upload a `.csv` or `.xlsx` file
- choose between a generic import flow and one preset flow
- map columns to a canonical internal schema
- preview normalized rows before import commit
- save an import mapping template
- commit the import and persist the resulting normalized records

Sprint 1 does **not** need to deliver final realized or unrealized P&L calculations. It needs to create the input layer and platform foundation that makes the accounting engine possible in Sprint 2.

## Sprint Boundary

### In scope

- backend stack foundation
- authentication
- database schema for users, portfolios, imports, mappings, accounts, assets, and normalized transaction or holding records
- file storage
- generic `.csv` and `.xlsx` ingestion
- mapping wizard
- import preview and validation
- saved mapping templates
- one preset importer
- import persistence and history
- basic portfolio shell UI
- parser and import test scaffolding

### Out of scope

- FIFO engine
- final realized P&L screens
- final unrealized P&L engine
- tax-aware calculations
- multi-broker auto-login imports
- premium AI features
- production billing
- mutual funds unless parsing support becomes trivial with the chosen import layer

## Recommended Defaults for Sprint 1

These defaults are recommended so work can begin without blocking on every decision.

| Area | Recommended Default | Why |
| --- | --- | --- |
| Backend | Supabase with Postgres, storage, and auth | Fastest way to get SaaS fundamentals live |
| ORM / DB access | Keep simple with Supabase client in Sprint 1 | Avoid framework churn before schema stabilizes |
| Auth | Google + email magic link | Low-friction onboarding |
| First preset importer | Groww | Existing repo context already leans Groww |
| UI direction | Dense professional UI with guided narrative flow | Matches founder preference for a pro tool that still explains itself |
| Navigation | Import as a first-class guided flow, not a hidden sidebar utility | Import is the product entry point |

If these defaults are acceptable, Sprint 1 can begin immediately.

## Founder Decisions Confirmed

The following Sprint 1 decisions are confirmed:

| Area | Confirmed Choice | Notes |
| --- | --- | --- |
| Backend | Supabase | Use Supabase for Postgres, auth, and storage in Sprint 1 |
| First preset importer | Groww | Groww is the first preset importer to implement |
| UI direction | Dense professional UI with informed storyline | The app should feel powerful and information-rich, but still guide users through the import and understanding flow |

These choices are no longer open questions for Sprint 1 planning.

## Founder Decisions Needed

These are the only decisions that materially affect Sprint 1 architecture or UX.

### Decision 1: Backend platform

Recommended default:

- Supabase

Why it matters:

- affects auth, storage, database setup, and deployment workflow

Status:

- confirmed as `Supabase`

### Decision 2: First preset importer

Recommended default:

- Groww first

Why it matters:

- affects parser implementation and import testing

Status:

- confirmed as `Groww`

### Decision 3: UX direction

Recommended default:

- dense professional workflow with narrative guidance

Why it matters:

- affects how much design and component work is needed in Sprint 1

Status:

- confirmed as `denser pro`, with informed and storyline-driven guidance

## Sprint Deliverables

### Product deliverables

- authenticated app shell
- empty portfolio workspace state
- import landing flow
- generic import mapping screen
- import preview screen
- import history screen
- one preset import path

### UX interpretation for Sprint 1

The founder direction for Sprint 1 UI is:

- high information density
- professional portfolio-tool feel
- guided onboarding and import narrative
- not minimalist consumer-finance fluff
- not raw developer/admin tooling either

This means the product should:

- show meaningful context on screen without hiding key information behind too many clicks
- guide users step by step during import
- explain trust levels and data quality in plain language
- keep the overall visual system sharp, efficient, and serious

### Technical deliverables

- Postgres schema and migrations
- file upload and storage path
- CSV and XLSX parsing layer
- canonical normalized import model
- reusable import validation pipeline
- basic testing setup for import logic

### Documentation deliverables

- data model documentation for Sprint 1 entities
- import schema documentation
- known parser assumptions and limitations

## Sprint Workstreams

## Workstream A: App and SaaS foundation

### Objective

Create the persistent application shell so imports are no longer trapped in browser local storage.

### Tasks

- set up backend project and environment variables
- add auth flow
- create portfolio workspace concept
- add authenticated route structure
- replace local-only persistence assumptions

### Acceptance criteria

- unauthenticated users are routed into sign-in
- authenticated users can access one workspace
- the app can persist portfolio-related records in the database

## Workstream B: Canonical import data model

### Objective

Define the normalized shape all imports will map into.

### Tasks

- define internal field model for holdings imports
- define internal field model for transaction imports
- define mapping template structure
- define import job and import file entities
- define row-level validation and error storage

### Acceptance criteria

- every imported row can be traced to source file and original row number
- import mappings can be saved and reused
- the model cleanly separates holdings-only and transaction-history imports

## Workstream C: File parsing and mapping engine

### Objective

Support generic file ingestion in a way that is flexible and safe.

### Current status

Partially implemented.

The app can accept CSV and XLSX files, and the XLSX path can auto-detect common Groww-like headers. The remaining product work is the generic mapping wizard, sheet selection/preview, and validation review before import commit.

### Tasks

- add `.csv` parser using a proper parsing library
- add `.xlsx` workbook reader
- implement column detection
- implement field mapping UI
- implement validation rules for required fields
- implement normalization preview
- implement import issue detection for accounting trust cases

### Acceptance criteria

- user can upload both `.csv` and `.xlsx`
- Excel files with multiple sheets can be inspected and one sheet can be chosen
- user can map source columns to canonical fields
- user can see parsed row previews before import commit
- user can see validation and trust issues before dashboard math is updated

## Workstream D: First preset importer

### Objective

Add one low-friction preset so the product is not generic-only.

### Current status

Partially implemented.

Groww is the first preset path and supports CSV/XLSX ingestion with header aliases. It still needs user-visible template management, override flow, and import issue reporting for incomplete transaction history.

### Tasks

- define first preset schema
- implement preset auto-mapping
- validate common sample files
- allow users to override the preset mapping when headers drift
- store preset mappings as editable workspace templates

### Acceptance criteria

- selecting the preset meaningfully reduces setup work
- the preset still falls back into the generic mapping flow when needed
- preset imports produce visible warnings when transaction history is incomplete

## Workstream G: Import review and trust issues

### Objective

Prevent incomplete broker files from producing clean-looking but untrusted P&L.

### Tasks

- detect sell-before-buy rows
- detect sells greater than known quantity
- detect missing cost basis
- distinguish skipped rows from invalid rows
- store issue codes on import rows
- add import issues panel in admin/import history
- add dashboard trust badges for partial or unavailable realized P&L

### Acceptance criteria

- unmatched sell cases are never silent
- realized P&L is marked trusted, partial, or unavailable
- users can see which source rows caused warnings
- valid holdings can still be shown even when realized P&L is not trusted

## Workstream E: Product shell and UX

### Objective

Make Sprint 1 usable enough to demo and test with early users.

### Tasks

- create import-first landing state
- create step-based import flow
- add empty states and validation copy
- create basic import history list
- create success state after import commit
- define a dense professional layout system for import and portfolio shell pages

### Acceptance criteria

- a new user can complete import without entering admin/debug screens
- the UI clearly explains what a holdings import versus transaction import enables
- the UI feels like a serious portfolio tool, not a prototype or a consumer toy

## Workstream F: Quality and developer confidence

### Objective

Prevent Sprint 1 from adding more prototype drift.

### Tasks

- clean build and type issues that block feature work
- add unit tests for parser normalization
- add integration tests for import mapping and persistence
- document sample files needed for QA

### Acceptance criteria

- typecheck and build are stable enough for ongoing work
- import logic has automated coverage for basic cases

## Proposed Sprint Backlog

The following backlog is ordered by execution priority.

| ID | Priority | Task | Output |
| --- | --- | --- | --- |
| S1-01 | P0 | Choose backend stack and configure environments | Working backend foundation |
| S1-02 | P0 | Add auth and protected app shell | Signed-in workspace access |
| S1-03 | P0 | Define Postgres schema and migrations for Sprint 1 entities | Database foundation |
| S1-04 | P0 | Replace localStorage-only portfolio persistence assumptions | Persistent app behavior |
| S1-05 | P0 | Add file upload storage pipeline | Persisted import files |
| S1-06 | P0 | Implement proper CSV parser | Reliable CSV ingestion |
| S1-07 | P0 | Implement XLSX workbook parser and sheet selection | Excel ingestion |
| S1-08 | P0 | Define canonical holdings and transaction import schema | Normalized internal model |
| S1-09 | P0 | Build import issue detection for sell-before-buy, oversold, and missing cost-basis cases | Trust-aware import review foundation |
| S1-10 | P0 | Build import preview and validation screen | Safe import review |
| S1-11 | P0 | Build generic mapping UI | User-controlled column mapping |
| S1-12 | P1 | Save and manage mapping templates | Reusable import setup |
| S1-13 | P1 | Persist normalized imports and import history | Traceable import records |
| S1-14 | P1 | Implement Groww preset importer | First low-friction preset |
| S1-15 | P1 | Create basic import success and portfolio shell screens | Demoable UX |
| S1-16 | P1 | Add admin template manager for Groww/default/custom mappings | Broker template memory |
| S1-17 | P1 | Add parser and import tests | Confidence layer |
| S1-18 | P2 | Research broker connected-import feasibility for Groww and Zerodha | Post-Sprint 1 recommendation |

## Proposed Database Entities for Sprint 1

These are the minimum entities recommended for this sprint.

### `users`

- id
- email
- auth_provider
- created_at

### `portfolios`

- id
- user_id
- name
- base_currency
- created_at

### `brokers`

- id
- slug
- display_name
- country_code

### `source_accounts`

- id
- portfolio_id
- broker_id
- display_name
- account_reference

### `import_files`

- id
- portfolio_id
- uploaded_by
- file_name
- file_type
- storage_path
- import_mode
- preset_slug
- status
- created_at

### `import_templates`

- id
- portfolio_id
- name
- import_mode
- preset_slug
- mapping_json
- created_at

### `import_row_errors`

- id
- import_file_id
- row_number
- error_code
- error_message
- raw_row_json

### `assets`

- id
- symbol
- isin
- display_name
- exchange
- asset_type
- country_code

### `transactions`

- id
- portfolio_id
- import_file_id
- source_account_id
- asset_id
- transaction_type
- quantity
- price
- transaction_date
- fees
- taxes
- source_row_number
- raw_row_json

### `holding_snapshots`

- id
- portfolio_id
- import_file_id
- source_account_id
- asset_id
- quantity
- average_cost
- snapshot_date
- source_row_number
- raw_row_json

## Import Schema Specification for Sprint 1

### Generic holdings import fields

Required:

- asset symbol or ISIN
- quantity

Optional:

- display name
- exchange
- average cost
- current price
- broker
- account
- asset type
- snapshot date

### Generic transaction import fields

Required:

- asset symbol or ISIN
- transaction type
- quantity
- price
- transaction date

Optional:

- display name
- exchange
- broker
- account
- fees
- taxes
- order id
- note

### Validation rules

- imports must declare whether they are holdings-only or transaction-history unless preset logic detects it confidently
- rows missing required fields should not be committed silently
- invalid rows should be captured in error records
- partially valid files should import valid rows and report invalid rows clearly
- transaction-history imports must detect sell-before-buy and more-sells-than-buys cases
- rows that cannot support trusted realized P&L should be captured as warnings even when the transaction itself is valid
- realized P&L must be marked trusted, partial, or unavailable based on import completeness

### Import issue codes for Sprint 1

Minimum issue codes:

- `sell_before_buy`
- `oversold_position`
- `missing_cost_basis`
- `invalid_required_value`
- `invalid_transaction_side`
- `skipped_order_status`

### Template memory requirements for Sprint 1

Mapping templates should become a visible admin/product concept, not just backend records.

Minimum template manager capabilities:

- list saved templates
- show template name, broker/preset key, import kind, source file type, currency, and mapped fields
- clone a preset into a workspace-owned custom template
- edit mapped fields for a custom template
- save a detected mapping after upload
- show last-used import metadata when available

## Suggested Execution Order Inside the Sprint

### Days 1 to 2

- finalize stack defaults
- create backend project
- add auth
- define schema

### Days 3 to 5

- file upload and storage
- CSV and XLSX parsing
- canonical import schema

### Days 6 to 8

- import issue detection
- preview and validation UI
- import persistence

### Days 9 to 10

- mapping UI
- template manager
- preset importer
- import history
- tests
- polish and QA

## Risks

### Risk: backend choice delays the sprint

Mitigation:

- accept the recommended default unless there is a strong objection

### Risk: Excel parsing creates edge-case drag

Mitigation:

- support only the first selected worksheet flow initially
- defer advanced workbook handling

### Risk: preset importer consumes too much time

Mitigation:

- keep the preset thin and built on top of the generic mapper

### Risk: scope creep into accounting logic

Mitigation:

- explicitly defer FIFO and final P&L to Sprint 2

## Definition of Done

Sprint 1 is complete when:

- the app uses persistent backend storage for import workflows
- a user can sign in
- a user can upload a CSV or XLSX file
- a user can map fields and preview normalized data
- a user can save a mapping template
- a user can inspect saved broker/custom templates in admin
- transaction-history imports show warnings for missing cost basis and unmatched sells
- a user can commit an import and see it in import history
- one preset importer exists
- build and type health are stable enough to continue

## Recommended Kickoff Decision

The confirmed kickoff choices are:

- backend: `Supabase`
- first preset: `Groww`
- UX direction: `dense pro UI with informed storyline`

These decisions are strong enough to start Sprint 1 implementation immediately.
