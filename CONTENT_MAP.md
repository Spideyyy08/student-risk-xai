# Student Risk XAI — Content Provenance Map

Every visible label, instruction and figure is recorded here with its origin. Dynamic values are rendered from the API or the explicitly disclosed demo provider; no visible statistic is invented for presentation. Demo values are covered by the exact notice **DEMO DATA — NOT REAL RESEARCH RESULTS**. Live-mode failures remain errors and never silently become demo content.

## Global shell and login

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Login brand | `Student Risk XAI` | Repository product name | Identify the application |
| Login title | `Sign in` | Authentication route | Identify the task |
| Login subtitle | `Academic risk review and early intervention for authorised staff and students.` | Existing product scope | Set access context without pitching features |
| Login fields | `Username / institutional ID`; `Password`; `Institutional username`; `Password` placeholders | `POST /api/v1/auth/login` request contract | Collect backend credentials |
| Password control | `Show`; `Hide`; `Show password`; `Hide password` | Existing password interaction | Reveal or conceal input |
| Login submit | `Sign in`; `Signing in…` | Existing authentication operation | Calls the real login endpoint |
| Login access note | `Access is limited to authorised faculty, administrators and enrolled students. Contact your department administrator if you cannot sign in.` | Access policy implied by role contracts | Explain who may use the system |
| Login errors | `Enter both your username and password.`; `Unable to sign in.`; server `detail` message when returned | Client validation and `POST /auth/login` error | Explain why sign-in did not proceed |
| Hidden demo entry | `?demo=TEACHER`, `?demo=ADMIN`, `?demo=STUDENT` query parameter | Existing `API.demoLogin()` and mock provider | Internal, non-visible access to the disclosed demo workspace |
| Navigation, teacher | `Class Overview`; `Students`; `What-If Simulator`; `Interventions`; `Data Entry` | Existing role routes in `frontend/assets/js/layout.js` | Reach teacher destinations |
| Navigation, admin | `Department Overview`; `Students`; `What-If Simulator`; `Interventions`; `Data Entry` | Existing admin route permission | Reach administrative destinations |
| Navigation, student | `My Dashboard`; `My Academic Profile`; `What-If Simulator` | Existing student routes and session `student_id` | Reach personal destinations only |
| Account controls | User name from `name`; `Faculty` / `Administrator` / `Student`; `Sign out` | `POST /auth/login` response and `Auth.getUser()` | Show the signed-in identity and end the session |
| Semester selector | `Sem 5 (AY 2026-27)`; `Sem 4 (AY 2025-26)`; short `Sem 5`; `Sem 4` below 640px | Existing `academic_semester` session contract | Switch the semester used by page controllers |
| Mobile navigation | `Open navigation`; `Close navigation` | Shell interaction | Announce the menu state |
| Demo provenance | `DEMO DATA — NOT REAL RESEARCH RESULTS` | Required disclosure string | Mark every demo-derived page context |
| Live data caveat | `Some returned academic indicators may use backend defaults when source records are missing.` | Backend fallbacks documented in `students.py`, `feature_service.py`, `trend_service.py` | Warn that returned values may not all be observations |

