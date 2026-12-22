import { decode } from "./model";
export async function readDatabase(
  token: string,
  id: string,
  signal: AbortSignal,
) {
  const query = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE" });
  for (const range of [
    "Profiles!A:B",
    "Exams!A:D",
    "Exams!K:K",
    "Biomarkers!A:D",
    "LabResults!A:T",
    "BodyComposition!A:O",
  ])
    query.append("ranges", range);
  const response = await fetch(
    "https://sheets.googleapis.com/v4/spreadsheets/" +
      encodeURIComponent(id) +
      "/values:batchGet?" +
      query,
    {
      signal,
      cache: "no-store",
      headers: { Authorization: "Bearer " + token },
    },
  );
  if (!response.ok)
    throw Error(
      response.status === 401
        ? "Session expired. Reconnect."
        : "Cannot read this database. Check access, worksheet names and Sheets API settings.",
    );
  return decode(
    (await response.json()).valueRanges.map(
      (r: { values?: unknown[][] }) => r.values ?? [],
    ),
  );
}
