
import { useEffect, useState } from "react";
import "./App.css";
import StartVisit from "./pages/StartVisit";
import VisitHistory from "./pages/VisitHistory";
import FollowUpTracker from "./components/FollowUpTracker";

import {
  getBdms,
  getOutlets,
  getOutletBilling,
  getVisits,
  getBillingSummary
} from "./services/api";

function App() {
  // Store API data
  const [bdms, setBdms] = useState([]);
  const [outlets, setOutlets] = useState([]);
  const [loading, setLoading] = useState(true);

  // BDM selection
  const [selectedBdm, setSelectedBdm] = useState("");

  // Outlet search and filter
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTown, setSelectedTown] = useState("");

  // Outlet pagination
  const [outletPage, setOutletPage] = useState(1);
  const outletsPerPage = 20;

  // Outlet details and billing
  const [selectedOutlet, setSelectedOutlet] = useState(null);
  const [billingHistory, setBillingHistory] = useState([]);
  const [billingLoading, setBillingLoading] = useState(false);

  // Billing summary
  const [billingSummaries, setBillingSummaries] = useState([]);
  const [billingSummaryLoading, setBillingSummaryLoading] = useState(true);

  // Store all saved visits
  const [allVisits, setAllVisits] = useState([]);
  const [visitsLoading, setVisitsLoading] = useState(false);

  // Visit selection
  const [visitOutlet, setVisitOutlet] = useState(null);

  // Refresh visits after saving or updating
  const [visitRefreshTrigger, setVisitRefreshTrigger] = useState(0);

  // Beat priority filter
  const [beatPriorityFilter, setBeatPriorityFilter] = useState("All");

  // Automatically scroll to dynamically opened sections
  const [pendingScrollTarget, setPendingScrollTarget] = useState(null);

  // Fetch BDM and outlet data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const bdmData = await getBdms();
        const outletData = await getOutlets();

        setBdms(bdmData);
        setOutlets(outletData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch billing whenever an outlet is selected
  useEffect(() => {
    if (!selectedOutlet) return;

    const fetchBilling = async () => {
      setBillingLoading(true);
      setBillingHistory([]);

      try {
        const data = await getOutletBilling(
          selectedOutlet["Outlet Code"]
        );

        setBillingHistory(data);
      } catch (error) {
        console.error("Error fetching billing:", error);
        setBillingHistory([]);
      } finally {
        setBillingLoading(false);
      }
    };

    fetchBilling();
  }, [selectedOutlet]);

  // Fetch all saved visit records
  useEffect(() => {
    const fetchVisits = async () => {
      setVisitsLoading(true);

      try {
        const data = await getVisits();
        setAllVisits(data);
      } catch (error) {
        console.error("Error fetching visits:", error);
        setAllVisits([]);
      } finally {
        setVisitsLoading(false);
      }
    };

    fetchVisits();
  }, [visitRefreshTrigger]);

  // Fetch billing summary
  useEffect(() => {
    const fetchBillingSummary = async () => {
      try {
        const data = await getBillingSummary();
        setBillingSummaries(data);
      } catch (error) {
        console.error("Error fetching billing summary:", error);
      } finally {
        setBillingSummaryLoading(false);
      }
    };

    fetchBillingSummary();
  }, []);

  // Find selected BDM
  const currentBdm = bdms.find(
    (bdm) => bdm["BDM Code"] === selectedBdm
  );

  // Normalize town names
  const normalizeTown = (town) => {
    const value = String(town || "").trim().toLowerCase();

    const aliases = {
      cbe: "coimbatore",
      coimbatore: "coimbatore",
      tirupur: "tiruppur",
      tiruppur: "tiruppur",
      nellai: "tirunelveli",
      tirunelveli: "tirunelveli",
      mdu: "madurai",
      madurai: "madurai",
      trichy: "tiruchirappalli",
      tiruchirappalli: "tiruchirappalli",
      tanjore: "thanjavur",
      thanjavur: "thanjavur",
      madras: "chennai",
      chennai: "chennai"
    };

    return aliases[value] || value;
  };

  // Format town names for display
  const formatTown = (town) => {
    const normalized = normalizeTown(town);

    return normalized
      .split(" ")
      .map(
        (word) => word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(" ");
  };

  // Standardize outlet status for display
  const formatStatus = (status) => {
    const value = String(status || "").trim().toLowerCase();

    if (!value) return "Not Available";

    if (value === "active") return "Active";
    if (value === "dormant") return "Dormant";
    if (value === "hold") return "Hold";
    if (value === "inactive") return "Inactive";

    return value.charAt(0).toUpperCase() + value.slice(1);
  };

 
const getGpsExplanation = (status) => {
  const normalizedStatus = String(status || "")
    .trim()
    .toLowerCase();

  if (normalizedStatus === "near outlet") {
    return "The captured GPS location is within the configured 100-metre proximity range. This indicates location proximity, not proof of a business conversation.";
  }

  if (normalizedStatus === "outside range") {
    return "GPS coordinates were successfully captured, but the recorded location is beyond the configured 100-metre proximity range. The visit location could not be matched to the outlet.";
  }

  if (normalizedStatus === "inconclusive") {
    return "GPS information is insufficient to establish whether the BDM was near the outlet. Check GPS accuracy and outlet coordinates.";
  }

  return "GPS location was not captured. Outlet proximity could not be assessed.";
};


  // Get outlets matching the selected BDM territory
  // These are territory-based suggestions, not confirmed assignments.
  const territoryOutlets = currentBdm
    ? outlets.filter(
        (outlet) =>
          normalizeTown(outlet.Town) ===
          normalizeTown(currentBdm.Territory)
      )
    : [];

  // Get unique normalized towns
  const towns = [
    ...new Set(
      territoryOutlets
        .map((outlet) => normalizeTown(outlet.Town))
        .filter(Boolean)
    )
  ].sort();

  // Filter territory outlets by search and town
  const filteredOutlets = territoryOutlets.filter((outlet) => {
    const matchesSearch =
      outlet["Outlet Name"]?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      outlet["Outlet Code"]?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesTown =
      selectedTown === "" ||
      normalizeTown(outlet.Town) === selectedTown;

    return matchesSearch && matchesTown;
  });

  // Pagination calculations
  const totalOutletPages = Math.ceil(
    filteredOutlets.length / outletsPerPage
  );

  const startOutletIndex = (outletPage - 1) * outletsPerPage;

  const currentPageOutlets = filteredOutlets.slice(
    startOutletIndex,
    startOutletIndex + outletsPerPage
  );

  // Get previous visits for selected outlet
  const outletVisits = selectedOutlet
    ? allVisits
        .filter(
          (visit) =>
            visit.outlet_code === selectedOutlet["Outlet Code"]
        )
        .sort(
          (a, b) =>
            new Date(b.visit_date) - new Date(a.visit_date)
        )
    : [];

  // -----------------------------------------
  // PLAN MY BEAT
  // -----------------------------------------

  const beatPlan = territoryOutlets
    .map((outlet) => {
      const outletCode = outlet["Outlet Code"];

      // Get visit history for this outlet
      const visits = allVisits
        .filter((visit) => visit.outlet_code === outletCode)
        .sort(
          (a, b) =>
            new Date(b.visit_date) - new Date(a.visit_date)
        );

      // Get billing summary for this outlet
      const billingInfo = billingSummaries.find(
        (item) => item.outlet_code === outletCode
      );

      const hasBilling = billingInfo?.has_billing ?? false;

      const status = String(outlet.Status || "")
        .trim()
        .toLowerCase();

      let priority = 6;
      let priorityLabel = "Routine Visit";
      let priorityReason = "Outlet is ready for regular engagement.";

      // Priority 1: Dormant or inactive outlets
      if (status === "dormant" || status === "inactive") {
        priority = 1;
        priorityLabel = "High Priority";
        priorityReason =
          `${formatStatus(outlet.Status)} outlet needs attention.`;
      }

      // Priority 2: Hold outlets
      else if (status === "hold") {
        priority = 2;
        priorityLabel = "Attention Required";
        priorityReason = "Outlet currently has Hold status.";
      }

      // Priority 3: Unknown or unavailable status
      else if (status !== "active") {
        priority = 3;
        priorityLabel = "Status Review";
        priorityReason =
          "Outlet status is missing or unavailable. Verify its current status before planning a visit.";
      }

      // Priority 4: Active outlets without billing records
      else if (!billingSummaryLoading && !hasBilling) {
        priority = 4;
        priorityLabel = "Billing Attention";
        priorityReason =
          "No billing record found in the supplied billing dataset.";
      }

      // Priority 5: Active outlets without a FieldTrack visit
      else if (visits.length === 0) {
        priority = 5;
        priorityLabel = "Visit Suggested";
        priorityReason =
          "No visit has been recorded in FieldTrack yet.";
      }

      // Priority 6: Active outlets with billing and visits
      else {
        priority = 6;
        priorityLabel = "Routine Visit";
        priorityReason =
          "Active outlet has billing records and a FieldTrack visit. Continue regular engagement.";
      }

      return {
        ...outlet,

        visitCount: visits.length,

        lastVisit:
          visits.length > 0 ? visits[0].visit_date : null,

        lastVisitRemarks:
          visits.length > 0 ? visits[0].issue : null,

        lastVisitAction:
          visits.length > 0 ? visits[0].agreed_action : null,

        lastFollowUpDate:
          visits.length > 0 ? visits[0].follow_up_date : null,

        lastFollowUpStatus:
          visits.length > 0 ? visits[0].follow_up_status : null,

        hasBilling,
        billingRecords: billingInfo?.billing_records ?? 0,
        totalBillingValue: billingInfo?.total_value ?? 0,
        totalBillingUnits: billingInfo?.total_units ?? 0,
        latestBillingMonth: billingInfo?.latest_month ?? null,
        latestBillingValue: billingInfo?.latest_value ?? 0,
        latestBillingUnits: billingInfo?.latest_units ?? 0,

        priority,
        priorityLabel,
        priorityReason
      };
    })
    .sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }

      return a.visitCount - b.visitCount;
    });

  // Filter beat plan by selected priority
  const filteredBeatPlan =
    beatPriorityFilter === "All"
      ? beatPlan
      : beatPlan.filter(
          (outlet) =>
            outlet.priorityLabel === beatPriorityFilter
        );

  // Beat plan summary counts
  const highPriorityCount = beatPlan.filter(
    (outlet) => outlet.priority === 1
  ).length;

  const attentionCount = beatPlan.filter(
    (outlet) => outlet.priority === 2
  ).length;

  const statusReviewCount = beatPlan.filter(
    (outlet) => outlet.priority === 3
  ).length;

  const billingAttentionCount = beatPlan.filter(
    (outlet) => outlet.priority === 4
  ).length;

  const suggestedCount = beatPlan.filter(
    (outlet) => outlet.priority === 5
  ).length;

  const routineCount = beatPlan.filter(
    (outlet) => outlet.priority === 6
  ).length;

  // Reset filters when BDM changes
  useEffect(() => {
    setSelectedTown("");
    setSearchTerm("");
    setOutletPage(1);
    setSelectedOutlet(null);
    setVisitOutlet(null);
    setBeatPriorityFilter("All");
  }, [selectedBdm]);

  // Reset pagination when search or town changes
  useEffect(() => {
    setOutletPage(1);
  }, [searchTerm, selectedTown]);

  // Start visit function
  const startVisit = (outlet) => {
    if (!currentBdm) {
      alert("Please select your BDM profile before starting a visit.");
      return;
    }

    setSelectedOutlet(null);
    setVisitOutlet(outlet);
    setPendingScrollTarget("start-visit-section");
  };

  // Scroll to a dashboard section
  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  // Wait for dynamically opened content to render before scrolling
  useEffect(() => {
    if (!pendingScrollTarget) return;

    const timer = setTimeout(() => {
      scrollToSection(pendingScrollTarget);
      setPendingScrollTarget(null);
    }, 150);

    return () => clearTimeout(timer);
  }, [pendingScrollTarget, visitOutlet, selectedOutlet]);

  const scrollToVisitHistory = () => {
    scrollToSection("visit-history-section");
  };

  const scrollToFollowUps = () => {
    scrollToSection("follow-up-section");
  };

  const scrollToOutlets = () => {
    scrollToSection("outlets-section");
  };

  const scrollToBeatPlanning = () => {
    scrollToSection("beat-planning-section");
  };

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>FieldTrack</h2>

        <nav>
          <p
            onClick={() =>
              window.scrollTo({ top: 0, behavior: "smooth" })
            }
          >
            Dashboard
          </p>

          <p onClick={scrollToOutlets}>My Outlets</p>
          <p onClick={scrollToBeatPlanning}>Beat Planning</p>
          <p onClick={scrollToFollowUps}>Follow-up Tracker</p>
          <p onClick={scrollToVisitHistory}>Visit History</p>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Header */}
        <header className="topbar">
          <h3>BDM Portal</h3>
          <span>Field Sales Management</span>
        </header>

        {/* Welcome */}
        <section className="welcome">
          <h1>Good morning!</h1>
          <p>Here's your field activity overview.</p>
        </section>

        {/* Dashboard Statistics */}
        <section className="stats">

          <div className="stat-card">
            <h4>Total BDMs</h4>
            <h2>{loading ? "..." : bdms.length}</h2>
          </div>

          <div className="stat-card">
            <h4>Total Outlets</h4>
            <h2>{loading ? "..." : outlets.length}</h2>
          </div>

          <div className="stat-card">
            <h4>Territory Outlets</h4>
            <h2>
              {loading ? "..." : currentBdm ? territoryOutlets.length : "--"}
            </h2>
          </div>

          <div className="stat-card">
            <h4>Selected BDM</h4>
            <h2 style={{ fontSize: "18px" }}>
              {currentBdm ? currentBdm["Name"] : "--"}
            </h2>
          </div>

        </section>

        {/* BDM Selection */}
        <section className="dashboard-section">
          <h2>Select Your BDM Profile</h2>

          <select
            value={selectedBdm}
            onChange={(e) => setSelectedBdm(e.target.value)}
          >
            <option value="">Select BDM</option>

            {bdms.map((bdm) => (
              <option
                key={bdm["BDM Code"]}
                value={bdm["BDM Code"]}
              >
                {bdm["Name"]} - {bdm["Territory"]}
              </option>
            ))}
          </select>

          {currentBdm && (
            <div>
              <p>Selected BDM: {currentBdm["Name"]}</p>
              <p>BDM Code: {currentBdm["BDM Code"]}</p>
              <p>Territory: {currentBdm["Territory"]}</p>
            </div>
          )}

          {!currentBdm && (
            <p>Select your profile to view territory-based outlets.</p>
          )}
        </section>

        {/* My Outlets */}
        <section
          id="outlets-section"
          className="dashboard-section"
        >
          <h2>Outlets in My Territory</h2>

          {currentBdm ? (
            <>
              <div className="outlet-filters">

                <input
                  type="text"
                  placeholder="Search outlet name or code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />

                <select
                  value={selectedTown}
                  onChange={(e) => setSelectedTown(e.target.value)}
                >
                  <option value="">All Towns</option>

                  {towns.map((town) => (
                    <option key={town} value={town}>
                      {formatTown(town)}
                    </option>
                  ))}
                </select>

              </div>

              <p>
                Showing {filteredOutlets.length} outlets in{" "}
                {formatTown(currentBdm.Territory)}
              </p>

              <p style={{ fontSize: "12px", color: "#758198" }}>
                Territory-based suggestions. Individual BDM outlet
                assignments are not available in the source data.
              </p>

              {loading ? (
                <p>Loading outlets...</p>
              ) : filteredOutlets.length === 0 ? (
                <p>No outlets found in this territory.</p>
              ) : (
                <div className="outlet-list">

                  {currentPageOutlets.map((outlet) => (

                    <div
                      className="stat-card"
                      key={outlet["Outlet Code"]}
                    >
                      <h3>{outlet["Outlet Name"] || "Unnamed Outlet"}</h3>

                      <p>Code: {outlet["Outlet Code"]}</p>
                      <p>Town: {formatTown(outlet.Town)}</p>
                      <p>Type: {outlet.Type || "Not Available"}</p>
                      <p>Status: {formatStatus(outlet.Status)}</p>

                      <button
                        onClick={() => {
                          setVisitOutlet(null);
                          setSelectedOutlet(outlet);
                          setPendingScrollTarget("outlet-details-section");
                        }}
                      >
                        View Details
                      </button>

                      <button onClick={() => startVisit(outlet)}>
                        Start Visit
                      </button>

                    </div>

                  ))}

                </div>
              )}

              {filteredOutlets.length > 0 && (
                <div className="pagination-controls">

                  <p>
                    Showing {startOutletIndex + 1}–
                    {Math.min(
                      startOutletIndex + outletsPerPage,
                      filteredOutlets.length
                    )} of {filteredOutlets.length} outlets
                  </p>

                  <div className="pagination-buttons">

                    <button
                      onClick={() =>
                        setOutletPage((previous) => previous - 1)
                      }
                      disabled={outletPage === 1}
                    >
                      Previous
                    </button>

                    <span>
                      Page {outletPage} of {totalOutletPages}
                    </span>

                    <button
                      onClick={() =>
                        setOutletPage((previous) => previous + 1)
                      }
                      disabled={outletPage === totalOutletPages}
                    >
                      Next
                    </button>

                  </div>
                </div>
              )}
            </>
          ) : (
            <p>Please select a BDM profile to view outlets.</p>
          )}
        </section>

        {/* Plan My Beat */}
        <section
          id="beat-planning-section"
          className="dashboard-section"
        >
          <h2>Plan My Beat</h2>

          <p>
            Prioritize outlets that may need attention and organize
            your field visits.
          </p>

          {currentBdm ? (
            <>
              {/* Beat Summary */}
              <div className="stats">

                <div className="stat-card">
                  <h4>High Priority</h4>
                  <h2>{highPriorityCount}</h2>
                  <p>Dormant / Inactive</p>
                </div>

                <div className="stat-card">
                  <h4>Attention Required</h4>
                  <h2>{attentionCount}</h2>
                  <p>Hold outlets</p>
                </div>

                <div className="stat-card">
                  <h4>Status Review</h4>
                  <h2>{statusReviewCount}</h2>
                  <p>Missing / Unknown status</p>
                </div>

                <div className="stat-card">
                  <h4>Billing Attention</h4>
                  <h2>
                    {billingSummaryLoading ? "..." : billingAttentionCount}
                  </h2>
                  <p>No billing record found</p>
                </div>

                <div className="stat-card">
                  <h4>Visit Suggested</h4>
                  <h2>{suggestedCount}</h2>
                  <p>No FieldTrack visit recorded</p>
                </div>

                <div className="stat-card">
                  <h4>Routine Visit</h4>
                  <h2>{routineCount}</h2>
                  <p>Active, billed and visited</p>
                </div>

                <div className="stat-card">
                  <h4>Total Beat Outlets</h4>
                  <h2>{beatPlan.length}</h2>
                  <p>{formatTown(currentBdm.Territory)}</p>
                </div>

              </div>

              <p style={{ fontSize: "12px", color: "#758198" }}>
                Priority suggestions use outlet status, available billing
                records and visits submitted through FieldTrack. Historical
                visit CSV records are not imported into FieldTrack. No
                billing record means no record in the supplied dataset,
                not confirmed zero sales. Outlets with missing status are
                marked for review. These are suggested priorities, not
                confirmed visit assignments.
              </p>

              {billingSummaryLoading || visitsLoading ? (
                <p>Loading billing and visit information...</p>
              ) : beatPlan.length === 0 ? (
                <p>No outlets available for beat planning.</p>
              ) : (
                <>
                  {/* Priority Filter */}
                  <div className="outlet-filters">
                    <select
                      value={beatPriorityFilter}
                      onChange={(e) =>
                        setBeatPriorityFilter(e.target.value)
                      }
                    >
                      <option value="All">All Priorities</option>
                      <option value="High Priority">High Priority</option>
                      <option value="Attention Required">
                        Attention Required
                      </option>
                      <option value="Status Review">Status Review</option>
                      <option value="Billing Attention">
                        Billing Attention
                      </option>
                      <option value="Visit Suggested">
                        Visit Suggested
                      </option>
                      <option value="Routine Visit">Routine Visit</option>
                    </select>
                  </div>

                  {/* Filtered Outlet Count */}
                  <p>
                    Showing {filteredBeatPlan.length} of {beatPlan.length} outlets
                  </p>

                  {/* Filtered Beat Plan */}
                  {filteredBeatPlan.length === 0 ? (
                    <p>No outlets found in this priority category.</p>
                  ) : (
                    <div className="outlet-list">

                      {filteredBeatPlan.map((outlet, index) => (

                        <div
                          className="stat-card"
                          key={outlet["Outlet Code"]}
                        >
                          <h3>
                            {index + 1}. {outlet["Outlet Name"] || "Unnamed Outlet"}
                          </h3>

                          <p>
                            <strong>Outlet Code:</strong>{" "}
                            {outlet["Outlet Code"]}
                          </p>

                          <p>
                            <strong>Town:</strong>{" "}
                            {formatTown(outlet.Town)}
                          </p>

                          <p>
                            <strong>Outlet Status:</strong>{" "}
                            {formatStatus(outlet.Status)}
                          </p>

                          <p>
                            <strong>Priority:</strong>{" "}
                            <span className={`priority-badge priority-${outlet.priority}`}>
                              {outlet.priorityLabel}
                            </span>
                          </p>

                          <p>
                            <strong>Reason:</strong>{" "}
                            {outlet.priorityReason}
                          </p>

                          <hr />

                          <h4>Billing Information</h4>

                          <p>
                            <strong>Billing Status:</strong>{" "}
                            {outlet.hasBilling
                              ? "Billing Records Available"
                              : "No Billing Record"}
                          </p>

                          <p>
                            <strong>Total Billing Value:</strong>{" "}
                            {outlet.hasBilling
                              ? `₹${Number(outlet.totalBillingValue).toLocaleString("en-IN")}`
                              : "No recorded billing"}
                          </p>

                          <p>
                            <strong>Total Units:</strong>{" "}
                            {outlet.hasBilling
                              ? outlet.totalBillingUnits
                              : "No recorded units"}
                          </p>

                          <p>
                            <strong>Billing Records:</strong>{" "}
                            {outlet.billingRecords}
                          </p>

                          <p>
                            <strong>Latest Billing Month:</strong>{" "}
                            {outlet.latestBillingMonth || "No record"}
                          </p>

                          <p>
                            <strong>Latest Billing Value:</strong>{" "}
                            {outlet.latestBillingMonth
                              ? `₹${Number(outlet.latestBillingValue).toLocaleString("en-IN")}`
                              : "No record"}
                          </p>

                          <p>
                            <strong>Latest Billing Units:</strong>{" "}
                            {outlet.latestBillingMonth
                              ? outlet.latestBillingUnits
                              : "No record"}
                          </p>

                          <hr />

                          <h4>Visit Information</h4>

                          <p>
                            <strong>FieldTrack Visits:</strong>{" "}
                            {outlet.visitCount}
                          </p>

                          <p>
                            <strong>Last FieldTrack Visit:</strong>{" "}
                            {outlet.lastVisit
                              ? new Date(outlet.lastVisit).toLocaleString("en-IN")
                              : "No FieldTrack visit recorded"}
                          </p>

                          <p>
                            <strong>Last Visit Issue:</strong>{" "}
                            {outlet.lastVisitRemarks || "No previous issue recorded"}
                          </p>

                          <p>
                            <strong>Last Agreed Action:</strong>{" "}
                            {outlet.lastVisitAction || "No agreed action recorded"}
                          </p>

                          <p>
                            <strong>Last Follow-up Date:</strong>{" "}
                            {outlet.lastFollowUpDate || "Not scheduled"}
                          </p>

                          <p>
                            <strong>Follow-up Status:</strong>{" "}
                            {outlet.lastFollowUpStatus || "Not scheduled"}
                          </p>

                          <button
                            onClick={() => {
                              setVisitOutlet(null);
                              setSelectedOutlet(outlet);
                              setPendingScrollTarget("outlet-details-section");
                            }}
                          >
                            View Details
                          </button>

                          <button onClick={() => startVisit(outlet)}>
                            Start Visit
                          </button>

                        </div>

                      ))}

                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <p>Please select a BDM profile to plan your beat.</p>
          )}
        </section>

        {/* Selected Outlet Details */}
        {selectedOutlet && (

          <section
            id="outlet-details-section"
            className="dashboard-section"
          >

            <h2>Outlet Details</h2>

            <h3>{selectedOutlet["Outlet Name"] || "Unnamed Outlet"}</h3>

            
<p>Outlet Code: {selectedOutlet["Outlet Code"]}</p>
<p>Town: {formatTown(selectedOutlet.Town)}</p>
<p>Type: {selectedOutlet.Type || "Not Available"}</p>
<p>Status: {formatStatus(selectedOutlet.Status)}</p>

{/* Registered GPS Coordinates */}
{(() => {
  const latitude = selectedOutlet.Latitude;
  const longitude = selectedOutlet.Longitude;

  const hasCoordinates =
    latitude !== null &&
    latitude !== undefined &&
    String(latitude).trim() !== "" &&
    longitude !== null &&
    longitude !== undefined &&
    String(longitude).trim() !== "" &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  return (
    <div className="gps-coordinate-info">
      <h3>Registered Outlet Location</h3>

      {hasCoordinates ? (
        <>
          <p>
            <strong>Latitude:</strong> {latitude}
          </p>
          <p>
            <strong>Longitude:</strong> {longitude}
          </p>
          <p className="gps-coordinate-success">
            Outlet coordinates are available for GPS verification.
          </p>
        </>
      ) : (
        <div className="gps-coordinate-warning">
          <strong>GPS Coordinates Missing</strong>
          <p>
            Registered outlet coordinates are unavailable.
            GPS proximity verification cannot be performed
            for this outlet.
          </p>
        </div>
      )}
    </div>
  );
})()}


            <h3>Monthly Billing History</h3>

            {billingLoading ? (
              <p>Loading billing history...</p>
            ) : billingHistory.length === 0 ? (
              <p>No billing records available for this outlet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Units</th>
                    <th>Billing Value</th>
                  </tr>
                </thead>

                <tbody>
                  {billingHistory.map((record, index) => (
                    <tr key={index}>
                      <td>{record.Month}</td>
                      <td>{record.Units}</td>
                      <td>
                        ₹{Number(record.Value).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Previous Visit Records */}
            <h3>Previous Visit Records</h3>

            {visitsLoading ? (
              <p>Loading previous visits...</p>
            ) : outletVisits.length === 0 ? (
              <p>No previous visits recorded for this outlet.</p>
            ) : (
              <div className="previous-visits">

                <p>
                  Total recorded visits: {outletVisits.length}
                </p>

                {outletVisits.map((visit) => (

                  <div
                    className="stat-card"
                    key={visit.visit_id}
                    style={{ marginBottom: "15px" }}
                  >
                    <h4>Visit ID: {visit.visit_id}</h4>

                    <p>
                      <strong>BDM:</strong> {visit.bdm_name}
                    </p>

                    <p>
                      <strong>Visit Date:</strong>{" "}
                      {visit.visit_date
                        ? new Date(visit.visit_date).toLocaleString("en-IN")
                        : "Not available"}
                    </p>

                    <p>
                      <strong>GPS Status:</strong>{" "}
                      {visit.gps_status || "Not captured"}
                    </p>

                    <p>
                      <strong>Distance:</strong>{" "}
                      {visit.distance_meters != null
                        ? `${Number(visit.distance_meters).toFixed(2)} metres`
                        : "Not available"}
                    </p>

                    <div className="history-gps-explanation">
                      <strong>GPS Evidence Explanation</strong>
                      <p>
                        {visit.gps_explanation ||
                          getGpsExplanation(visit.gps_status)}
                      </p>
                    </div>

                    <p>
                      <strong>Stock Availability:</strong>{" "}
                      {visit.stock_availability || "Not recorded"}
                    </p>

                    <p>
                      <strong>Customer Demand:</strong>{" "}
                      {visit.customer_demand || "Not recorded"}
                    </p>

                    <p>
                      <strong>Issue:</strong>{" "}
                      {visit.issue || "No issue recorded"}
                    </p>

                    <p>
                      <strong>Collection Status:</strong>{" "}
                      {visit.collection_status || "Not recorded"}
                    </p>

                    <p>
                      <strong>Agreed Action:</strong>{" "}
                      {visit.agreed_action || "Not recorded"}
                    </p>

                    <p>
                      <strong>Follow-up Date:</strong>{" "}
                      {visit.follow_up_date || "Not scheduled"}
                    </p>

                    <p>
                      <strong>Next Order:</strong>{" "}
                      {visit.next_order || "Not recorded"}
                    </p>

                  </div>

                ))}

              </div>
            )}

            <button onClick={() => setSelectedOutlet(null)}>
              Close Details
            </button>

          </section>

        )}

        {/* Start Visit Component */}
        {visitOutlet && (
          <section
            id="start-visit-section"
            className="dashboard-section"
          >
            <StartVisit
              outlet={visitOutlet}
              bdm={currentBdm}
              onClose={() => setVisitOutlet(null)}
              onVisitSaved={() =>
                setVisitRefreshTrigger((prev) => prev + 1)
              }
            />
          </section>
        )}

        {/* Quick Actions */}
        <section className="quick-actions">
          <h2>Quick Actions</h2>

          <button onClick={scrollToOutlets}>
            View My Outlets
          </button>

          <button onClick={scrollToBeatPlanning}>
            Plan My Beat
          </button>

          <button onClick={scrollToFollowUps}>
            View Follow-ups
          </button>

          <button
            onClick={() => {
              const firstOutlet = filteredOutlets[0];

              if (firstOutlet) {
                startVisit(firstOutlet);
              } else {
                alert(
                  "Please select a BDM and make sure an outlet is available."
                );
              }
            }}
          >
            Start a Visit
          </button>
        </section>

        {/* Follow-up Tracker */}
        <section
          id="follow-up-section"
          className="dashboard-section"
        >
          {visitsLoading ? (
            <p>Loading follow-up records...</p>
          ) : (
            <FollowUpTracker
              visits={allVisits}
              selectedBdmCode={selectedBdm}
              onFollowUpUpdated={() =>
                setVisitRefreshTrigger((prev) => prev + 1)
              }
            />
          )}
        </section>

        {/* Visit History */}
        <section
          id="visit-history-section"
          className="dashboard-section"
        >
          <VisitHistory
            selectedBdm={selectedBdm}
            refreshTrigger={visitRefreshTrigger}
          />
        </section>

      </main>
    </div>
  );
}

export default App;
