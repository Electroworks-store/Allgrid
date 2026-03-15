import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface SettingsPageProps {
  userEmail: string;
  onLogout: () => void;
}

const TABS = [
  "Profile",
  "Achievements",
  "Appearance",
  "Notifications",
  "Security",
  "Help",
  "Advanced",
] as const;

type Tab = (typeof TABS)[number];

export function SettingsPage({ userEmail, onLogout }: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<Tab>("Profile");

  return (
    <div className="w-full px-8 py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Settings</h1>

      {/* ── Tab bar ──────────────────────────── */}
      <div className="border-b border-border">
        <nav className="-mb-px flex gap-8">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "whitespace-nowrap pb-3 text-sm font-medium transition-colors",
                activeTab === tab
                  ? "border-b-2 border-foreground text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* ── Tab content ─────────────────────── */}
      <div className="mt-8 max-w-2xl">
        {activeTab === "Profile" && (
          <ProfileTab userEmail={userEmail} />
        )}
        {activeTab === "Achievements" && <AchievementsTab />}
        {activeTab === "Appearance" && <AppearanceTab />}
        {activeTab === "Notifications" && <NotificationsTab />}
        {activeTab === "Security" && (
          <SecurityTab onLogout={onLogout} />
        )}
        {activeTab === "Help" && <HelpTab />}
        {activeTab === "Advanced" && <AdvancedTab />}
      </div>
    </div>
  );
}

// ─── Field helpers ─────────────────────────────────────────────────

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      className="h-10 w-full rounded-[--radius-card] border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-foreground disabled:cursor-not-allowed disabled:opacity-50"
    />
  );
}

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-3">
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors duration-[--duration-fast]",
          checked ? "bg-foreground" : "bg-border",
        )}
      >
        <span
          className={cn(
            "block h-4 w-4 translate-x-0.5 rounded-full bg-white transition-transform duration-[--duration-fast]",
            checked && "translate-x-4",
          )}
        />
      </button>
      <div className="flex-1">
        <span className="text-sm font-medium">{label}</span>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
    </label>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-lg font-semibold">{children}</h2>;
}

function SaveButton({ onClick, label = "Save changes" }: { onClick: () => void; label?: string }) {
  const [saved, setSaved] = useState(false);

  const handleClick = () => {
    onClick();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <button
      onClick={handleClick}
      className="mt-2 h-10 rounded-[--radius-card] bg-foreground px-5 text-sm font-medium text-accent-foreground transition-all duration-[--duration-fast] hover:opacity-90 active:scale-[0.98]"
    >
      {saved ? "Saved ✓" : label}
    </button>
  );
}

// ─── Profile Tab ───────────────────────────────────────────────────

function ProfileTab({ userEmail }: { userEmail: string }) {
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");

  return (
    <>
      <SectionHeading>Profile</SectionHeading>
      <FieldGroup label="Email">
        <TextInput value={userEmail} onChange={() => {}} disabled />
      </FieldGroup>
      <FieldGroup label="Display name">
        <TextInput
          value={displayName}
          onChange={setDisplayName}
          placeholder="How you appear to others"
        />
      </FieldGroup>
      <FieldGroup label="Bio">
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="A short description about you"
          rows={3}
          className="w-full resize-none rounded-[--radius-card] border border-border bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground"
        />
      </FieldGroup>
      <SaveButton onClick={() => {}} />
    </>
  );
}

// ─── Achievements Tab ──────────────────────────────────────────────

const ACHIEVEMENTS = [
  { name: "First Artifact", desc: "Add your first artifact to the grid", unlocked: true },
  { name: "Curator", desc: "Create 10 artifacts", unlocked: false },
  { name: "Collector", desc: "Create 5 collections", unlocked: false },
  { name: "Organizer", desc: "Resize an artifact", unlocked: true },
  { name: "Archivist", desc: "Reach 50 artifacts", unlocked: false },
  { name: "Minimalist", desc: "Keep all artifacts at 1×1 size", unlocked: false },
];

