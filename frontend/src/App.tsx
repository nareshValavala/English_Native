import { Route, Routes } from "react-router-dom";
import { NavBar } from "./components/layout/NavBar";
import { RecordPage } from "./pages/RecordPage";
import { FeedbackDashboardPage } from "./pages/FeedbackDashboardPage";
import { HistoryPage } from "./pages/HistoryPage";
import { PracticePage } from "./pages/PracticePage";
import { ProgressPage } from "./pages/ProgressPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SoundsPage } from "./pages/SoundsPage";
import { LessonsPage } from "./pages/LessonsPage";
import { ShadowingPage } from "./pages/ShadowingPage";

function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <Routes>
        <Route path="/" element={<RecordPage />} />
        <Route path="/recordings/:id" element={<FeedbackDashboardPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/sounds" element={<SoundsPage />} />
        <Route path="/lessons" element={<LessonsPage />} />
        <Route path="/shadowing" element={<ShadowingPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
    </div>
  );
}

export default App;
