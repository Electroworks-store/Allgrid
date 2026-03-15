import { useState, useEffect } from "react";
import { AuthPage } from "@/pages/AuthPage";
import { GridPage } from "@/pages/GridPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { Sidebar } from "@/components/Sidebar";
import { setAuthToken } from "@/services/api";

interface UserSession {
  email: string;
  idToken: string;
}

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<"grid" | "settings">("grid");

  // Keep the API client's token in sync with the user session
  useEffect(() => {
    setAuthToken(user?.idToken ?? null);
  }, [user]);

  if (!user) {
    return <AuthPage onAuth={(email, idToken) => setUser({ email, idToken })} />;
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        userEmail={user.email}
        onLogout={() => setUser(null)}
        onAddArtifact={() => { setActivePage("grid"); setModalOpen(true); }}
        activeCollectionId={activeCollectionId}
        onSelectCollection={setActiveCollectionId}
        activePage={activePage}
        onNavigate={setActivePage}
      />

      {/* Main content — offset by sidebar width */}
      <main className="flex-1 pl-[60px]">
        {activePage === "grid" ? (
          <GridPage
            modalOpen={modalOpen}
            onCloseModal={() => setModalOpen(false)}
          />
        ) : (
          <SettingsPage
            userEmail={user.email}
            onLogout={() => setUser(null)}
          />
        )}
      </main>
    </div>
  );
}
