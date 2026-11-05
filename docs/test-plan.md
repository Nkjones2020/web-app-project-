# KNUST FindIt - Test Plan & QA Execution Matrix
**QA Engineer:** FindIt Quality Assurance Team  
**System Version:** 1.0.0  
**Test Cycle Date:** November 2026 - January 2027

---

## 1. Scope of Testing
This test plan covers functional correctness, access control, smart matching accuracy, client-side image compression, mobile responsiveness, accessibility, and error tolerance.

---

## 2. Test Case Matrix

| Test ID | Module | Preconditions | Test Steps | Expected Result | Pass / Fail |
|---|---|---|---|---|---|
| **T-01** | **Authentication** | User is on `/login` | 1. Enter `kwame.mensah@st.knust.edu.gh`<br>2. Enter password `password123`<br>3. Click Sign In | Authenticated, redirected to Home. Kwame's name appears in Navbar. Session persists on refresh. | **PASS** |
| **T-02** | **Authentication** | User is on `/login` | 1. Click "Quick Demo: Security Admin" | Automatically populates credentials, authenticates with `role: admin`, exposes Admin Portal link. | **PASS** |
| **T-03** | **Access Control** | Logged in as `student` | 1. Navigate directly to URL `/admin` | Access denied; route redirect prevents non-admin entry. | **PASS** |
| **T-04** | **Post Item** | Logged in | 1. Open `/post`<br>2. Select "Lost"<br>3. Fill "Casio fx-991EX Calculator", Category "Calculator", Location "Engineering Block B"<br>4. Attach large photo | Photo is compressed to < 150KB via canvas; item saved to database with `status: open`. | **PASS** |
| **T-05** | **Smart Matching** | Lost Casio calculator posted | 1. In found directory, an item exists with same category, location, and date | Matching engine scores item at > 60 points; notification dispatched to user; match badge displayed in My Activity. | **PASS** |
| **T-06** | **Search & Filters** | On `/browse` | 1. Type "calculator" into search bar<br>2. Filter by Category "Calculator"<br>3. Change status to "Open" | Search is debounced by 300ms; URL updates to `/browse?q=calculator&category=Calculator&status=open`. | **PASS** |
| **T-07** | **Claim Submission** | Logged in as Kwame | 1. Open found item posted by another user<br>2. Click "Claim Item"<br>3. Enter > 20 chars secret proof<br>4. Submit | Claim created with `status: pending`. Admin is notified. Claim button hides on own post. | **PASS** |
| **T-08** | **Admin Approval** | Logged in as Admin | 1. Open `/admin`<br>2. Inspect claim side-by-side with found item<br>3. Click "Approve Claim" | Claim status becomes `approved`; item status becomes `claimed`; rival pending claims on same item auto-rejected. | **PASS** |
| **T-09** | **Item Handover** | Logged in as Admin | 1. Under "Manage Postings", click "Mark Returned" | Item status updates to `returned`. Notification logged. | **PASS** |
| **T-10** | **Mobile Responsiveness**| Browser set to 360px viewport | 1. Test navigation hamburger<br>2. Browse filter drawer<br>3. Post form inputs | Layout scales cleanly without horizontal scrollbars; cards stack vertically. | **PASS** |
| **T-11** | **Accessibility** | Any page | 1. Tab through all controls using keyboard only<br>2. Test visible focus rings | All form controls have `<label>`, buttons are focusable, focus ring clearly visible. | **PASS** |
| **T-12** | **Data Reset** | Logged in as Admin | 1. Click "Reset Demo Seeds" in Admin header | Restores all 20 seed items and 9 claims instantly for consistent demonstration. | **PASS** |

---

## 3. End-to-End Walkthrough: The "Calculator Story"
1. **Report:** Student Kwame loses his *Casio fx-991EX Calculator* in room E204 of Engineering Block B and logs a Lost report.
2. **Find:** Fellow student Kofi finds a calculator in E204 with red tape on the back and logs a Found report.
3. **Smart Match:** KNUST FindIt scores the reports across Category (+40), Location (+25), and Date (+15), yielding an **80% match**. Kwame receives an instant in-app notification.
4. **Verification:** Kwame inspects the found post and clicks "Claim Item", providing the secret proof: *"The calculator has red insulation tape on the battery cover and initials 'KM' scratched underneath"*.
5. **Admin Approval:** Security Admin logs in, verifies the secret proof, and clicks "Approve". Kwame receives collection instructions for the Faculty office.
6. **Handover:** Kwame collects the calculator, presents his student ID, and Security marks the item **Returned**.

