import { Outlet, useNavigation } from "react-router-dom";

/**
 * Thin top-level route wrapper whose only job is showing a progress bar while
 * a route's loader is fetching. Next's file-system `loading.tsx` skeletons
 * gave every route segment its own fallback UI for free; a client router
 * doesn't have an equivalent, and porting eight separate skeleton files
 * wasn't worth the weight for a signal that's on-screen for a few hundred ms.
 * This covers the same need — visible feedback during a data fetch — with
 * one small always-mounted component instead.
 */
export function RootLayout() {
  const navigation = useNavigation();
  const isLoading = navigation.state === "loading";

  return (
    <>
      {isLoading ? (
        <div className="fixed inset-x-0 top-0 z-[999] h-1 overflow-hidden bg-transparent" aria-hidden="true">
          <div className="h-full w-1/3 animate-[route-progress_1.1s_ease-in-out_infinite] bg-slate-950" />
        </div>
      ) : null}
      <style>{`
        @keyframes route-progress {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(60%); }
          100% { transform: translateX(220%); }
        }
      `}</style>
      <Outlet />
    </>
  );
}
