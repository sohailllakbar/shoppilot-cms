import { apiFetch } from "./api";
import { getImpersonatorSession, getToken, logout } from "./auth";
import { silenceThisDevice } from "./phoneNews";

/** Takes this device off the list on the server too. A server that does not answer keeps nobody signed in here. */
export const signOut = async () => {
  await silenceThisDevice();
  if (getToken() && !getImpersonatorSession()) {
    const told = apiFetch("/api/auth/logout", { method: "POST", keepalive: true }).catch(() => undefined);
    await Promise.race([told, new Promise((resolve) => setTimeout(resolve, 2500))]);
  }
  logout();
};
