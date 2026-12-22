const {
  VITE_GOOGLE_CLIENT_ID: client_id,
  VITE_GOOGLE_API_KEY: key,
  VITE_GOOGLE_APP_ID: appId,
} = import.meta.env;
const scope = "https://www.googleapis.com/auth/spreadsheets.readonly";
export const configured = Boolean(client_id && key && appId);
export function authorize(): Promise<{ token: string; ttl: number }> {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts)
      return reject(
        Error(
          "Google sign-in is unavailable. Reload and check your connection.",
        ),
      );
    const fail = () =>
      reject(
        Error("Authorization failed. Allow pop-ups and grant read access."),
      );
    google.accounts.oauth2
      .initTokenClient({
        client_id,
        scope,
        include_granted_scopes: false,
        error_callback: fail,
        callback: (r) => {
          if (
            !r.access_token ||
            !google.accounts.oauth2.hasGrantedAllScopes(r, scope)
          )
            return fail();
          resolve({ token: r.access_token, ttl: Number(r.expires_in) * 1000 });
        },
      })
      .requestAccessToken({ prompt: "select_account" });
  });
}
export function pick(token: string): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    const fail = () =>
      reject(
        Error("Google Picker unavailable. Check API settings and reload."),
      );
    if (!window.gapi) return fail();
    gapi.load("picker", {
      onerror: fail,
      timeout: 15000,
      ontimeout: fail,
      callback: () => {
        try {
          const p = google.picker;
          new p.PickerBuilder()
            .addView(p.ViewId.SPREADSHEETS)
            .setOAuthToken(token)
            .setDeveloperKey(key)
            .setAppId(appId)
            .setOrigin(location.origin)
            .setCallback((r) => {
              if (r.action === p.Action.PICKED) resolve(r.docs?.[0].id);
              else if (r.action === p.Action.CANCEL) resolve(undefined);
              else if (r.action === "error") fail();
            })
            .build()
            .setVisible(true);
        } catch {
          fail();
        }
      },
    });
  });
}
