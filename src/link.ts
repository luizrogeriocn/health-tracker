// Extract only the ID. Never send a token to a user-provided destination.
export function spreadsheetId(input: string): string | undefined {
  try {
    const url = new URL(input.trim());
    if (
      url.origin !== "https://docs.google.com" ||
      url.username ||
      url.password
    )
      return;
    return /^\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{15,})(?:\/|$)/.exec(
      url.pathname,
    )?.[1];
  } catch {
    return;
  }
}