## Dashboard — teacher and admin

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Page title | `Class Overview`; `Department Overview` | Role-aware page metadata | Identify the current scope |
| Admin strip | `Department Administrative Overview — Computer Engineering`; `Department overview · current cohort and available system status`; `System status is not queried in demo mode.` | Existing role context; `/health` and `/users` in live mode | Separate administrative context from risk analytics |
| Admin actions | `Export cohort CSV`; `Cohort export failed: {error}` | `/students` records, existing CSV export | Export the cohort actually returned |
| Division filter | `Division`; `All divisions`; `Division SEDA-A`; `Division SEDA-B` | Existing UI filters; `/analytics/class-summary?division=` | Limit the cohort summary |
| Scope text | `{n} students with a current prediction` | `summary.total` from `/analytics/class-summary` | Clarify the counted population |
| Summary labels | `With a current prediction`; `selected cohort`; `High risk`; `Medium risk`; `Low risk` | `summary.total`, `high`, `medium`, `low`, `high_pct`, `medium_pct`, `low_pct` | Show the returned risk distribution |
| Summary error | `Cohort summary unavailable: {message}` | `/analytics/class-summary` failure | Explain a failed summary request |
| Division chart | `Risk distribution by division`; `Students with a current prediction, by division`; `Student count`; `Percentage` | `summary.by_division` | Compare risk counts or shares by division |
| SHAP chart | `Top contributing factors`; `Normalized mean absolute class-wide SHAP contribution`; `All`; `Risk drivers` | `summary.top_factors` from stored prediction SHAP | Show cohort-level model contributions, not causes |
| Attention table | `Students needing attention`; `High-risk students in the selected division`; `View all students`; `Student`; `Roll no`; `Division`; `Risk level`; `Attendance`; `Key factor`; `Action`; `View Profile` | `GET /students?risk=HIGH&division=…` | Review returned high-risk students |
| Attention empty/error | `No high-risk students found in the selected cohort.`; API error message | `/students` response or error | State the real result |
| Intervention feed | `Recent interventions`; `Latest logged support actions`; `Log entry` | `GET /interventions` | Review the latest returned support actions |
| Dashboard note | `Risk levels are estimates to guide support, not final judgements.` | Existing product ethics wording | Bound interpretation of predictions |

## Dashboard — student

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Page title | `My Dashboard` | Role-aware page metadata | Identify the personal view |
| Identity | Student name, roll number, division, semester label, risk badge | `GET /students/{id}` | Identify the student and record context |
| Action | `Open what-if simulator` | Existing student simulator route | Open a hypothetical scenario |
| Probability labels | `Current academic risk`; `Model-estimated probabilities for the latest available record.`; `Low`; `Medium`; `High`; percentages | `student.probabilities` | Show the latest returned model output |
| Indicator labels | `Academic indicators`; `Attendance`; `Quiz average`; `Assignment completion`; `Mid-semester marks`; `Practical marks`; `Active backlogs`; `Review academic profile` | Student response fields | Show academic indicators and link to the full profile |
| Recommendations | `Recommendations`; priority badge, subject, action and reason | `GET /recommendations/{id}` | Review returned suggested actions |
| SHAP | `Model contribution factors`; `SHAP describes model contributions, not causes.`; factor label/value/contribution/detail | `GET /explanations/{id}` | Explain the returned model signals |
| Support history | `Support history`; date, type, status, notes | `GET /interventions?student_id=…` | Review the student's returned support records |
| Unlinked account | `This account is not linked to a student record. Contact the department administrator.` | Session `student_id` absent | Explain the blocked personal view |
| Load/error | `Loading your academic record…`; API `detail` message | Request state | Show honest loading or failure |

## Students directory

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Page title | `Students` | Route metadata | Identify the directory |
| Filters | `Search student`; `Name, roll no or ID`; `Division`; `All divisions`; `SEDA-A`; `SEDA-B`; `Risk level`; `All risk levels`; `High risk`; `Medium risk`; `Low risk`; `Focus subject`; `All subjects`; subject names; `Apply`; `Reset` | `/students?q=&division=&risk=&page=&sort=&order=`; subject catalogue has no server-side filter | Narrow the returned directory |
| Subject filter note, demo | `Demo filter uses the sample subject breakdown.` | Demo mock subject data | Explain the demo-only subject filter |
| Subject filter note, live | `Subject filtering is unavailable: GET /students has no subject filter or cohort subject summary.` | Backend contract audit | Prevent a misleading filter |
| Table heading | `Enrolled students`; `{n} matching records`; `Export cohort CSV` | `/students` response `total`; current filtered records | Describe and export the visible cohort |
| Table columns | `Roll no`; `Student name`; `Division`; `Risk level`; `Attendance`; `Quiz avg`; `Assignments`; `Internal marks`; `Backlogs`; `Action`; `View profile` | `/students` item fields | Compare returned indicators and open a profile |
| Sort | Column header buttons and `▲` / `▼` indicators | `/students?sort=roll|name|risk&order=` | Change server-side ordering |
| Pagination | `Showing {start}–{end} of {total} students`; `Page {n} of {total}`; `Previous`; `Next` | `/students` pagination fields | Move through returned pages |
| States | `Loading student records…`; `No students match these filters. Change a filter or reset the search.`; API error | Request state | Explain the table state |

