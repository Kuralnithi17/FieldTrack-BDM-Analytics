
import { useState } from "react";
import { saveVisit } from "../services/api";

function StartVisit({ outlet, bdm, onClose, onVisitSaved }) {
  // GPS states
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [gpsStatus, setGpsStatus] = useState("Not captured");
  const [distance, setDistance] = useState(null);

  // Checklist states
  const [checklistAnswers, setChecklistAnswers] = useState({});

  // Business discussion states
  const [stockAvailability, setStockAvailability] = useState("");
  const [customerDemand, setCustomerDemand] = useState("");
  const [issue, setIssue] = useState("");
  const [collectionStatus, setCollectionStatus] = useState("");
  const [agreedAction, setAgreedAction] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [nextOrder, setNextOrder] = useState("");

  // Submission states
  const [reviewMessage, setReviewMessage] = useState("");
  const [isReviewed, setIsReviewed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [savedVisitId, setSavedVisitId] = useState("");

  // Suggested agreed actions
  const suggestedActions = [
    "Follow up on pending payment from the outlet.",
    "Confirm iPhone stock requirement with the outlet.",
    "Check customer demand for new iPhone models.",
    "Contact outlet regarding the next stock order.",
    "Resolve the reported business or pricing issue.",
    "Follow up on competitor offers affecting sales."
  ];

  // Outlet-specific checklist
  const generalTradeQuestions = [
    "Is iPhone stock available at the outlet?",
    "Which iPhone models are customers currently demanding?",
    "Are there any competitor offers affecting sales?",
    "Are there any pending payments or collection issues?",
    "Does the outlet require a new stock order?"
  ];

  const otherOutletQuestions = [
    "Is the required product stock available?",
    "What are the current customer demands?",
    "Are there any competitor or pricing challenges?",
    "Are there any pending payment or collection issues?",
    "What is the next business or order requirement?"
  ];

  const questions =
    outlet.Type?.trim().toLowerCase() === "general trade"
      ? generalTradeQuestions
      : otherOutletQuestions;

  // Calculate distance between two GPS coordinates
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000;
    const toRadians = (degree) => degree * (Math.PI / 180);

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  // Capture GPS
  const captureGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation is not supported by this browser.");
      setLatitude(null);
      setLongitude(null);
      setGpsAccuracy(null);
      setDistance(null);
      setIsReviewed(false);
      return;
    }

    setGpsStatus("Capturing location...");
    setLatitude(null);
    setLongitude(null);
    setGpsAccuracy(null);
    setDistance(null);
    setIsReviewed(false);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const currentLat = position.coords.latitude;
        const currentLon = position.coords.longitude;
        const accuracy = position.coords.accuracy;

        setLatitude(currentLat);
        setLongitude(currentLon);
        setGpsAccuracy(accuracy);

        setGpsStatus("Location captured successfully");

        const outletLat = Number(outlet.Latitude);
        const outletLon = Number(outlet.Longitude);

        const hasOutletCoordinates =
          outlet.Latitude !== null &&
          outlet.Latitude !== undefined &&
          String(outlet.Latitude).trim() !== "" &&
          outlet.Longitude !== null &&
          outlet.Longitude !== undefined &&
          String(outlet.Longitude).trim() !== "" &&
          Number.isFinite(outletLat) &&
          Number.isFinite(outletLon) &&
          Math.abs(outletLat) <= 90 &&
          Math.abs(outletLon) <= 180;

        if (hasOutletCoordinates) {
          const calculatedDistance = calculateDistance(
            currentLat,
            currentLon,
            outletLat,
            outletLon
          );

          setDistance(calculatedDistance);
        }
      },
      (error) => {
        setLatitude(null);
        setLongitude(null);
        setGpsAccuracy(null);
        setDistance(null);
        setGpsStatus(`GPS Error: ${error.message}`);
        setIsReviewed(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  // Update checklist
  const handleChecklistChange = (question, answer) => {
    setChecklistAnswers((previousAnswers) => ({
      ...previousAnswers,
      [question]: answer
    }));

    setIsReviewed(false);
  };

  // Update agreed action
  const handleAgreedActionChange = (value) => {
    setAgreedAction(value);
    setIsReviewed(false);
    setReviewMessage("");
  };

  // Determine GPS verification status
  const getGpsVerificationStatus = () => {
    if (latitude === null || longitude === null) {
      return "Not captured";
    }

    if (distance === null) {
      return "Inconclusive";
    }

    // Check distance before GPS accuracy.
    // A distance beyond 100 metres is outside the configured range.
    if (distance > 100) {
      return "Outside Range";
    }

    // A near-outlet result requires sufficient GPS accuracy.
    if (gpsAccuracy === null || gpsAccuracy > 100) {
      return "Inconclusive";
    }

    return "Near Outlet";
  };

  // Generate explanation using the same GPS status
  const getGpsExplanation = () => {
    const status = getGpsVerificationStatus();

    if (status === "Not captured") {
      return "GPS location was not captured. Proximity to the outlet cannot be evaluated.";
    }

    if (status === "Inconclusive") {
      return "Outlet coordinates are unavailable or insufficient to calculate the distance. Proximity cannot be established.";
    }

    if (status === "Outside Range") {
      return "The captured location is outside the configured 100-metre proximity range of the registered outlet.";
    }

    if (status === "Near Outlet") {
      return "The captured location is within the configured 100-metre proximity range, with GPS accuracy sufficient for this proximity check.";
    }

    return "GPS evidence could not be evaluated.";
  };

  // Review visit information
  const handleReview = () => {
    setReviewMessage("");
    setSaveMessage("");

    if (!bdm || !bdm["BDM Code"]) {
      setReviewMessage("Please select a valid BDM profile.");
      return;
    }

    const allQuestionsAnswered = questions.every(
      (question) => checklistAnswers[question]
    );

    if (!allQuestionsAnswered) {
      setReviewMessage("Please answer all five checklist questions.");
      return;
    }

    if (
      !stockAvailability ||
      !customerDemand ||
      !collectionStatus ||
      !nextOrder
    ) {
      setReviewMessage(
        "Please complete all required business discussion fields."
      );
      return;
    }

    // Validate meaningful agreed action
    const cleanedAction = agreedAction.trim();

    if (cleanedAction.length < 10) {
      setReviewMessage(
        "Please describe the agreed action in at least 10 characters."
      );
      return;
    }

    const genericActions = [
      "yes",
      "no",
      "ok",
      "okay",
      "done",
      "follow up",
      "followup",
      "nil",
      "na",
      "n/a"
    ];

    if (genericActions.includes(cleanedAction.toLowerCase())) {
      setReviewMessage(
        "Please enter a specific action instead of a generic response."
      );
      return;
    }

    if (!followUpDate) {
      setReviewMessage("Please select a next follow-up date.");
      return;
    }

    // Prevent scheduling a new follow-up in the past
    const today = new Date();
    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("-");

    if (followUpDate < todayString) {
      setReviewMessage("Follow-up date cannot be in the past.");
      return;
    }

    setIsReviewed(true);

    setReviewMessage(
      `Visit details completed for ${bdm["Name"]} at ${outlet["Outlet Name"]}. You can now submit the visit.`
    );
  };

  // Submit visit to SQLite through FastAPI
  const handleSubmitVisit = async () => {
    if (!isReviewed || saving || savedVisitId) {
      return;
    }

    setSaving(true);
    setSaveMessage("");

    const visitData = {
      bdm_code: bdm["BDM Code"],
      bdm_name: bdm["Name"],

      outlet_code: outlet["Outlet Code"],
      outlet_name: outlet["Outlet Name"],
      town: outlet.Town || "",
      outlet_type: outlet.Type || "",

      gps_latitude: latitude,
      gps_longitude: longitude,
      gps_accuracy: gpsAccuracy,
      distance_meters: distance,
      gps_status: getGpsVerificationStatus(),
      gps_explanation: getGpsExplanation(),

      checklist_answers: checklistAnswers,

      stock_availability: stockAvailability,
      customer_demand: customerDemand,
      issue: issue,
      collection_status: collectionStatus,
      agreed_action: agreedAction.trim(),
      follow_up_date: followUpDate,
      next_order: nextOrder
    };

    try {
      const response = await saveVisit(visitData);

      setSavedVisitId(response.visit_id);
      setSaveMessage("Visit saved successfully!");

      // Refresh Visit History and Follow-up Tracker
      onVisitSaved?.();

    } catch (error) {
      console.error("Error saving visit:", error);

      setSaveMessage(
        error.response?.data?.detail ||
        "Unable to save visit. Please check whether the backend is running and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-section">
      <h2>Start Outlet Visit</h2>

      {/* BDM INFORMATION */}
      <h3>BDM Information</h3>

      <p>BDM Name: {bdm?.Name || "Not selected"}</p>
      <p>BDM Code: {bdm?.["BDM Code"] || "Not selected"}</p>
      <p>Territory: {bdm?.Territory || "Not available"}</p>

      <hr />

      {/* OUTLET INFORMATION */}
      <h3>Outlet Information</h3>

      <h3>{outlet["Outlet Name"]}</h3>

      <p>Outlet Code: {outlet["Outlet Code"]}</p>
      <p>Town: {outlet.Town}</p>
      <p>Outlet Type: {outlet.Type}</p>

      <hr />

      {/* GPS SECTION */}
      <h3>1. GPS Location Capture</h3>

      <button onClick={captureGPS} disabled={saving || !!savedVisitId}>
        Capture GPS Location
      </button>

      <p>{gpsStatus}</p>

      {latitude !== null && (
        <div>
          <p>Captured Latitude: {latitude}</p>
          <p>Captured Longitude: {longitude}</p>
          <p>GPS Accuracy: {gpsAccuracy?.toFixed(2)} metres</p>
        </div>
      )}

      <h4>Registered Outlet Coordinates</h4>

      <p>Outlet Latitude: {outlet.Latitude || "Unavailable"}</p>
      <p>Outlet Longitude: {outlet.Longitude || "Unavailable"}</p>

      {latitude !== null && (
        <div>
          <h4>Outlet Location Verification</h4>

          {distance !== null && (
            <p>Distance from outlet: {distance.toFixed(2)} metres</p>
          )}

          <p>
            <strong>GPS Verification Status:</strong>{" "}
            {getGpsVerificationStatus()}
          </p>

          <p>
            <strong>GPS Evidence Explanation:</strong>{" "}
            {getGpsExplanation()}
          </p>
        </div>
      )}

      <hr />

      {/* CHECKLIST SECTION */}
      <h3>2. Outlet Visit Checklist</h3>

      <p>
        Complete the following five questions for this {outlet.Type} outlet.
      </p>

      {questions.map((question, index) => (
        <div key={index} style={{ marginBottom: "18px" }}>
          <p>
            <strong>
              {index + 1}. {question}
            </strong>
          </p>

          <select
            value={checklistAnswers[question] || ""}
            disabled={saving || !!savedVisitId}
            onChange={(e) =>
              handleChecklistChange(question, e.target.value)
            }
          >
            <option value="">Select an answer</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
            <option value="Needs Attention">Needs Attention</option>
            <option value="Not Applicable">Not Applicable</option>
          </select>
        </div>
      ))}

      <hr />

      {/* BUSINESS DISCUSSION */}
      <h3>3. Business Discussion</h3>

      <label>Stock Availability</label>
      <select
        value={stockAvailability}
        disabled={saving || !!savedVisitId}
        onChange={(e) => {
          setStockAvailability(e.target.value);
          setIsReviewed(false);
        }}
      >
        <option value="">Select stock status</option>
        <option value="Available">Available</option>
        <option value="Low Stock">Low Stock</option>
        <option value="Out of Stock">Out of Stock</option>
      </select>

      <br /><br />

      <label>Customer Demand</label>
      <select
        value={customerDemand}
        disabled={saving || !!savedVisitId}
        onChange={(e) => {
          setCustomerDemand(e.target.value);
          setIsReviewed(false);
        }}
      >
        <option value="">Select customer demand</option>
        <option value="High">High</option>
        <option value="Medium">Medium</option>
        <option value="Low">Low</option>
      </select>

      <br /><br />

      <label>Issues or Business Blockers</label>
      <textarea
        rows="3"
        placeholder="Describe any issues, challenges or blockers..."
        value={issue}
        maxLength={500}
        disabled={saving || !!savedVisitId}
        onChange={(e) => {
          setIssue(e.target.value);
          setIsReviewed(false);
        }}
      />

      <br /><br />

      <label>Collection Status</label>
      <select
        value={collectionStatus}
        disabled={saving || !!savedVisitId}
        onChange={(e) => {
          setCollectionStatus(e.target.value);
          setIsReviewed(false);
        }}
      >
        <option value="">Select collection status</option>
        <option value="No Pending Payment">No Pending Payment</option>
        <option value="Payment Collected">Payment Collected</option>
        <option value="Payment Pending">Payment Pending</option>
        <option value="Payment Dispute">Payment Dispute</option>
      </select>

      <br /><br />

      {/* AGREED ACTION */}
      <label>
        <strong>Agreed Action</strong>
      </label>

      <p>
        Record the specific action agreed upon by the BDM and outlet owner.
      </p>

      <div style={{ marginBottom: "12px" }}>
        <strong>Suggested Actions:</strong>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            marginTop: "10px"
          }}
        >
          {suggestedActions.map((action, index) => (
            <button
              key={index}
              type="button"
              disabled={saving || !!savedVisitId}
              onClick={() => handleAgreedActionChange(action)}
            >
              {action}
            </button>
          ))}
        </div>
      </div>

      <textarea
        rows="4"
        maxLength={500}
        placeholder="Example: Follow up with the outlet owner regarding pending payment of the previous order."
        value={agreedAction}
        disabled={saving || !!savedVisitId}
        onChange={(e) => handleAgreedActionChange(e.target.value)}
      />

      <p style={{ fontSize: "12px", color: "#758198" }}>
        {agreedAction.length}/500 characters. Enter a specific action rather
        than Yes or No.
      </p>

      <br />

      <label>Next Follow-up Date</label>
      <input
        type="date"
        value={followUpDate}
        min={
          new Date().getFullYear() +
          "-" +
          String(new Date().getMonth() + 1).padStart(2, "0") +
          "-" +
          String(new Date().getDate()).padStart(2, "0")
        }
        disabled={saving || !!savedVisitId}
        onChange={(e) => {
          setFollowUpDate(e.target.value);
          setIsReviewed(false);
        }}
      />

      <br /><br />

      <label>Next Order Requirement</label>
      <select
        value={nextOrder}
        disabled={saving || !!savedVisitId}
        onChange={(e) => {
          setNextOrder(e.target.value);
          setIsReviewed(false);
        }}
      >
        <option value="">Select order requirement</option>
        <option value="Order Required">Order Required</option>
        <option value="Order Expected">Order Expected</option>
        <option value="No Order Required">No Order Required</option>
        <option value="Follow Up Required">Follow Up Required</option>
      </select>

      <br /><br />

      {/* REVIEW AND SUBMIT */}
      <h3>4. Review and Submit</h3>

      <button
        onClick={handleReview}
        disabled={saving || !!savedVisitId}
      >
        Review Visit Details
      </button>

      {reviewMessage && <p>{reviewMessage}</p>}

      {isReviewed && !savedVisitId && (
        <button
          onClick={handleSubmitVisit}
          disabled={saving}
        >
          {saving ? "Submitting Visit..." : "Submit Visit"}
        </button>
      )}

      {saveMessage && <p>{saveMessage}</p>}

      {savedVisitId && (
        <div>
          <h3>Visit Saved Successfully!</h3>
          <p>
            Visit ID: <strong>{savedVisitId}</strong>
          </p>
          <p>Your visit information has been stored in the database.</p>

          <button onClick={onClose}>
            Close Visit
          </button>
        </div>
      )}

      {!savedVisitId && (
        <button onClick={onClose} disabled={saving}>
          Cancel Visit
        </button>
      )}
    </div>
  );
}

export default StartVisit;
