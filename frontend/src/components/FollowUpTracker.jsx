
import { useMemo, useState } from "react";
import { completeFollowUp } from "../services/api";

function FollowUpTracker({
  visits = [],
  selectedBdmCode,
  onFollowUpUpdated,
}) {
  const [savingVisitId, setSavingVisitId] = useState(null);
  const [error, setError] = useState("");

  // Get today's date in YYYY-MM-DD format
  const today = new Date();
  const todayDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  // Get follow-up records for the selected BDM
  const followUps = useMemo(() => {
    return visits
      .filter((visit) => {
        return (
          visit.follow_up_date &&
          (!selectedBdmCode || visit.bdm_code === selectedBdmCode)
        );
      })
      .map((visit) => ({
        ...visit,
        followUpDate: String(visit.follow_up_date).slice(0, 10),
        status: visit.follow_up_status || "Pending",
      }))
      .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  }, [visits, selectedBdmCode]);

  // Separate pending and completed follow-ups
  const pendingFollowUps = followUps.filter(
    (visit) => visit.status !== "Completed"
  );

  const completed = followUps.filter(
    (visit) => visit.status === "Completed"
  );

  // Categorize pending follow-ups by date
  const overdue = pendingFollowUps.filter(
    (visit) => visit.followUpDate < todayDate
  );

  const dueToday = pendingFollowUps.filter(
    (visit) => visit.followUpDate === todayDate
  );

  const upcoming = pendingFollowUps.filter(
    (visit) => visit.followUpDate > todayDate
  );

  // Format date
  const formatDate = (date) => {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Mark follow-up as completed
  const handleComplete = async (visitId) => {
    try {
      setError("");
      setSavingVisitId(visitId);

      await completeFollowUp(visitId);

      // Refresh visits from the database
      if (onFollowUpUpdated) {
        await onFollowUpUpdated();
      }
    } catch (err) {
      console.error("Error completing follow-up:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to complete follow-up. Please try again."
      );
    } finally {
      setSavingVisitId(null);
    }
  };

  // Display follow-up cards
  const renderFollowUps = (items, isCompleted = false) => {
    if (items.length === 0) {
      return (
        <p className="follow-up-empty">
          No follow-ups in this category.
        </p>
      );
    }

    return (
      <div className="follow-up-list">
        {items.map((visit) => (
          <div className="follow-up-card" key={visit.visit_id}>
            <div className="follow-up-card-heading">
              <div>
                <h4>{visit.outlet_name || "Unknown Outlet"}</h4>
                <p>{visit.outlet_code || "No outlet code"}</p>
              </div>

              <span className="follow-up-date">
                {formatDate(visit.followUpDate)}
              </span>
            </div>

            <p>
              <strong>Agreed Action:</strong>{" "}
              {visit.agreed_action || "Not recorded"}
            </p>

            <p>
              <strong>BDM:</strong>{" "}
              {visit.bdm_name || "Not available"}
            </p>

            <p className="follow-up-visit-id">
              Visit ID: {visit.visit_id}
            </p>

            {isCompleted ? (
              <span className="follow-up-completed">
                Completed
              </span>
            ) : (
              <button
                className="complete-follow-up-btn"
                onClick={() => handleComplete(visit.visit_id)}
                disabled={savingVisitId === visit.visit_id}
              >
                {savingVisitId === visit.visit_id
                  ? "Updating..."
                  : "Mark as Completed"}
              </button>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <section className="follow-up-tracker">
      <div className="follow-up-heading">
        <div>
          <h2>Follow-up Tracker</h2>
          <p>Track agreed actions and scheduled outlet follow-ups.</p>
        </div>
      </div>

      {error && (
        <p className="follow-up-error">{error}</p>
      )}

      {/* Summary */}
      <div className="follow-up-summary">
        <div className="follow-up-summary-card overdue-card">
          <p>Overdue</p>
          <h3>{overdue.length}</h3>
        </div>

        <div className="follow-up-summary-card today-card">
          <p>Due Today</p>
          <h3>{dueToday.length}</h3>
        </div>

        <div className="follow-up-summary-card upcoming-card">
          <p>Upcoming</p>
          <h3>{upcoming.length}</h3>
        </div>
      </div>

      {/* Pending Follow-ups */}
      <div className="follow-up-section">
        <h3>Overdue Follow-ups</h3>
        {renderFollowUps(overdue)}
      </div>

      <div className="follow-up-section">
        <h3>Due Today</h3>
        {renderFollowUps(dueToday)}
      </div>

      <div className="follow-up-section">
        <h3>Upcoming Follow-ups</h3>
        {renderFollowUps(upcoming)}
      </div>

      {/* Completed Follow-ups */}
      <div className="follow-up-section">
        <h3>Completed Follow-ups ({completed.length})</h3>
        {renderFollowUps(completed, true)}
      </div>
    </section>
  );
}

export default FollowUpTracker;