## Student academic profile

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Page title | `Student Academic Profile`; `My Academic Profile` for students | Role-aware metadata | Identify the record |
| Identity | Student name, risk badge, `Roll no`, `Division`, `Term`, `Last updated` | `GET /students/{id}` | Identify the student and record date |
| Header actions | `Open in simulator`; `Log intervention` | Existing profile operations; intervention button hidden for students | Open scenario or log support |
| Tabs | `Overview`; `Subjects`; `Trends`; `Recommendations` | Existing tab interaction | Move among profile sections |
| SHAP heading | `Model contribution factors`; `SHAP values are model contributions, not causes.`; factor label/value/contribution/detail; `SHAP shows what the model weighed, not proof of cause.` | `GET /explanations/{id}` | Explain the model without causal claims |
| Key indicators | `Key indicators`; `Attendance`; `Continuous quiz average`; `Assignment completion`; `Mid-sem internal marks`; `Active backlogs` | `GET /students/{id}` | Show returned indicators |
| Probabilities | `Prediction probabilities`; model/version/update metadata; `Low`; `Medium`; `High`; percentages | `GET /students/{id}` and `GET /predictions/{id}` metadata | Show the latest prediction |
| Support history | `Intervention history`; `Date`; `Support type`; `Status`; `Notes` | `GET /interventions?student_id=…` | Review returned support |
| Subjects | `Subject-wise academic performance`; `Returned subject-level academic indicators`; `Code`; `Course title`; `Attendance`; `Quiz score (/100)`; `Assignments`; `Internal (/30)`; `Status` | `GET /analytics/{id}/subjects` | Compare returned subject indicators |
| Subject chart | `Attendance vs quiz comparison by subject`; `Attendance %`; `Quiz Avg %` | Same subject endpoint | Visual comparison of returned values |
| Trends | `Attendance and quiz trends`; returned period label; `Past semester SGPA`; `SGPA by semester` | `GET /analytics/{id}/trends` | Show returned trends |
| Recommendations | `Recommendations`; `Review suggested actions and assign support where appropriate.`; priority, subject, action, reason; `Mark as assigned` | `GET /recommendations/{id}`; `PATCH` for staff | Review and record assignment |
| Intervention dialog | `Log academic intervention`; `Student`; `Intervention type`; `Counselling`; `Extra class`; `Parent meeting`; `Mentor assigned`; `Scheduled date`; `Intervention notes and action plan`; `Cancel`; `Save intervention` | `POST /interventions` contract and allowed values | Record a support action |
| Feedback/errors | `Intervention logged for {name}.`; API error message | `POST /interventions` response | Confirm or explain the operation |

## What-If Simulator

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Page title | `What-If Simulator` | Route metadata | Identify the scenario tool |
| Target | `Target student`; student option labels `{name} ({roll}) - Div {division} [{risk} Risk]` | `GET /students?page_size=200` | Choose the simulated student |
| Actions | `Reset to current values`; `Recalculating…` | Existing simulator interaction | Restore baselines and show request state |
| Disclosure | `Hypothetical scenario only. Official academic records are not changed.` | Simulator contract does not write records | Distinguish scenario from official data |
| Inputs | `Adjust academic inputs`; `Move a value to request a new hypothetical result.`; `Attendance (%)`; `Continuous quiz average (/100)`; `Assignment completion (%)`; `Mid-sem internal marks (/30)`; `Practical score (/30)`; `Active backlogs (courses)`; `was {baseline}` | Student response fields and `/simulator/what-if` bounds | Adjust only accepted model inputs |
| Result labels | `Simulated academic risk`; `Returned values for the current and hypothetical inputs.`; `Current status`; `Simulated forecast`; `Current probabilities`; `Simulated probabilities`; `Low`; `Med`; `High` | `POST /simulator/what-if` response | Compare returned current and simulated values |
| Shift summary | `Risk maintained at High`; `Risk reduced to {level}`; `Risk increased to {level}`; `Waiting for a student record…` | Response risk levels | Summarise the returned change |
| SHAP | `Model contribution factors`; `Contributions for the hypothetical inputs, not causes.`; factor values | Simulator response `simulated.factors` | Explain the hypothetical result |
| States/errors | `Waiting for a simulation result…`; `No student records are available for simulation.`; API error; sem4 live warning | Request state and backend contract limits | Explain unavailable or blocked simulations |

