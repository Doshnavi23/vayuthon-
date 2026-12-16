import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthShellPage } from "./features/AuthShellPage";
import { OverviewPage } from "./features/OverviewPage";
import { PortalShellPage } from "./features/PortalShellPage";
import { RolesPage } from "./features/RolesPage";

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/roles" element={<RolesPage />} />
            <Route path="/auth" element={<AuthShellPage />} />
            <Route path="/portal/:role" element={<PortalShellPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
