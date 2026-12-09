# Project structure

```text
legal-app/
├── app/                                  # Python API and application
│   ├── main.py                           # Creates FastAPI app, middleware, routers, startup
│   ├── config.py                         # Cached .env and environment settings
│   ├── db.py                             # PostgreSQL/SQLite connection helpers
│   ├── schemas.py                        # API request and response models
│   ├── dependencies.py                   # Current-user and administrator dependencies
│   ├── routers/                          # HTTP endpoints and request handling
│   │   ├── auth.py                       # Registration, sign-in, account endpoints
│   │   ├── chat.py                       # Search, chat, preparation, evaluation endpoints
│   │   ├── admin.py                      # Admin, review, publish, upload, backup endpoints
│   │   ├── site.py                       # Health and editable site content endpoints
│   │   └── frontend.py                   # Page routes, built frontend, SPA fallback
│   ├── services/                         # Business logic; no FastAPI imports
│   │   ├── auth.py
│   │   ├── admin.py
│   │   ├── backup.py
│   │   ├── catalog.py
│   │   ├── evaluation.py
│   │   ├── imports.py
│   │   ├── storage.py
│   │   ├── site_content.py
│   │   ├── legal_answer.py
│   │   ├── language.py
│   │   └── query_analysis.py
│   └── rag/                              # Document extraction and retrieval
│       ├── extract.py
│       ├── tables.py                     # Persisted legal chunk data shape
│       └── store.py
├── ui/                                   # React + Vite + Tailwind frontend source
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx                      # React entry point
│       ├── routes.jsx                    # URL-to-page map
│       ├── styles.css                    # Global styles
│       ├── api/                          # Centralized HTTP client and API modules
│       │   ├── client.js
│       │   ├── chat.js
│       │   ├── auth.js
│       │   └── admin.js
│       ├── hooks/                        # Reusable search and auth logic
│       │   ├── useLegalSearch.js
│       │   └── useAuth.js
│       ├── components/
│       │   ├── layout/                   # Individually editable shared layout pieces
│       │   │   ├── Header.jsx
│       │   │   ├── Footer.jsx
│       │   │   ├── Brand.jsx
│       │   │   └── SiteLayout.jsx
│       │   ├── search/                   # Question, follow-up, answer and evidence UI
│       │   └── admin/                    # Backup panel and account review table
│       ├── pages/
│       │   ├── HomePage.jsx              # Assembles the public legal search page
│       │   ├── EvaluationPage.jsx
│       │   ├── NotFoundPage.jsx
│       │   ├── auth/                     # Login, registration, shared auth form
│       │   ├── account/                  # Account page
│       │   └── admin/                    # Dashboard and document review pages
│       └── shared/classes.js
├── frontend-dist/                        # Built React output, ignored and rebuilt for deployment
├── data/
│   ├── source-documents/                 # Tracked original legal PDFs
│   ├── uploads/                          # Existing imported source files
│   ├── storage/                          # Private runtime originals
│   ├── models/                           # Local embedding model cache
│   └── legal_index.sqlite3               # Local development database only
├── scripts/                              # Import, OCR, migration, maintenance
├── tests/
│   ├── backend/                          # Python tests
│   └── ui/                               # Browser workflow checks
├── docs/
│   ├── reports/                          # Collection and migration reports
│   └── ...                               # Architecture and operating guides
├── .env                                  # Local secrets; ignored by Git
├── .env.example                          # Safe configuration template
├── pyproject.toml
├── package.json                          # Root frontend build shortcuts
└── README.md
```

Production uses PostgreSQL and a persistent private storage volume. SQLite is retained only for local development. Run `npm ci --prefix ui` and `npm run ui:build` from the project root during deployment; `frontend-dist` is ignored by Git and must exist before FastAPI starts.
