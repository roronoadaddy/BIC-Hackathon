// Keep the PKCE verifier in the opener. Only the one-time code crosses windows.
export async function googleSignIn(client) {
  const popup = window.open("about:blank", "_blank", "popup,width=520,height=680");
  if (!popup) throw new Error("Allow popups to sign in with Google.");
  try {
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + "/auth/callback", skipBrowserRedirect: true },
    });
    if (error) throw error;
    const code = await new Promise((resolve, reject) => {
      function finish(code) {
        window.removeEventListener("message", receive);
        clearInterval(timer);
        if (code) resolve(code);
        else reject(new Error("Google sign-in was cancelled or expired."));
      }
      function receive(event) {
        if (event.origin === window.location.origin && event.source === popup &&
            event.data?.kind === "google-callback") finish(event.data.code);
      }
      const deadline = Date.now() + 300000;
      const timer = setInterval(() => {
        if (popup.closed || Date.now() > deadline) finish(null);
      }, 500);
      window.addEventListener("message", receive);
      popup.location.replace(data.url);
    });
    const result = await client.auth.exchangeCodeForSession(code);
    if (result.error) throw result.error;
  } finally {
    popup.close();
  }
}
