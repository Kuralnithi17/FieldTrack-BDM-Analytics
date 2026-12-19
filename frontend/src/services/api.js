
import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

// Get all BDMs
export const getBdms = async () => {
  const response = await API.get("/bdms");
  return response.data;
};

// Get all outlets
export const getOutlets = async () => {
  const response = await API.get("/outlets");
  return response.data;
};

// Get outlet billing
export const getOutletBilling = async (outletCode) => {
  const response = await API.get(`/billing/${outletCode}`);
  return response.data;
};

// Save completed visit
export const saveVisit = async (visitData) => {
  const response = await API.post("/visits", visitData);
  return response.data;
};

// Retrieve saved visits
export const getVisits = async () => {
  const response = await API.get("/visits");
  return response.data;
};

// Mark follow-up as completed
export const completeFollowUp = async (visitId) => {
  const response = await API.patch(
    `/visits/${visitId}/follow-up`
  );
  return response.data;
};

export const getBillingSummary = async () => {
  const response = await API.get("/billing-summary");
  return response.data;
};