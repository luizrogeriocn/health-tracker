# Health Tracker

A browser-only React and TypeScript application built with Vite. Connect with Google, choose the Health database in Google Picker, then select a profile and dashboard. The app uses Google Sheets directly. No backend, analytics, separate accounts, uploads or sheet writes.

## Google Cloud setup

1. In one Google Cloud project, enable Google Sheets API and Google Picker API. Copy the numeric project number from Project info.
2. In Google Auth Platform, configure Branding, support email and Audience. Use Internal only for a matching Workspace organization. For External testing, add authorized Google accounts as test users. Under Data Access add only `https://www.googleapis.com/auth/spreadsheets.readonly`. This grants read access to all accessible spreadsheets. The app fetches only the one selected in Picker.
3. Create a Web application OAuth client. Register the exact JavaScript origins `http://localhost:5173` and `https://luizrogeriocn.github.io` or your own HTTPS origin. Omit paths and trailing slashes. The GIS popup token flow needs no redirect handler. Use a dedicated trusted origin for sensitive data, since other Pages projects under the same host share its origin.
4. Create a browser API key. Restrict it to Google Picker API and website referrers `http://localhost:5173/*` and `https://luizrogeriocn.github.io/*` or the equivalent custom domain. Use separate development and production keys where possible.
5. Before broad external use, publish the consent screen and complete Google's required domain, branding and sensitive scope verification, including a privacy policy and support contact. Keep the database private and share it only with intended Google accounts. Profile selection is a display filter, not an access boundary.

## Run locally

Use Node.js 24 and npm. Create an ignored `.env.local` file with the following public browser settings. Vite embeds these in the site. Never supply a client secret, token, spreadsheet ID, patient data or service account key.

```dotenv
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=your-restricted-browser-key
VITE_GOOGLE_APP_ID=your-numeric-project-number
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

Charts show original measurements in observation order. Normalized values are a fallback when original values are missing. Different units, specimens, methods, devices and regions stay separate. Qualitative and inequality results remain in history. Gold marks indicate numeric reference limits in compatible units. Review source text for other ranges. The app provides no diagnosis.

The Sheets request disables browser caching. The app keeps the OAuth access token in memory for selection and loading, with no refresh token or persistent storage. Disconnect, reload or session expiry clears the displayed data. Reconnect to refresh or switch files. To revoke the Google grant, remove the app from Google Account connections.

## GitHub Pages

1. In Settings → Pages choose **GitHub Actions** as the source. In Settings → Secrets and variables → Actions → Variables create the three repository variables above. Check that Actions can deploy to the github-pages environment from main.
2. Open a pull request against main. The workflow installs from the lockfile, checks types, runs tests and builds. Merging to main or manually running the workflow on main publishes only dist. Missing settings block publication. Vite uses relative asset URLs for project paths.
3. Open the deployment URL, normally https://luizrogeriocn.github.io/health-tracker/. Allow popups and authorize with a test account. Check Picker selection and cancellation, filters, profile isolation, pending rows, history, reference ranges, body metrics and disconnect on mobile and desktop. Use a private synthetic sheet with matching headers for acceptance testing.
4. If sign-in fails, check the exact origin, audience and popup settings. For Picker failures check the key restrictions and project number. For read errors verify Sheets API access and worksheet names. Re-run the main workflow after changing variables. Revert a faulty release on main to redeploy the previous code.

## If Google Picker displays a 403

Reload Health Tracker to close the embedded error. Expand **Picker blocked? Open with a Google Sheets link**. Copy the private spreadsheet URL from Google Sheets, paste it in the app and choose **Open with Google**. Sign in with an account that can read the file. This path skips Picker and uses the same read-only Sheets authorization. The app extracts the ID locally and sends the Sheets request only to Google’s API. No sharing changes are needed.

For Picker troubleshooting, check that the browser key belongs to the same project as the OAuth client, the Picker API is enabled and the allowed website referrers include the deployed origin. Try a browser with default privacy settings to isolate browser-specific blocking.
