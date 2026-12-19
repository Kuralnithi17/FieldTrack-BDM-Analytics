# AI Usage Documentation

## AI Tools Used

### ChatGPT
Used as a development assistant throughout the FieldTrack project.

**Areas of assistance:**
- React component development and frontend improvements.
- FastAPI endpoint implementation and API integration.
- Debugging application errors and resolving frontend/backend issues.
- Designing outlet prioritization and beat-planning logic.
- Improving GPS validation and proximity-status explanations.
- Structuring visit checklists and follow-up workflows.
- Reviewing assumptions, edge cases, and application usability.
- Preparing project documentation.

## How AI Assistance Was Verified

AI-generated suggestions were not accepted without testing.

- Reviewed generated code before integrating it.
- Ran the frontend and backend locally.
- Tested API endpoints and application workflows.
- Checked saved visit records and follow-up status.
- Compared displayed results against the supplied datasets.
- Tested missing-coordinate and GPS accuracy scenarios.

## Example of an AI Mistake Identified

During GPS validation development, an initial explanation approach did not correctly distinguish between a GPS location that was not captured and a location that was captured but could not be verified against the outlet.

**How it was identified:**

During manual testing, a visit showed that device GPS coordinates had been captured, but the outlet's registered coordinates were missing. The application needed to report the result as inconclusive rather than incorrectly suggesting that GPS had not been captured.

**How it was corrected:**

The GPS explanation logic was improved to distinguish between:
- GPS not captured.
- GPS captured but outlet coordinates unavailable.
- GPS captured with insufficient accuracy.
- GPS captured outside the configured proximity range.
- GPS captured within the configured proximity range.

The updated behavior was tested using actual application visit records.

## Developer Responsibility

AI was used as an assistance tool, not as a replacement for development decisions.

The project implementation, integration, testing, verification of source-data assumptions, and final decisions were reviewed during development.

The application also explicitly communicates limitations such as missing outlet coordinates, unavailable individual BDM outlet assignments, and the fact that GPS proximity does not prove a business conversation occurred.