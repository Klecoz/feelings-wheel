import { Route, Routes, useLocation } from "react-router-dom";
import { StoreProvider } from "./components/StoreProvider";
import { BottomNav } from "./components/BottomNav";
import { WheelRoute } from "./routes/WheelScreen";
import { HistoryScreen } from "./routes/HistoryScreen";
import { SummaryScreen } from "./routes/SummaryScreen";
import { SettingsScreen } from "./routes/SettingsScreen";
import { StorageBanner } from "./components/StorageBanner";

export default function App() {
  return (
    <StoreProvider>
      <div
        className="flex h-full flex-col"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <StorageBanner />
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row-reverse">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Screens />
        </main>
        <BottomNav />
        </div>
      </div>
    </StoreProvider>
  );
}

/** Fades between tabs. Opening a feeling changes the path but not the screen. */
function Screens() {
  const { pathname } = useLocation();
  const tab = ["/history", "/summary", "/settings"].includes(pathname) ? pathname : "wheel";
  return (
    <div key={tab} className="flex min-h-0 flex-1 animate-fade flex-col">
          <Routes>
          <Route path="/" element={<WheelRoute />} />
          <Route path="/c/:coreId" element={<WheelRoute />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/summary" element={<SummaryScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="*" element={<WheelRoute />} />
        </Routes>
    </div>
  );
}
