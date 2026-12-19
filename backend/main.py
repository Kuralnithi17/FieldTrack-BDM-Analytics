
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import pandas as pd
import sqlite3
import json
import uuid
from datetime import datetime

app = FastAPI(title="FieldTrack API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------
# Load actual CSV files
# --------------------------------

outlets = pd.read_csv("data/outlets.csv")
bdms = pd.read_csv("data/bdms.csv")
billing = pd.read_csv("data/billing-monthly.csv")

billing["Outlet Code"] = (
    billing["Outlet Code"].fillna("").astype(str).str.strip()
)

billing["Value"] = pd.to_numeric(
    billing["Value"], errors="coerce"
).fillna(0)

billing["Units"] = pd.to_numeric(
    billing["Units"], errors="coerce"
).fillna(0)


# --------------------------------
# SQLite Database Setup
# --------------------------------

DB_NAME = "fieldtrack.db"


def create_visits_table():
    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS visits (
            visit_id TEXT PRIMARY KEY,
            bdm_code TEXT NOT NULL,
            bdm_name TEXT NOT NULL,
            outlet_code TEXT NOT NULL,
            outlet_name TEXT NOT NULL,
            town TEXT,
            outlet_type TEXT,
            visit_date TEXT NOT NULL,
            gps_latitude REAL,
            gps_longitude REAL,
            gps_accuracy REAL,
            distance_meters REAL,
            gps_status TEXT,
            gps_explanation TEXT,
            checklist_answers TEXT,
            stock_availability TEXT,
            customer_demand TEXT,
            issue TEXT,
            collection_status TEXT,
            agreed_action TEXT,
            follow_up_date TEXT,
            next_order TEXT,
            follow_up_status TEXT DEFAULT 'Pending'
        )
    """)

    connection.commit()
    connection.close()


# --------------------------------
# Database Migration
# --------------------------------

def ensure_database_columns():
    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()

    cursor.execute("PRAGMA table_info(visits)")
    columns = [row[1] for row in cursor.fetchall()]

    # Add follow-up status if missing
    if "follow_up_status" not in columns:
        cursor.execute("""
            ALTER TABLE visits
            ADD COLUMN follow_up_status TEXT DEFAULT 'Pending'
        """)

    # Add GPS explanation if missing
    if "gps_explanation" not in columns:
        cursor.execute("""
            ALTER TABLE visits
            ADD COLUMN gps_explanation TEXT
        """)

    # Existing visits without follow-up dates
    cursor.execute("""
        UPDATE visits
        SET follow_up_status = NULL
        WHERE follow_up_date IS NULL OR follow_up_date = ''
    """)

    connection.commit()
    connection.close()


create_visits_table()
ensure_database_columns()


# --------------------------------
# Visit Request Model
# --------------------------------

class VisitCreate(BaseModel):
    bdm_code: str
    bdm_name: str
    outlet_code: str
    outlet_name: str

    town: Optional[str] = None
    outlet_type: Optional[str] = None

    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    gps_accuracy: Optional[float] = None
    distance_meters: Optional[float] = None
    gps_status: Optional[str] = "Not captured"
    gps_explanation: Optional[str] = None

    checklist_answers: Optional[dict] = None

    stock_availability: Optional[str] = None
    customer_demand: Optional[str] = None
    issue: Optional[str] = None
    collection_status: Optional[str] = None
    agreed_action: Optional[str] = None
    follow_up_date: Optional[str] = None
    next_order: Optional[str] = None


# --------------------------------
# Existing API Endpoints
# --------------------------------

@app.get("/")
def home():
    return {"message": "FieldTrack API is running"}


@app.get("/bdms")
def get_bdms():
    return bdms.fillna("").to_dict(orient="records")


@app.get("/outlets")
def get_outlets():
    return outlets.fillna("").to_dict(orient="records")


@app.get("/billing/{outlet_code}")
def get_outlet_billing(outlet_code: str):

    outlet_billing = billing[
        billing["Outlet Code"] == outlet_code
    ]

    return outlet_billing.fillna("").to_dict(orient="records")


@app.get("/test-billing")
def test_billing():
    return billing["Outlet Code"].drop_duplicates().head(10).tolist()


# --------------------------------
# Billing Summary API
# --------------------------------

@app.get("/billing-summary")
def get_billing_summary():

    summaries = []

    for _, outlet in outlets.iterrows():

        outlet_code = str(
            outlet["Outlet Code"]
        ).strip()

        outlet_records = billing[
            billing["Outlet Code"] == outlet_code
        ].copy()

        if outlet_records.empty:

            summaries.append({
                "outlet_code": outlet_code,
                "has_billing": False,
                "billing_records": 0,
                "total_value": 0,
                "total_units": 0,
                "latest_month": None,
                "latest_value": 0,
                "latest_units": 0
            })

            continue

        outlet_records["_month_date"] = pd.to_datetime(
            outlet_records["Month"],
            errors="coerce"
        )

        outlet_records = outlet_records.sort_values(
            "_month_date"
        )

        latest_record = outlet_records.iloc[-1]

        summaries.append({
            "outlet_code": outlet_code,
            "has_billing": True,
            "billing_records": len(outlet_records),
            "total_value": round(
                float(outlet_records["Value"].sum()), 2
            ),
            "total_units": round(
                float(outlet_records["Units"].sum()), 2
            ),
            "latest_month": str(latest_record["Month"]),
            "latest_value": round(
                float(latest_record["Value"]), 2
            ),
            "latest_units": round(
                float(latest_record["Units"]), 2
            )
        })

    return summaries


# --------------------------------
# Save Visit API
# --------------------------------

@app.post("/visits")
def save_visit(visit: VisitCreate):

    visit_id = "V" + uuid.uuid4().hex[:8].upper()
    visit_date = datetime.now().isoformat()

    follow_up_status = (
        "Pending" if visit.follow_up_date else None
    )

    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()

    try:
        cursor.execute("""
            INSERT INTO visits (
                visit_id, bdm_code, bdm_name,
                outlet_code, outlet_name, town, outlet_type,
                visit_date, gps_latitude, gps_longitude,
                gps_accuracy, distance_meters, gps_status,
                gps_explanation, checklist_answers,
                stock_availability, customer_demand,
                issue, collection_status, agreed_action,
                follow_up_date, next_order, follow_up_status
            )
            VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
        """, (
            visit_id,
            visit.bdm_code,
            visit.bdm_name,
            visit.outlet_code,
            visit.outlet_name,
            visit.town,
            visit.outlet_type,
            visit_date,
            visit.gps_latitude,
            visit.gps_longitude,
            visit.gps_accuracy,
            visit.distance_meters,
            visit.gps_status,
            visit.gps_explanation,
            json.dumps(visit.checklist_answers or {}),
            visit.stock_availability,
            visit.customer_demand,
            visit.issue,
            visit.collection_status,
            visit.agreed_action,
            visit.follow_up_date,
            visit.next_order,
            follow_up_status
        ))

        connection.commit()

    except sqlite3.Error as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not save visit: {str(error)}"
        )

    finally:
        connection.close()

    return {
        "message": "Visit saved successfully",
        "visit_id": visit_id,
        "follow_up_status": follow_up_status,
        "gps_explanation": visit.gps_explanation
    }


# --------------------------------
# Mark Follow-up as Completed API
# --------------------------------

@app.patch("/visits/{visit_id}/follow-up")
def complete_follow_up(visit_id: str):

    connection = sqlite3.connect(DB_NAME)
    cursor = connection.cursor()

    cursor.execute("""
        SELECT follow_up_date
        FROM visits
        WHERE visit_id = ?
    """, (visit_id,))

    visit = cursor.fetchone()

    if visit is None:
        connection.close()
        raise HTTPException(
            status_code=404,
            detail="Visit not found"
        )

    if not visit[0]:
        connection.close()
        raise HTTPException(
            status_code=400,
            detail="No follow-up date exists for this visit"
        )

    cursor.execute("""
        UPDATE visits
        SET follow_up_status = 'Completed'
        WHERE visit_id = ?
    """, (visit_id,))

    connection.commit()
    connection.close()

    return {
        "message": "Follow-up marked as completed",
        "visit_id": visit_id,
        "follow_up_status": "Completed"
    }


# --------------------------------
# Retrieve Saved Visits API
# --------------------------------

@app.get("/visits")
def get_visits():

    connection = sqlite3.connect(DB_NAME)
    connection.row_factory = sqlite3.Row
    cursor = connection.cursor()

    cursor.execute(
        "SELECT * FROM visits ORDER BY visit_date DESC"
    )

    visits = [dict(row) for row in cursor.fetchall()]

    connection.close()

    for visit in visits:
        visit["checklist_answers"] = json.loads(
            visit["checklist_answers"] or "{}"
        )

    return visits
