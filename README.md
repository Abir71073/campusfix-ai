# CampusFix

CampusFix lets students report facilities problems on a campus floor plan. Administrators triage incidents, assign staff and monitor repairs.

## How triage works

- **Location** comes from the shared blueprint room list. New reports leave GPS fields empty. Existing records are unchanged.
- **Matching** considers unresolved incidents in the same room, including assigned work. PostgreSQL ranks same-category exact descriptions first, then equipment and symptom text relevance, category agreement and recency. Cross-category matches require model verification. Up to five candidates go to Groq for verification. Same-category normalized exact matches skip this second request. The model must return a shortlisted ID and confidence above 75. This threshold is a heuristic. Without Groq, local rules classify reports and only exact normalized text merges.
- **Priority** uses the highest reported severity and safety risk. Each additional distinct reporter adds 10 points up to 20. Repeat reports from one account add no extra points.
- **Maintenance trends** flag three or more separate incidents per room and category in 28 days. Five trigger high risk. A spike requires at least three incidents in seven days and at least twice the previous three weeks’ weekly average. These rules highlight inspection needs. They do not predict equipment failure dates.
- **Resolution rate** counts resolved or closed incidents among those opened in the last 30 days plus any older unresolved backlog. Empty history displays a dash.

## Verification

Run `npm test` for local API tests with in-memory PGlite and simulated model responses. Run `npm run lint` and `npm run build` for type and production checks.

Use `npm run evaluate` for offline matching metrics on eight synthetic pairs. For an optional comparison, `npm run evaluate -- --live` sends synthetic examples to Groq and may incur API charges. The script measures the final matching decision on supplied pairs, excluding retrieval and classification. The sample is too small to estimate campus-wide accuracy. Review missed paraphrases and false merges before changing the threshold.

## Team Members

- Abir Kumar Chakraborty
- Sounok Ghosh
- Sweta Mandal
- Tanisha Nandi

## Project Structure

```text
.
├── .env.example                # Environment variables template
├── .gitignore                  # Git ignore rules
├── drizzle.config.ts           # Drizzle ORM configuration
├── index.html                  # Main HTML entry point
├── package.json                # Project dependencies and scripts
├── server.ts                   # Express backend server entry point
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite bundler configuration
└── src/                        # Source code
    ├── App.tsx                 # Main React Application component
    ├── index.css               # Global Tailwind CSS
    ├── main.tsx                # React DOM rendering entry
    ├── ai/
    │   └── analyzer.ts         # AI analysis and clustering logic (Groq API)
    ├── api/
    │   ├── analytics.ts        # Analytics API endpoints
    │   ├── auth.ts             # Authentication API endpoints
    │   ├── complaints.ts       # Complaints submission & processing endpoints
    │   └── incidents.ts        # Incident management endpoints
    ├── components/
    │   ├── BlueprintMap.tsx    # Interactive campus map component
    │   └── Layout.tsx          # Shared application layout structure
    ├── contexts/
    │   └── AuthContext.tsx     # Authentication state management
    ├── db/
    │   ├── index.ts            # Database connection setup
    │   ├── init.ts             # Database schema initialization script
    │   ├── schema.ts           # Drizzle ORM schema definitions
    │   └── seed.ts             # Database seeding script
    ├── lib/
    │   └── utils.ts            # Utility functions (e.g., Tailwind class merger)
    └── pages/
        ├── AdminDashboard.tsx      # Admin overview and statistics
        ├── AdminIncidents.tsx      # Admin incident list and management
        ├── CampusMap.tsx           # Full-screen interactive blueprint view
        ├── IncidentDetail.tsx      # Detailed view for a single incident
        ├── Login.tsx               # User login and registration
        ├── PredictiveMaintenance.tsx # Predictive analytics page
        ├── ReportIssue.tsx         # Student form to report a new issue
        ├── StaffDashboard.tsx      # Staff assignment and task overview
        └── StudentDashboard.tsx    # Student overview of reported issues
```

## Installation Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v22 or higher recommended)
- Embedded PostgreSQL via PGlite (installed with dependencies)
- Groq API Key for AI features

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Abir71073/campusfix-ai.git
   cd campusfix-ai
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Set a private `JWT_SECRET`. Set `GROQ_API_KEY` for AI analysis or leave it blank to run offline.

4. **Initialize Database**
   The server initializes tables and indexes in the local `.database` folder on startup.

5. **Run the Application**
   For development, this runs both the Express backend and Vite frontend via `tsx`:
   ```bash
   npm run dev
   ```

6. **Build for Production**
   To compile the TypeScript backend and Vite frontend for production:
   ```bash
   npm run build
   ```

7. **Start Production Server**
   ```bash
   npm start
   ```

## Usage

Once the server is running, navigate to `http://localhost:3000` in your browser. 
- You can register a new account as an **Admin**, **Staff**, or **Student**.
- **Admin**: Full access to analytics, incident management, and staff assignments.
- **Staff**: View assigned incidents, update statuses, and check the campus map.
- **Student**: Report new issues and track the status of existing complaints.
