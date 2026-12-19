
import { useEffect, useMemo, useState } from "react";
import { getVisits } from "../services/api";
import {
  Search,
  MapPin,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ClipboardList
} from "lucide-react";

function VisitHistory({ selectedBdm, refreshTrigger }) {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedVisit, setExpandedVisit] = useState(null);

  const fetchVisits = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getVisits();
      setVisits(data);
    } catch (err) {
      console.error("Error fetching visits:", err);
      setError("Unable to load visit history. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisits();
  }, [refreshTrigger]);

  const filteredVisits = useMemo(() => {
    return visits
      .filter((visit) => visit.bdm_code === selectedBdm)
      .filter((visit) => {
        const search = searchTerm.toLowerCase();

        return (
          visit.outlet_name?.toLowerCase().includes(search) ||
          visit.outlet_code?.toLowerCase().includes(search) ||
          visit.visit_id?.toLowerCase().includes(search)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.visit_date) - new Date(a.visit_date)
      );
  }, [visits, selectedBdm, searchTerm]);

  // Get today's date in local YYYY-MM-DD format
  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  // Summary calculations
  const totalVisits = filteredVisits.length;

  const nearbyVisits = filteredVisits.filter(
    (visit) => visit.gps_status === "Near outlet"
  ).length;

  // Count only pending follow-ups scheduled for today or later
  const scheduledFollowUps = filteredVisits.filter(
    (visit) =>
      visit.follow_up_date &&
      String(visit.follow_up_date).slice(0, 10) >= today &&
      visit.follow_up_status !== "Completed"
  ).length;

  const getGpsClass = (status) => {
    if (status === "Near outlet") return "gps-near";
    if (status === "Outside range") return "gps-outside";
    if (status === "Inconclusive") return "gps-inconclusive";
    return "gps-neutral";
  };

  const getGpsExplanation = (status) => {
  if (status === "Near outlet") {
    return "The captured GPS location is within the configured proximity range. This indicates location proximity, not proof of a business conversation.";
  }

  if (status === "Outside range") {
    return "The captured GPS location is beyond the configured proximity range. The visit location could not be matched to the outlet.";
  }

  if (status === "Inconclusive") {
    return "The available GPS information is insufficient to establish whether the BDM was near the outlet.";
  }

  return "GPS location was not captured. Outlet proximity could not be assessed.";
};

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  if (!selectedBdm) {
    return (
      <div className="visit-history">
        <div className="history-heading">
          <div>
            <h2>Visit History</h2>
            <p>Select a BDM profile to view visit records.</p>
          </div>
          <ClipboardList size={28} />
        </div>
      </div>
    );
  }

  return (
    <div className="visit-history">

      {/* Heading */}
      <div className="history-heading">
        <div>
          <h2>Visit History</h2>
          <p>Review submitted visits and track outlet follow-ups.</p>
        </div>

        <button
          className="history-refresh"
          onClick={fetchVisits}
          disabled={loading}
          title="Refresh visit history"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="history-stats">

        <div className="history-stat-card">
          <span>Total Visits</span>
          <h3>{totalVisits}</h3>
        </div>

        <div className="history-stat-card">
          <span>Near Outlet</span>
          <h3>{nearbyVisits}</h3>
        </div>

        <div className="history-stat-card">
          <span>Scheduled Follow-ups</span>
          <h3>{scheduledFollowUps}</h3>
        </div>

      </div>

      {/* Search */}
      <div className="history-search">
        <Search size={18} />

        <input
          type="text"
          placeholder="Search outlet name, code or visit ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Loading and error */}
      {loading ? (
        <p className="history-message">Loading visit records...</p>
      ) : error ? (
        <div className="history-message">
          <p>{error}</p>
          <button onClick={fetchVisits}>Try Again</button>
        </div>
      ) : filteredVisits.length === 0 ? (
        <div className="history-empty">
          <ClipboardList size={36} />
          <h3>No visits found</h3>
          <p>
            {searchTerm
              ? "Try another search term."
              : "Your submitted visits will appear here."}
          </p>
        </div>
      ) : (

        /* Visit cards */
        <div className="history-list">

          {filteredVisits.map((visit) => (
            <div className="history-card" key={visit.visit_id}>

              <div className="history-card-main">

                <div className="history-card-title">
                  <div>
                    <h3>{visit.outlet_name}</h3>
                    <p>
                      {visit.outlet_code} · {visit.town || "Town unavailable"}
                    </p>
                  </div>

                  <span className={`gps-badge ${getGpsClass(visit.gps_status)}`}>
                    {visit.gps_status || "Not captured"}
                  </span>
                </div>

                <div className="history-meta">
                  <span>
                    <CalendarDays size={15} />
                    {formatDate(visit.visit_date)}
                  </span>

                  <span>
                    <MapPin size={15} />
                    {visit.distance_meters != null
                      ? `${Number(visit.distance_meters).toFixed(0)} m from outlet`
                      : "Distance unavailable"}
                  </span>
                </div>

                <div className="history-footer">
                  <span>
                    Visit ID: <strong>{visit.visit_id}</strong>
                  </span>

                  <button
                    className="history-details-button"
                    onClick={() =>
                      setExpandedVisit(
                        expandedVisit === visit.visit_id
                          ? null
                          : visit.visit_id
                      )
                    }
                  >
                    {expandedVisit === visit.visit_id
                      ? "Hide Details"
                      : "View Details"}

                    {expandedVisit === visit.visit_id
                      ? <ChevronUp size={16} />
                      : <ChevronDown size={16} />}
                  </button>
                </div>

              </div>

              {/* Expanded details */}
              {expandedVisit === visit.visit_id && (
                <div className="history-expanded">
                  
                  <h4>GPS Evidence</h4>

<div className="history-gps-explanation">
  <strong>{visit.gps_status || "Not Captured"}</strong>
  <p>{getGpsExplanation(visit.gps_status)}</p>
</div>

                  <h4>Visit Checklist</h4>

                  {Object.entries(visit.checklist_answers || {}).map(
                    ([question, answer]) => (
                      <div className="history-detail-row" key={question}>
                        <span>{question}</span>
                        <strong>{answer}</strong>
                      </div>
                    )
                  )}

                  <h4>Business Discussion</h4>

                  <div className="history-detail-row">
                    <span>Stock Availability</span>
                    <strong>{visit.stock_availability || "Not recorded"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>Customer Demand</span>
                    <strong>{visit.customer_demand || "Not recorded"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>Issue / Blocker</span>
                    <strong>{visit.issue || "None recorded"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>Collection Status</span>
                    <strong>{visit.collection_status || "Not recorded"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>Agreed Action</span>
                    <strong>{visit.agreed_action || "Not recorded"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>Follow-up Date</span>
                    <strong>{visit.follow_up_date || "Not scheduled"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>Follow-up Status</span>
                    <strong>{visit.follow_up_status || "Pending"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>Next Order Requirement</span>
                    <strong>{visit.next_order || "Not recorded"}</strong>
                  </div>

                  <div className="history-detail-row">
                    <span>GPS Accuracy</span>
                    <strong>
                      {visit.gps_accuracy != null
                        ? `${visit.gps_accuracy} metres`
                        : "Not captured"}
                    </strong>
                  </div>

                </div>
              )}

            </div>
          ))}

        </div>
      )}

    </div>
  );
}

export default VisitHistory;
