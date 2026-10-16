# Developer Task: Field Service / Customer Support Frontend Revamp & Site Detail Page

**Assigned To:** Frontend Developer  
**Module:** Customer Support & Field Service Execution (`src/pages/shared/field_service/`)  
**Design Standard:** ApoCorp Enterprise Theme (`#122C41` Primary, `#e2e8f0` Borders, Inter Typography, Clean Card Layouts)  
**Priority:** High  

---

## 1. Executive Summary & Objective

We have recently built the core functionality for the **Customer Support & Field Service Module** (including Site Tracking, Tickets, Visits, Commercial Enquiries, Dual-line Quotations, and Order Acknowledgements). 

Currently, certain interfaces (especially **Site Tracking / Open Sites**) feel cluttered ("looks like a mess" with text crammed into table cells and modal popups) and are missing a dedicated **Full-Page Site Detail View**.

Your objective is to:
1. **Build a dedicated Site Detail Page** (`OpenSiteDetail.jsx` / `SiteDetail.jsx`) accessible at `/field-service/open-sites/:id` (for both `manager` and `employee`).
2. **Declutter & redesign `OpenSitesList.jsx`** so the table is elegant, easy to read, and clicking anywhere on a row smoothly navigates to the new Site Detail page.
3. **Enhance theme consistency** across the newly implemented Commercial Pipeline (`ServiceEnquiry`, `ServiceQuotation`, `ServiceOA`) and ensure document attachments and print actions are complete.

---

## 2. Task 1: Clean Up & Redesign `OpenSitesList.jsx`

### Current Problem
- Cells in the table currently cram multiple lines of text, multiple badges (`1 Dispatch`, `• 2 Item lines`), and buttons (`View Landed Equipment →`, `+ Raise Ticket`, `Details`, `Close`) all into small table cells.
- Clicking "Details" opens a cramped drawer/modal rather than a dedicated page.

### Required Changes in `OpenSitesList.jsx`
1. **Clickable Table Rows**:
   - Make the entire `<tr>` clickable (`cursor: pointer`). Clicking navigates to `/${role}/field-service/open-sites/${site.id}`.
2. **Declutter Table Columns**:
   - **Site Number**: Bold monospace pill badge (`SITE-2026-0001`), primary color `#122C41`.
   - **Customer & Plant**: Customer name in bold primary font, site name/unit as a clean muted subtitle below it.
   - **Location & Region**: Clean city name with a region badge (`WEST`, `NORTH`, etc.) formatted with distinct subtle colors (e.g. West = purple-tint `#f3e8ff`, North = blue-tint `#e0f2fe`).
   - **Dispatched Equipment**: Remove inline links and cramped bullet lists. Simply show a badge like `1 Dispatch • 2 Items` that opens the detail page.
   - **Target Visit Date**: Format as `DD-MMM-YYYY` (e.g. `01 Oct 2026`). If overdue, highlight with a subtle warning pill badge (e.g., `#fef2f2`, red text).
   - **Status**: Standard pill badge with circular dot indicator (`Open (Awaiting Visit)`, `Ticket Raised ✓`, `Closed`).
   - **Actions Column (Cleaned Up)**:
     - Keep it minimal: A primary button `+ Raise Ticket` (only if status is `OPEN`), and an icon button or simple `View Details →` button.
     - Move heavy actions (like site closure, viewing raw JSON manifests, editing target dates) to the new Detail Page.
3. **Search & Filter Bar**:
   - Standardize search input with quick-clear button, region dropdown, and status tabs (`All Sites`, `Awaiting Visit`, `Ticket Raised`, `Closed`).

---

## 3. Task 2: Build Dedicated Site Detail Page (`OpenSiteDetail.jsx`)

Create a new file at:  
`src/pages/shared/field_service/OpenSiteDetail.jsx`

Register routes in `src/router.jsx`:
- Manager: `/manager/field-service/open-sites/:id`
- Employee: `/employee/field-service/open-sites/:id`

### Layout & Sections to Implement:

#### A. Header & Breadcrumb
- Breadcrumb: `← Back to Site Tracking`
- Document Identifier: `Site Tracking / Commissioning File`
- Title: Site Number (`SITE-2026-0001`) with Status Badge (`Open`, `Ticket Raised`, `Closed`)
- Top Right Actions:
  - `+ Raise Service Ticket` (triggers ticket modal if not raised yet)
  - `Edit Target Date & Readiness` (modal/inline editor)
  - `Close Site` (with confirmation modal)

#### B. Customer & Plant Site Card
- Customer Name & Code (links to Customer Detail page)
- Plant / Site Name (e.g., *NTPC Dadri Super Thermal Unit 4*)
- Site Address & City
- Region
- Primary Contact Person: Name, Phone, Email, Designation

#### C. Landed Equipment & Dispatches (Critical)
- An expansive table listing all products delivered to this site that need installation, testing, or commissioning:
  - **BackOrder / Dispatch #**: e.g., `BO-2026-0001` (link to logistics if available)
  - **Item / Equipment Name**: e.g., `SWAS Conditioning Panel`, `CEMS Sampling Probe`
  - **Part / Model #**
  - **Quantity & Unit**
  - **Dispatch Date**
  - **Delivery Challan Reference**
  - **Warranty Expiry / Commissioning Window**

