# Health Tracker

A browser-only React and TypeScript application built with Vite. Paste the private Google Sheets link, sign in with Google, then select a profile and dashboard. The app uses Google Sheets directly. No backend, analytics, separate accounts, uploads or sheet writes.

## Google Cloud setup

1. Enable the Google Sheets API in your Google Cloud project.
2. In Google Auth Platform, configure Branding, support email and Audience. Use Internal only for a matching Workspace organization. For External testing, add authorized Google accounts as test users. Under Data Access add only `https://www.googleapis.com/auth/spreadsheets.readonly`. This grants read access to all accessible spreadsheets. The app fetches only the sheet you specify.
3. Create a Web application OAuth client. Register the exact JavaScript origins `http://localhost:5173` and `https://luizrogeriocn.github.io` or your own HTTPS origin. Omit paths and trailing slashes. The GIS popup token flow needs no redirect handler. Use a dedicated trusted origin for sensitive data, since other Pages projects under the same host share its origin.
4. Before broad external use, publish the consent screen and complete Google's required domain, branding and sensitive scope verification, including a privacy policy and support contact. Keep the database private and share it only with intended Google accounts. Profile selection is a display filter, not an access boundary.

## Run locally

Use Node.js 24 and npm. Create an ignored `.env.local` file with the following public browser setting. Vite embeds it in the site. Never supply a client secret, token, spreadsheet ID, patient data or service account key.

```dotenv
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run dev -- --port 5173 --strictPort
```

Open http://localhost:5173. Restart Vite after changing settings. A build without settings displays a configuration notice. Tests use synthetic data only.

## Database contract

Keep the original tabs, row-one headings and column order. See the schema array in [src/model.ts](src/model.ts) for the exact fields. No migration or sample database is required.

| Read ranges | Purpose |
| --- | --- |
| Profiles A–B | Profile IDs and display names |
| Exams A–D and K | Join by exam_id to profile_id, collected_date and review_status |
| Biomarkers A–D | Names and categories by biomarker_id |
| LabResults A–T | Numeric and qualitative values, comparator, units, lab reference limits and review status |
| BodyComposition A–O | Bioimpedance and composition metrics, region, device, method and review status |

Only rows with **verified** on both exam and result appear by default. Include unverified results to inspect pending entries. Date filters include both endpoints. Dates support native Sheets serials, YYYY-MM-DD and DD/MM/YYYY. Unmatched or incomplete results are counted and skipped.

Charts show original measurements in observation order. Normalized values are a fallback when original values are missing. Each profile has one lab history per biomarker ID and unit. Specimen and method details appear with each entry when available. Body metrics remain separate by region, method and device. Qualitative and inequality results remain in history. Gold marks indicate numeric reference limits in compatible units. Review source text for other ranges. The app provides no diagnosis.

The Sheets request disables browser caching. The app keeps the OAuth access token in memory for loading, with no refresh token or persistent storage. Disconnect, reload or session expiry clears the displayed data. Reconnect to refresh or switch files. To revoke the Google grant, remove the app from Google Account connections.

## GitHub Pages

1. In Settings → Pages choose **GitHub Actions** as the source. In Settings → Secrets and variables → Actions → Variables create only the `VITE_GOOGLE_CLIENT_ID` repository variable. Check that Actions can deploy to the github-pages environment from main.
2. Open a pull request against main. The workflow installs from the lockfile, checks types, runs tests and builds. Merging to main or manually running the workflow on main publishes only dist. Missing settings block publication. Vite uses relative asset URLs for project paths.
3. Open the deployment URL, normally https://luizrogeriocn.github.io/health-tracker/. Allow popups and authorize with a test account. Check link entry, remembering and forgetting a database, filters, profile isolation, pending rows, history, reference ranges, body metrics and disconnect on mobile and desktop. Use a private synthetic sheet with matching headers for acceptance testing.
4. If sign-in fails, check the exact origin, audience and popup settings. For read errors verify Sheets API access and worksheet names. Re-run the main workflow after changing variables. Revert a faulty release on main to redeploy the previous code.

## Remembering a database

Copy the private sheet link without changing its sharing settings. Select **Remember this database** before **Open with Google** to store only the spreadsheet ID in local storage after the database loads successfully. This is off by default. Each new session requires Google authorization. If storage is blocked, the dashboard still works for this session.

Use this option only on a trusted browser. Anyone using the browser profile and scripts on the same origin can access the saved ID. Google controls access to the sheet itself. To change sheets or remove the saved ID, choose **Disconnect**, then **Forget database**. Clearing site data also removes the preference.

Existing deployments can remove the old API key and project number variables after updating. Retire the browser key only if no other apps use it.
