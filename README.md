# CampusFix

CampusFix is a comprehensive, AI-powered campus incident management system. It allows students to report issues, enables administrative oversight, and assigns tasks to staff members efficiently. The application features real-time blueprint mapping, AI-based incident prioritization and summarization, and comprehensive dashboards for all user roles.

## Unique Product Features

- **AI-Powered Deduplication & Clustering**: Uses advanced LLM analysis (via Groq API) to automatically detect and merge duplicate reports from multiple students into a single master incident, reducing administrative clutter.
- **Automated Priority Scoring**: Intelligently calculates an issue's priority score based on safety risk, operational severity, and the volume of similar reports, ensuring critical infrastructure issues are addressed first.
- **Interactive Blueprint Mapping**: Goes beyond standard maps by featuring a custom 2D/3D spatial blueprint of the campus, allowing staff to visualize incident clusters and navigate directly to the exact location of a reported issue.
- **Predictive Maintenance Analytics**: Analyzes historical incident data to identify anomalies, forecast potential future infrastructure failures, and highlight high-risk zones before they break down.
- **Smart Technician Dispatch**: Features real-time availability tracking and specialty-based filtering, allowing administrators to assign the right technician (e.g., plumber vs. electrician) to the right job instantly.
- **Role-Based Ecosystem**: A fully integrated full-stack environment providing tailored, distinct experiences for Students (reporters), Staff (resolvers), and Administrators (overseers).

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
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- PostgreSQL database
- Groq API Key for AI features

### Setup

1. **Clone the repository**
   ```bash
   git clone <your-repository-url>
   cd campusfix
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
   Add your database URL and API Key:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/campusfix"
   GROQ_API_KEY="your_groq_api_key_here"
   ```

4. **Initialize Database**
   The application uses a PostgreSQL connection. Ensure your database is running, then the server will automatically initialize the tables upon starting via the `init.ts` script.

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
