const client_id = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const scope = "https://www.googleapis.com/auth/spreadsheets.readonly";
export const configured = Boolean(client_id);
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