function AchievementsTab() {
  return (
    <>
      <SectionHeading>Achievements</SectionHeading>
      <p className="mb-6 text-sm text-muted-foreground">
        Track your progress as you curate your archive.
      </p>
      <div className="flex flex-col gap-3">
        {ACHIEVEMENTS.map((a) => (
          <div
            key={a.name}
            className={cn(
              "flex items-center gap-4 rounded-[--radius-card] border border-border p-4",
              a.unlocked ? "bg-background" : "opacity-50",
            )}
          >
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm",
                a.unlocked
                  ? "bg-foreground text-accent-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {a.unlocked ? "★" : "○"}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">{a.name}</p>
              <p className="text-xs text-muted-foreground">{a.desc}</p>
            </div>
            {a.unlocked && (
              <span className="text-xs font-medium text-muted-foreground">Unlocked</span>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Appearance Tab ────────────────────────────────────────────────

type ThemeOption = "light" | "dark" | "system";

function AppearanceTab() {
  const [theme, setTheme] = useState<ThemeOption>(() => {
    return (localStorage.getItem("allgrid-theme") as ThemeOption) || "light";
  });
  const [gridDensity, setGridDensity] = useState<"compact" | "comfortable" | "spacious">(() => {
    return (localStorage.getItem("allgrid-density") as any) || "comfortable";
  });
  const [showLabels, setShowLabels] = useState(true);
  const [animateTransitions, setAnimateTransitions] = useState(true);

  useEffect(() => {
    localStorage.setItem("allgrid-theme", theme);
    document.documentElement.classList.remove("light", "dark");
    if (theme === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.add(prefersDark ? "dark" : "light");
    } else {
      document.documentElement.classList.add(theme);
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("allgrid-density", gridDensity);
    const root = document.documentElement;
    const values = { compact: "8px", comfortable: "12px", spacious: "20px" };
    root.style.setProperty("--grid-gap", values[gridDensity]);
  }, [gridDensity]);

  return (
    <>
      <SectionHeading>Appearance</SectionHeading>

      {/* Theme */}
      <FieldGroup label="Theme">
        <div className="flex gap-3">
          {(["light", "dark", "system"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={cn(
                "flex-1 rounded-[--radius-card] border px-4 py-2.5 text-sm font-medium capitalize transition-all duration-[--duration-fast]",
                theme === t
                  ? "border-foreground bg-foreground text-accent-foreground"
                  : "border-border text-muted-foreground hover:border-foreground/30",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </FieldGroup>

      {/* Grid density */}
      <FieldGroup label="Grid density">
        <div className="flex gap-3">
          {(["compact", "comfortable", "spacious"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setGridDensity(d)}
              className={cn(
                "flex-1 rounded-[--radius-card] border px-4 py-2.5 text-sm font-medium capitalize transition-all duration-[--duration-fast]",
                gridDensity === d
                  ? "border-foreground bg-foreground text-accent-foreground"
                  : "border-border text-muted-foreground hover:border-foreground/30",
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </FieldGroup>

      <Toggle
        checked={showLabels}
        onChange={setShowLabels}
        label="Show artifact labels"
        description="Display title and description overlay on hover"
      />
      <Toggle
        checked={animateTransitions}
        onChange={setAnimateTransitions}
        label="Animate transitions"
        description="Smooth animations when dragging and resizing"
      />
    </>
  );
}

// ─── Notifications Tab ─────────────────────────────────────────────

function NotificationsTab() {
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [achievementAlerts, setAchievementAlerts] = useState(true);

  return (
    <>
      <SectionHeading>Notifications</SectionHeading>
      <p className="mb-4 text-sm text-muted-foreground">
        Choose what updates you want to receive.
      </p>
      <div className="flex flex-col divide-y divide-border">
        <Toggle
          checked={emailNotifs}
          onChange={setEmailNotifs}
          label="Email notifications"
          description="Receive email when important events occur"
        />
        <Toggle
          checked={weeklyDigest}
          onChange={setWeeklyDigest}
          label="Weekly digest"
          description="A summary of your archive activity each week"
        />
        <Toggle
          checked={achievementAlerts}
          onChange={setAchievementAlerts}
          label="Achievement alerts"
          description="Get notified when you unlock new achievements"
        />
      </div>
      <SaveButton onClick={() => {}} />
    </>
  );
}

// ─── Security Tab ──────────────────────────────────────────────────

function SecurityTab({ onLogout }: { onLogout: () => void }) {
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [error, setError] = useState("");

  const handleChangePw = () => {
    setError("");
    if (!currentPw || !newPw || !confirmPw) {
      setError("All fields are required.");
      return;
    }
    if (newPw.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPw !== confirmPw) {
      setError("Passwords do not match.");
      return;
    }
    // Stub — would call Firebase reauthenticate + updatePassword
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
  };

  return (
    <>
      <SectionHeading>Security</SectionHeading>

      <p className="mb-6 text-sm text-muted-foreground">
        Manage your password and active sessions.
      </p>

      <h3 className="mb-3 text-sm font-semibold">Change password</h3>
      <div className="flex flex-col gap-3 mb-4">
        <TextInput
          value={currentPw}
          onChange={setCurrentPw}
          placeholder="Current password"
          type="password"
        />
        <TextInput
          value={newPw}
          onChange={setNewPw}
          placeholder="New password"
          type="password"
        />
        <TextInput
          value={confirmPw}
          onChange={setConfirmPw}
          placeholder="Confirm new password"
          type="password"
        />
      </div>
      {error && (
        <p className="mb-3 text-sm text-destructive">{error}</p>
      )}
      <SaveButton onClick={handleChangePw} label="Update password" />

      <div className="mt-10 border-t border-border pt-6">
        <h3 className="mb-2 text-sm font-semibold">Sessions</h3>
        <p className="mb-4 text-sm text-muted-foreground">
          Sign out of all devices by logging out below.
        </p>
        <button
          onClick={onLogout}
          className="h-10 rounded-[--radius-card] border border-destructive px-5 text-sm font-medium text-destructive transition-all duration-[--duration-fast] hover:bg-destructive hover:text-white active:scale-[0.98]"
        >
          Log out everywhere
        </button>
      </div>
    </>
  );
}

// ─── Help Tab ──────────────────────────────────────────────────────

const FAQ = [
  {
    q: "How do I add an artifact?",
    a: "Click the + button in the sidebar or press the \"New Artifact\" button when the sidebar is expanded.",
  },
  {
    q: "How do I resize an artifact?",
    a: "Hover over an artifact and click the resize handle in the bottom-right corner. Choose a preset size from the popover.",
  },
  {
    q: "How do I create a collection?",
    a: "Open the sidebar and click the + button next to \"Collections\". Give your collection a name.",
  },
  {
    q: "How do I reorder artifacts?",
    a: "Drag and drop artifacts on the grid. They will automatically reflow to fill available space.",
  },
  {
    q: "Can I delete an artifact?",
    a: "Hover over an artifact and click the × button in the top-right corner.",
  },
];

function HelpTab() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <>
      <SectionHeading>Help & FAQ</SectionHeading>
      <div className="flex flex-col divide-y divide-border">
        {FAQ.map((item, i) => (
          <div key={i} className="py-4">
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="flex w-full items-center justify-between text-left text-sm font-medium"
            >
              {item.q}
              <span className="ml-4 shrink-0 text-muted-foreground">
                {openIdx === i ? "−" : "+"}
              </span>
            </button>
            {openIdx === i && (
              <p className="mt-2 text-sm text-muted-foreground">{item.a}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-[--radius-card] border border-border p-5">
        <h3 className="mb-1 text-sm font-semibold">Need more help?</h3>
        <p className="mb-4 text-sm text-muted-foreground">
          Reach out and we'll get back to you as soon as possible.
        </p>
        <a
          href="mailto:support@allgrid.app"
          className="inline-flex h-10 items-center rounded-[--radius-card] border border-border px-5 text-sm font-medium transition-all duration-[--duration-fast] hover:bg-muted"
        >
          Contact support
        </a>
      </div>
    </>
  );
}

// ─── Advanced Tab ──────────────────────────────────────────────────

function AdvancedTab() {
  const [gridColumns, setGridColumns] = useState("12");
  const [cellSize, setCellSize] = useState("120");
  const [exportMsg, setExportMsg] = useState("");

  const applyGridSettings = () => {
    const cols = parseInt(gridColumns, 10);
    const size = parseInt(cellSize, 10);
    if (!isNaN(cols) && cols >= 4 && cols <= 24) {
      document.documentElement.style.setProperty("--grid-columns", String(cols));
    }
    if (!isNaN(size) && size >= 60 && size <= 300) {
      document.documentElement.style.setProperty("--grid-cell-size", `${size}px`);
    }
  };

  const handleExport = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      artifacts: "[]",
      collections: "[]",
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "allgrid-export.json";
    a.click();
    URL.revokeObjectURL(url);
    setExportMsg("Exported!");
    setTimeout(() => setExportMsg(""), 2000);
  };

  const handleClearLocal = () => {
    localStorage.clear();
    setExportMsg("Local storage cleared.");
    setTimeout(() => setExportMsg(""), 2000);
  };

  return (
    <>
      <SectionHeading>Advanced</SectionHeading>

      <h3 className="mb-3 text-sm font-semibold">Grid configuration</h3>
      <div className="mb-4 flex gap-4">
        <FieldGroup label="Columns">
          <TextInput
            value={gridColumns}
            onChange={setGridColumns}
            placeholder="4–24"
          />
        </FieldGroup>
        <FieldGroup label="Cell size (px)">
          <TextInput
            value={cellSize}
            onChange={setCellSize}
            placeholder="60–300"
          />
        </FieldGroup>
      </div>
      <SaveButton onClick={applyGridSettings} label="Apply grid settings" />

      <div className="mt-10 border-t border-border pt-6">
        <h3 className="mb-3 text-sm font-semibold">Data</h3>
        <div className="flex gap-3">
          <button
            onClick={handleExport}
            className="h-10 rounded-[--radius-card] border border-border px-5 text-sm font-medium transition-all duration-[--duration-fast] hover:bg-muted active:scale-[0.98]"
          >
            Export data
          </button>
          <button
            onClick={handleClearLocal}
            className="h-10 rounded-[--radius-card] border border-destructive px-5 text-sm font-medium text-destructive transition-all duration-[--duration-fast] hover:bg-destructive hover:text-white active:scale-[0.98]"
          >
            Clear local storage
          </button>
        </div>
        {exportMsg && (
          <p className="mt-3 text-sm text-muted-foreground">{exportMsg}</p>
        )}
      </div>
    </>
  );
}