## Interventions

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Page title | `Interventions` | Route metadata | Identify the support log |
| Form | `Log new intervention`; `Document faculty guidance or a support action.`; `Student`; `Intervention type`; `Initial status`; `Target date`; `Intervention notes and action items`; `Save intervention entry` | `POST /interventions` contract | Record a support action |
| Types/statuses | `Counselling`; `Extra class`; `Parent meeting`; `Mentor assigned`; `Planned`; `In progress`; `Completed` | Backend allowed values | Keep writes valid |
| Record list | `Logged academic interventions`; `Historical and active records`; `{n} total records logged`; `All statuses`; `Planned`; `In progress`; `Completed` | `GET /interventions`; client-side status filter | Review returned records by status |
| Table | `Date`; `Student`; `Type`; `Status`; `Action notes` | `GET /interventions` fields | Read the support record |
| Feedback | Saved intervention name/message; validation or API error | `POST /interventions` | Confirm or explain the operation |

## Data entry

| UI element | Exact content | Source | Purpose |
|---|---|---|---|
| Page title | `Data Entry` | Route metadata | Identify the ingestion workspace |
| Tabs | `Attendance`; `Quiz & Tests`; `Assignments`; `Bulk Upload` | Existing operation set | Select a supported write workflow |
| Attendance form | `Log subject attendance`; `Submit a student’s attendance percentage for a subject.`; `Division`; `Subject`; `Student`; `Record date`; `Cumulative attendance percentage (%)`; `Save attendance record` | `POST /attendance`; `/students`; `/subjects` | Record attendance |
| Assessment form | `Record continuous assessment score`; `Submit a supported assessment score.`; `Assessment name`; `Quiz 1`; `Quiz 2`; `Mid-Sem`; `Lab Test`; `Marks obtained`; `Maximum marks`; `Record assessment marks` | `POST /assessments`; `/students`; `/subjects` | Record assessment marks |
| Assignment form | `Record assignment and lab submissions`; `Submit an assignment status and score.`; `Assignment title`; `Submission status`; `Submitted on time`; `Submitted late`; `Defaulter (Missing)`; `Grade / score (/10)`; `Save assignment record` | `POST /assignments`; `/students`; `/subjects` | Record assignment status |
| Bulk upload | `Bulk CSV academic data ingestion`; `CSV columns: roll, attendance, quiz, assignment, backlogs. Optional: name, division, outcome.`; `Download CSV template`; `Drag and drop a CSV file here`; `Supported format: .csv`; `Browse files`; `Ingestion data preview (first 5 rows)`; table headers; `Discard`; `Submit valid rows` | Client CSV parser; `POST /imports` | Validate and submit supported CSV rows |
| Messages | `Loading students and subjects…`; `Choose a .csv file. Spreadsheet formats are not supported.`; `CSV must include a header and at least one record.`; `CSV is missing required “…” column.`; `{n} CSV rows parsed. Review the preview before submitting.`; `{n} accepted; {n} failed.`; API error; success message | Client validation and endpoint response | Explain the real operation state |
| Demo write result | `Demo only: no academic record was saved.` | Demo provider | Make the in-memory demo write explicit |

## Content intentionally excluded

- Dub brand, navigation wording, customer names, metrics and promotional copy.
- Any accuracy, precision, recall, fairness or outcome claim not returned by the current repository.
- Predicted identities, probabilities, SHAP values, trends or interventions in live mode that did not come from the API.
- Visible demo shortcuts, demo status text or database claims on the login screen.
- XLSX import and quiz/practical-specific write endpoints: no current parser or API contract supports them.
- Live subject filtering on the student directory: the API exposes no subject filter or cohort subject summary.
- Unsupported intervention editing, notification, report or prediction-history screens.
- Institutional attendance thresholds beyond those returned in model explanations or recommendation text.