#### D. Visit Readiness & Scheduling Timeline Card
- Target Visit Date
- Countdown / Readiness Status:
  - *Ready for Engineer Visit*
  - *Civil / Mechanical Works in Progress by Client*
  - *Awaiting Client Gate Pass / Safety Clearance*
- Notes from logistics or sales team on site preparation

#### E. Commissioning Ticket & Field Visit History Card
- If a ticket was raised (`linked_ticket`), display:
  - Ticket Number (`TKT-2026-0001`) with direct clickable link to `ServiceTicketDetail.jsx`
  - Assigned Field Engineer (Name, Skill Tier, Contact Phone)
  - SLA Deadline & Priority
  - List of visits logged by engineers against this site with check-in timestamps and visit report status.

#### F. Site Documentation & Attachments
- Ability to view and upload site-specific documents:
  - GA & Layout Drawings
  - P&ID Diagrams
  - Pre-Commissioning Checklist
  - Safety Induction Form
  - Site Photos
- Integrates with the backend `ServiceDocument` API (`/api/field-service/documents/`).

---

## 4. Task 3: Theme Polish & Consistency Review Across Module

Please audit and harmonize all screens under `src/pages/shared/field_service/` to match ApoCorp's primary style:

### Theme Tokens to Enforce:
- **Primary Color**: `#122C41` (Deep Navy) for headers, table headings, and primary CTA buttons.
- **Accent Blue**: `#2563eb` for links and active states.
- **Card Styling**:
  ```css
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 20px 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  ```
- **Tables**:
  - Header background: `#f8fafc`
  - Table header text: `11px`, `uppercase`, `letter-spacing: 0.05em`, color `#64748b`
  - Table cell text: `13px`, `#334155`, padding `12px 16px`
  - Row hover effect: `background: #f8fafc`
  - Alternating or border-bottom: `1px solid #e2e8f0`

### Specific Screens to Verify:
1. **`ServiceEnquiryList.jsx` & `ServiceEnquiryDetail.jsx`**:
   - Ensure the debounced `CustomerSearchSelect` is working smoothly.
   - Verify origin badges (`DIRECT`, `VISIT_REQUIREMENT`, `CONTRACT_RENEWAL`).
2. **`ServiceQuotationList.jsx` & `ServiceQuotationDetail.jsx`**:
   - Check line items table: `SERVICE` lines (blue pill) vs `PRODUCT_SPARE` lines (amber pill).
   - Ensure tax and grand total summary cards align neatly on the right side.
   - Check the "+ Add Line Item" modal layout.
3. **`ServiceOAList.jsx` & `ServiceOADetail.jsx`**:
   - Check the dual service/spares tables.
   - Check that "Confirm SOA & Generate Contracts" button is prominent and shows spawned contracts cleanly.
4. **`ServiceVisitDetail.jsx`**:
   - Verify the "On-Site Requirements Flagged for Review" section.
   - Ensure the "+ Flag Required Spare / Instrument" modal and manager "Review & Decide" modal fit nicely on standard screens.

---

## 5. Technical References & API Endpoints

### 1. Open Site API
- `GET /api/field-service/open-sites/`: List open sites (supports `status`, `region`, `search` query params)
- `GET /api/field-service/open-sites/{id}/`: Detail of a specific site
- `PATCH /api/field-service/open-sites/{id}/`: Update site (e.g. `target_visit_date`, `notes`, `contact_person`)
- `POST /api/field-service/open-sites/{id}/raise-ticket/`:
  ```json
  {
    "ticket_type": "INSTALLATION",
    "priority": "MEDIUM",
    "assigned_engineer": "<engineer_uuid>",
    "problem_description": "Commissioning visit",
    "sla_deadline": "2026-10-15"
  }
  ```
- `POST /api/field-service/open-sites/{id}/close-site/`:
  ```json
  {
    "closure_remarks": "Commissioning completed and handed over"
  }
  ```

### 2. Service Documents API
- `GET /api/field-service/documents/?ticket={id}` or `?visit={id}` or `?contract={id}`
- `POST /api/field-service/documents/` (multipart form-data for file upload)

---

## 6. Definition of Done (Checklist for PR)

- [ ] `OpenSiteDetail.jsx` created and tested for both manager and employee routes.
- [ ] `OpenSitesList.jsx` table redesigned: no cramped multi-line buttons in cells, clean badges, full-row click opens detail page.
- [ ] All table headers, cards, and modal dialogs match ApoCorp theme (`#122C41`, `#e2e8f0`, `14px` radius).
- [ ] Running `npm run build` succeeds with 0 errors.
- [ ] End-to-end navigation verified in browser: `Open Sites List` $\rightarrow$ `Site Detail` $\rightarrow$ `Raise Ticket` $\rightarrow$ `Ticket Detail`.
