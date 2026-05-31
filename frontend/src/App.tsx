import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { User, Settings, LayoutGrid, Layers } from "lucide-react";
import { MobileCollectionSheet } from "@/components/MobileCollectionSheet";
import { AuthPage } from "@/pages/AuthPage";
import { GridPage } from "@/pages/GridPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { PublicProfilePage } from "@/pages/PublicProfilePage";
import { PublicCollectionPage } from "@/pages/PublicCollectionPage";
import { Sidebar } from "@/components/Sidebar";
import { cn } from "@/lib/utils";
import { setAuthToken, setTokenRefresher, userApi, collectionApi } from "@/services/api";
import { auth } from "@/lib/firebase";
import { CommunityGuidelinesPage } from "@/pages/CommunityGuidelinesPage";
import { PrivacyPolicyPage } from "@/pages/PrivacyPolicyPage";

interface UserSession {
  email: string;
  idToken: string;
}

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  // True while Firebase is still determining auth state on initial load.
  // Prevents the auth screen from flashing before the session is restored.
  const [authReady, setAuthReady] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Track the Firebase UID so we can detect if the underlying user changes
  const lastUidRef = useRef<string | null>(null);

  // Auto-refresh Firebase token when it changes (keeps auth alive beyond 1hr)
  useEffect(() => {
    // Let the API client force-refresh on 401
    setTokenRefresher(async () => {
      const fbUser = auth.currentUser;
      if (!fbUser) return null;
      return fbUser.getIdToken(true);
    });

    const unsubscribe = auth.onIdTokenChanged(async (fbUser) => {
      if (fbUser) {
        // If the Firebase UID changed (e.g. another account signed in),
        // force a full logout so stale data from the previous account
        // is never shown or mutated.
        if (lastUidRef.current && lastUidRef.current !== fbUser.uid) {
          setAuthToken(null);
          setUser(null);
          lastUidRef.current = null;
          setAuthReady(true);
          return;
        }
        lastUidRef.current = fbUser.uid;
        const freshToken = await fbUser.getIdToken();
        setAuthToken(freshToken);
        // Restore session on page refresh (prev is null on first load)
        setUser((prev) => prev
          ? { ...prev, idToken: freshToken }
          : { email: fbUser.email ?? "", idToken: freshToken },
        );
      } else {
        // Firebase user signed out
        lastUidRef.current = null;
        setUser(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);
  const [modalOpen, setModalOpen] = useState(false);
  const [mobileCollectionsOpen, setMobileCollectionsOpen] = useState(false);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [activeCollectionName, setActiveCollectionName] = useState<string | null>(null);
  const [activeCollectionIsPublic, setActiveCollectionIsPublic] = useState(false);
  const [settingsTab, setSettingsTab] = useState<string | undefined>(undefined);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [currentProfilePic, setCurrentProfilePic] = useState<string | null>(null);
  // True while the first userApi.me() call is in-flight after login/restore.
  // During this window we must not route using isOwnProfile (it's always false).
  const [usernameLoading, setUsernameLoading] = useState(false);

  // Fetch current user's data for URL construction & caching
  useEffect(() => {
    if (user) {
      setUsernameLoading(true);
      userApi.me().then(u => {
        setCurrentUsername(u.username);
        setCurrentProfilePic(u.profilePicUrl ?? null);
      }).catch(() => {}).finally(() => setUsernameLoading(false));
    } else {
      setCurrentUsername(null);
      setCurrentProfilePic(null);
      setUsernameLoading(false);
    }
  }, [user?.email]);

  // Derive active page from URL
  const urlParts = location.pathname.split("/").filter(Boolean);
  const viewedUsername = urlParts.length === 1 ? decodeURIComponent(urlParts[0]) : null;
  const isOwnProfile = viewedUsername != null && currentUsername != null && viewedUsername.toLowerCase() === currentUsername.toLowerCase();

  const activePage: "grid" | "settings" | "profile" | "public-profile" | "public-collection" = (() => {
    const path = location.pathname;
    if (path === "/settings") return "settings";
    if (path === "/") return "grid";
    if (urlParts.length >= 2) {
      const pathUsername = decodeURIComponent(urlParts[0]);
      // If currentUsername hasn't loaded yet, default to public-collection
      // (the URL resolution effect won't fire anyway, so grid would be blank)
      if (!currentUsername || pathUsername.toLowerCase() !== currentUsername.toLowerCase()) {
        return "public-collection";
      }
      return "grid";
    }
    if (urlParts.length === 1) {
      return isOwnProfile ? "profile" : "public-profile";
    }
    return "grid";
  })();

  // Resolve collection from URL on direct navigation (e.g. bookmark)
  // Only resolve for the user's own collections, not when viewing others' profiles
  useEffect(() => {
    if (!user || !currentUsername) return;
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const pathUsername = decodeURIComponent(parts[0]);
      // Only resolve if this is the current user's collection
      if (pathUsername.toLowerCase() !== currentUsername.toLowerCase()) return;
      const collSlug = decodeURIComponent(parts[1]);
      if (activeCollectionName?.toLowerCase() !== collSlug.toLowerCase()) {
        collectionApi.list().then(cols => {
          const match = cols.find(c => c.name.toLowerCase() === collSlug.toLowerCase());
          if (match) {
            setActiveCollectionId(match.id);
            setActiveCollectionName(match.name);
            setActiveCollectionIsPublic(match.isPublic);
          }
        }).catch(() => {});
      }
    }
  }, [location.pathname, user, currentUsername]);

  // First-screen default: when a logged-in user lands on "/", send them
  // to their own profile instead of the empty grid mashup state.
  useEffect(() => {
    if (!user || !currentUsername) return;
    if (location.pathname === "/") {
      navigate(`/${currentUsername}`, { replace: true });
    }
  }, [user, currentUsername, location.pathname, navigate]);

  const navigateTo = (page: "grid" | "settings" | "profile") => {
    if (page !== "settings") setSettingsTab(undefined);
    switch (page) {
      case "grid":
        // Grid only makes sense with an active collection. Otherwise
        // fall back to the user's profile (the new default home).
        if (activeCollectionId && activeCollectionName && currentUsername) {
          navigate(`/${currentUsername}/${encodeURIComponent(activeCollectionName)}`);
        } else if (currentUsername) {
          navigate(`/${currentUsername}`);
        }
        break;
      case "settings": navigate("/settings"); break;
      case "profile":
        if (currentUsername) navigate(`/${currentUsername}`);
        break;
    }
  };

  const handleAuth = (email: string, idToken: string) => {
    // Set the token synchronously BEFORE React renders child components
    // that fire API calls — useEffect would be too late.
    setAuthToken(idToken);
    setUser({ email, idToken });
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
  };

  // Legal pages — accessible without login
  if (location.pathname === "/community-guidelines") return <CommunityGuidelinesPage />;
  if (location.pathname === "/privacy-policy") return <PrivacyPolicyPage />;

  // Wait for Firebase to determine auth state before showing anything.
  if (!authReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-5 w-5 spinner rounded-full border-2 border-muted-foreground/25 border-t-foreground" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuth={handleAuth} />;
  }

  // While resolving the username after login/restore, hold on any URL
  // that looks like a user profile so we don't briefly show PublicProfilePage.
  if (usernameLoading && urlParts.length >= 1 && !location.pathname.startsWith("/settings")) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-5 w-5 spinner rounded-full border-2 border-muted-foreground/25 border-t-foreground" />
      </div>
    );
  }

  // At the root path we immediately redirect to the user's profile
  // (see effect above). Show a spinner instead of flashing the empty
  // "all collections" grid while that redirect resolves.
  if (location.pathname === "/") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-5 w-5 spinner rounded-full border-2 border-muted-foreground/25 border-t-foreground" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        userEmail={user.email}
        profilePic={currentProfilePic}
        onLogout={handleLogout}
        onAddArtifact={(collectionId, collectionName) => {
          if (collectionId) {
            setActiveCollectionId(collectionId);
            setActiveCollectionName(collectionName ?? null);
          }
          if (currentUsername && collectionName) {
            navigate(`/${currentUsername}/${encodeURIComponent(collectionName)}`);
          }
          setModalOpen(true);
        }}
        activeCollectionId={activeCollectionId}
        onSelectCollection={(id, name, isPublic) => {
          setActiveCollectionId(id);
          setActiveCollectionName(name ?? null);
          setActiveCollectionIsPublic(isPublic ?? false);
          if (id && name && currentUsername) {
            navigate(`/${currentUsername}/${encodeURIComponent(name)}`);
          } else {
            navigate("/");
          }
        }}
        activePage={activePage}
        onNavigate={navigateTo}
        currentUsername={currentUsername}
      />

      {/* Main content — offset by sidebar on desktop, bottom nav on mobile */}
      <main
        className="flex-1 pb-[calc(56px+env(safe-area-inset-bottom))] pl-0 md:pb-0 md:pl-[60px]"
      >
        {activePage === "grid" ? (
          <GridPage
            modalOpen={modalOpen}
            onCloseModal={() => setModalOpen(false)}
            activeCollectionId={activeCollectionId}
            collectionName={activeCollectionName}
            collectionIsPublic={activeCollectionIsPublic}
            onAddArtifact={activeCollectionId ? () => setModalOpen(true) : undefined}
          />
        ) : activePage === "settings" ? (
          <SettingsPage
            userEmail={user.email}
            onLogout={handleLogout}
            initialTab={settingsTab as any}
            cachedUsername={currentUsername}
            cachedProfilePic={currentProfilePic}
          />
        ) : activePage === "public-profile" && viewedUsername ? (
          <PublicProfilePage username={viewedUsername} />
        ) : activePage === "public-collection" && urlParts.length >= 2 ? (
          <PublicCollectionPage
            username={decodeURIComponent(urlParts[0])}
            collectionSlug={decodeURIComponent(urlParts[1])}
          />
        ) : null}
        <div className={activePage !== "profile" ? "hidden" : ""}>
          <ProfilePage
            userEmail={user.email}
            isActive={activePage === "profile"}
            cachedUsername={currentUsername}
            onSelectCollection={(id, name) => {
              setActiveCollectionId(id);
              setActiveCollectionName(name);
              if (currentUsername && name) {
                navigate(`/${currentUsername}/${encodeURIComponent(name)}`);
              }
            }}
          />
        </div>
      </main>

      {/* ── Mobile bottom navigation ────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-border bg-background/95 backdrop-blur-sm md:hidden"
        style={{ height: 56, paddingBottom: "env(safe-area-inset-bottom)" }}>
        <button
          onClick={() => navigateTo("grid")}
          className={cn(
            "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] transition-colors",
            activePage === "grid" || activePage === "public-collection"
              ? "text-foreground font-medium"
              : "text-muted-foreground",
          )}
        >
          <LayoutGrid size={20} />
          Grid
        </button>
        <button
          onClick={() => setMobileCollectionsOpen(true)}
          className={cn(
            "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] transition-colors",
            "text-muted-foreground",
          )}
        >
          <Layers size={20} />
          Collections
        </button>
        <button
          onClick={() => navigateTo("profile")}
          className={cn(
            "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] transition-colors",
            activePage === "profile" || activePage === "public-profile"
              ? "text-foreground font-medium"
              : "text-muted-foreground",
          )}
        >
          <User size={20} />
          Profile
        </button>
        <button
          onClick={() => navigateTo("settings")}
          className={cn(
            "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] transition-colors",
            activePage === "settings"
              ? "text-foreground font-medium"
              : "text-muted-foreground",
          )}
        >
          <Settings size={20} />
          Settings
        </button>
      </nav>

      {/* ── Footer (hidden on grid/collection view and on mobile) ────── */}
      {activePage !== "grid" && (
      <footer className="fixed bottom-0 left-0 right-0 z-10 hidden items-center justify-center gap-4 border-t border-border bg-background/80 py-2 text-xs text-muted-foreground backdrop-blur-sm md:flex md:pl-[60px]">
        <span>&copy; {new Date().getFullYear()} SquareShare</span>
        <span className="text-border">|</span>
        <Link to="/community-guidelines" className="transition-colors hover:text-foreground">
          Community Guidelines
        </Link>
        <span className="text-border">|</span>
        <Link to="/privacy-policy" className="transition-colors hover:text-foreground">
          Privacy Policy
        </Link>
      </footer>
      )}

      <MobileCollectionSheet
        isOpen={mobileCollectionsOpen}
        onClose={() => setMobileCollectionsOpen(false)}
        activeCollectionId={activeCollectionId}
        onSelectCollection={(id, name, isPublic) => {
          setActiveCollectionId(id);
          setActiveCollectionName(name);
          setActiveCollectionIsPublic(isPublic);
          if (currentUsername && name) {
            navigate(`/${currentUsername}/${encodeURIComponent(name)}`);
          }
          setMobileCollectionsOpen(false);
        }}
        currentUsername={currentUsername}
      />
    </div>
  );
}
