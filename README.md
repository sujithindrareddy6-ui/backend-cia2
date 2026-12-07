# LearningResource Checker

A complete, production-ready **MERN** (MongoDB, Express, React, Node.js) study link quality tracker that lets courses and learners track link verification dates, record link checks, report broken links, and rate course relevance.

## Features
- **Last-Verified Date & Checked Status:** Every study link prominently displays its `lastVerifiedAt` timestamp (exact date + relative time, or `Not yet verified` / `Never checked`), `Checked` vs `Unchecked` badge, and a verification audit log keeping the last 20 checks.
- **Record Link Checks (`POST /api/resources/:id/verify`):** Quick inline check form on every card (plus Check Log tab in the drawer) to mark links `Verified`, `Outdated`, or `Broken` with reviewer name and optional note.
- **Broken Link Reporting (`POST /api/resources/:id/report-broken`):** One-click flow to report broken links, incrementing `brokenReportCount`, updating status to `broken`, and appending entries to both `feedback` and `verificationHistory`.
- **Course Relevance Feedback (`POST /api/resources/:id/feedback`):** Submit `helpful`, `outdated`, `irrelevant`, or `broken_link` feedback; automatically recalculates `relevanceScore` (`helpful` vs `irrelevant`) and updates resource status when needed.
- **Search, Filter & Sort:** Live search across title, URL, `courseCode`, and `courseName`; filter by course, status (`verified`, `needs_review`, `broken`), or `Checked Only`; sort by `newest`, `lastVerified`, `mostReported`, or `relevance`.
- **Validation & Centralized Error Handling:** Zod schema validation for all bodies, query strings, and MongoDB ObjectIds with consistent `{ success: false, error: { code, message, details } }` error envelopes.

## Architecture

```text
learning-resource-checker/
├── server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── middleware/
│   │   │   ├── errorHandler.js
│   │   │   └── validate.js
│   │   ├── models/LearningResource.js
│   │   ├── controllers/resourceController.js
│   │   ├── routes/resourceRoutes.js
│   │   ├── seed/seedData.js
│   │   └── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/resourcesApi.js
│   │   ├── components/
│   │   │   ├── HeaderStats.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   ├── ResourceCard.jsx
│   │   │   ├── AddResourceModal.jsx
│   │   │   ├── FeedbackDrawer.jsx
│   │   │   └── ToastBanner.jsx
│   │   ├── hooks/useResources.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
└── README.md
```

## Setup & Run Instructions

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Files
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 3. Start MongoDB & Run the Backend
With a local MongoDB instance running on `mongodb://127.0.0.1:27017`:
```bash
cd server
npm run seed   # Optional: server also auto-runs seedIfEmpty() on startup
npm run dev
```

> **No local MongoDB installed?** Run `npm run dev:memory` (`USE_MEMORY_DB=true`) inside `server/` to boot an ephemeral in-memory MongoDB instance with 10 pre-seeded study links. On macOS, if AirPlay Receiver occupies port `5000`, run `USE_MEMORY_DB=true PORT=5050 npm run dev` and `VITE_PROXY_TARGET=http://localhost:5050 npm run dev` in `client/`.

### 4. Run the Frontend
```bash
cd client
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns `{ success: true, status: "ok", timestamp }` |
| `GET` | `/api/resources` | Query `search`, `course`, `status`, `checkedOnly`, `sort`; returns resources, `summary`, and `courses` |
| `GET` | `/api/resources/:id` | Fetch single resource with `feedback` and `verificationHistory` |
| `POST` | `/api/resources` | Create a new study link resource |
| `PATCH` | `/api/resources/:id` | Edit resource metadata (`title`, `url`, `courseCode`, `courseName`, `resourceType`, `status`) |
| `POST` | `/api/resources/:id/verify` | Record a check (`checkedBy`, `outcome`, `note`), update `isChecked`, `checkCount`, `status`, and `lastVerifiedAt` |
| `POST` | `/api/resources/:id/report-broken` | Report a broken link (`authorName`, `reason`, `comment`) |
| `POST` | `/api/resources/:id/feedback` | Submit `helpful`, `outdated`, `irrelevant`, or `broken_link` feedback |
| `DELETE` | `/api/resources/:id` | Delete a resource |
