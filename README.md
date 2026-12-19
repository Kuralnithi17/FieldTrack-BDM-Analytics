# FieldTrack – BDM Analytics Platform

A field sales management and analytics platform designed to help businesses manage Business Development Managers (BDMs), monitor retail outlet activity, track sales performance, plan field visits, and manage customer follow-ups.

## Overview

FieldTrack provides a centralized platform for field sales operations across multiple territories. It combines outlet information, monthly billing records, field visit tracking, GPS-based proximity evidence, and follow-up management into one application.

## Key Features

- **BDM Dashboard:** View BDM profiles, territory information, and outlet statistics.
- **Outlet Management:** Browse, search, filter, and view retail outlet details.
- **Billing Analytics:** Review monthly billing records and outlet-level sales performance.
- **Beat Planning:** Prioritize outlets based on status, billing records, and visit activity.
- **Visit Management:** Record field visits with business discussions and outlet-specific checklists.
- **GPS Evidence:** Capture device location and compare it with registered outlet coordinates when available.
- **Follow-up Tracking:** Record agreed actions, follow-up dates, and completion status.
- **Visit History:** Review previously recorded FieldTrack visits.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Python, FastAPI |
| Database | SQLite |
| API Communication | REST API, Axios |
| Data Processing | Python, Pandas |
| Location Tracking | Browser Geolocation API |

## Project Structure

```text
FDE_BDM_Analytics/
│
├── backend/
│   ├── data/
│   │   ├── bdms.csv
│   │   ├── billing-monthly.csv
│   │   ├── outlets.csv
│   │   └── visit-log.csv
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── BDM_Analysis.ipynb
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Kuralnithi17/FieldTrack-BDM-Analytics.git
cd FieldTrack-BDM-Analytics
```

### 2. Start the Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows:**
```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

Backend API: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173`

## Important Assumptions and Limitations

- Territory-based outlet suggestions are derived from available location and territory information. Individual BDM-to-outlet assignments are not explicitly available in the source data.
- GPS proximity is supporting location evidence, not proof that a business conversation took place.
- Closely located outlets may not be distinguishable using GPS alone.
- Missing outlet coordinates can prevent proximity verification.
- A missing billing record does not necessarily mean that an outlet generated zero sales.
- Historical source visit records and newly submitted FieldTrack visits are treated separately.
- Follow-up completion reflects updates recorded within FieldTrack.
- The application uses the supplied sample datasets and is intended as a functional prototype rather than a production deployment.

## Future Enhancements

- Role-based authentication for BDMs and administrators.
- Individual BDM outlet assignment management.
- Improved map-based beat planning and route optimization.
- Automated sales trend analysis and performance alerts.
- Cloud database integration and production deployment.
- Offline visit capture with synchronization.

## Author

**Kuralnithi K**

B.Tech – Information Technology

GitHub: [Kuralnithi17](https://github.com/Kuralnithi17)

---

*FieldTrack – Making field sales operations more organized, measurable, and actionable.*