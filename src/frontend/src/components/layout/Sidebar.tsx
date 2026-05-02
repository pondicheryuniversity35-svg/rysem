import { ExportPresetsModal } from "@/components/common/ExportPresetsModal";
import { WorkspaceSwitcher } from "@/components/common/WorkspaceSwitcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { FileCategory } from "@/types";
import type { Language } from "@/types";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Archive,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Database,
  Download,
  FileText,
  Globe,
  HardDrive,
  Home,
  Image,
  Moon,
  Music,
  Settings2,
  Sun,
  Tag,
  Video,
  Wrench,
} from "lucide-react";
import { useState } from "react";

const NAV_ITEMS: {
  key: string;
  path: string;
  icon: React.FC<{ className?: string }>;
  category?: FileCategory;
}[] = [
  { key: "nav.home", path: "/", icon: Home },
  { key: "nav.images", path: "/images", icon: Image, category: "images" },
  {
    key: "nav.documents",
    path: "/documents",
    icon: FileText,
    category: "documents",
  },
  { key: "nav.data", path: "/data", icon: Database, category: "data" },
  { key: "nav.audio", path: "/audio", icon: Music, category: "audio" },
  { key: "nav.video", path: "/video", icon: Video, category: "video" },
  {
    key: "nav.archives",
    path: "/archives",
    icon: Archive,
    category: "archives",
  },
  { key: "nav.code", path: "/code", icon: Code2, category: "code" },
];

const PRO_TOOLS: {
  label: string;
  path: string;
  icon: React.FC<{ className?: string }>;
  ocid: string;
}[] = [
  {
    label: "Batch Rename",
    path: "/tools/batch-rename",
    icon: Tag,
    ocid: "batch-rename",
  },
  {
    label: "File Analyzer",
    path: "/tools/size-analyzer",
    icon: HardDrive,
    ocid: "size-analyzer",
  },
  {
    label: "Duplicates",
    path: "/tools/duplicates",
    icon: Copy,
    ocid: "duplicates",
  },
];

const LANGUAGES: { code: Language; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇺🇸" },
  { code: "hi", label: "हिन्दी", flag: "🇮🇳" },
  { code: "ta", label: "தமிழ்", flag: "🇮🇳" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
];

export function Sidebar() {
  const { t } = useTranslation();
  const { canInstall, triggerInstall } = useInstallPrompt();
  const {
    sidebarCollapsed,
    toggleSidebar,
    theme,
    setTheme,
    setLanguage,
    language,
  } = useAppStore();
  const location = useLocation();
  const [proExpanded, setProExpanded] = useState(() =>
    PRO_TOOLS.some((pt) => location.pathname.startsWith(pt.path)),
  );
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  return (
    <>
      <aside
        className={cn(
          "flex flex-col h-full border-r border-border/50 transition-all duration-300",
          "bg-card/80 backdrop-blur-xl",
          sidebarCollapsed ? "w-16" : "w-60",
        )}
        data-ocid="sidebar"
      >
        {/* Logo */}
        <div
          className={cn(
            "flex items-center gap-3 px-4 py-5 border-b border-border/40",
            sidebarCollapsed && "justify-center px-0",
          )}
        >
          <div className="w-8 h-8 rounded-lg bg-primary/80 flex items-center justify-center flex-shrink-0 shadow-glass">
            <span className="text-primary-foreground font-display font-bold text-sm">
              R
            </span>
          </div>
          {!sidebarCollapsed && (
            <span className="font-display font-bold text-lg text-foreground tracking-tight">
              Rysem
            </span>
          )}
        </div>

        {/* Nav */}
        <nav
          className="flex-1 py-3 overflow-y-auto scrollbar-none"
          data-ocid="sidebar.nav"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path !== "/" && location.pathname.startsWith(item.path));
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                data-ocid={`sidebar.nav.${item.path === "/" ? "home" : item.category}.link`}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 mx-2 my-0.5 rounded-lg transition-smooth text-sm font-medium group",
                  sidebarCollapsed &&
                    "justify-center px-0 mx-0 rounded-none px-4",
                  isActive
                    ? "bg-primary/15 text-primary border border-primary/25"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5",
                )}
              >
                <Icon
                  className={cn(
                    "w-4.5 h-4.5 flex-shrink-0",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-foreground",
                  )}
                />
                {!sidebarCollapsed && (
                  <span className="truncate">{t(item.key)}</span>
                )}
                {!sidebarCollapsed && isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                )}
              </Link>
            );
          })}

          {/* Pro Tools collapsible */}
          <div className="mx-2 mt-2">
            {!sidebarCollapsed ? (
              <>
                <button
                  type="button"
                  onClick={() => setProExpanded((e) => !e)}
                  className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-smooth text-xs font-semibold uppercase tracking-wider"
                  data-ocid="sidebar.pro-tools.toggle"
                >
                  <Wrench className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="flex-1 text-left">Pro Tools</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      proExpanded && "rotate-180",
                    )}
                  />
                </button>
                {proExpanded && (
                  <div className="mt-0.5 space-y-0.5">
                    {PRO_TOOLS.map((pt) => {
                      const isActive = location.pathname === pt.path;
                      const Icon = pt.icon;
                      return (
                        <Link
                          key={pt.path}
                          to={pt.path}
                          data-ocid={`sidebar.nav.${pt.ocid}.link`}
                          className={cn(
                            "flex items-center gap-3 pl-8 pr-4 py-2 rounded-lg transition-smooth text-sm font-medium group",
                            isActive
                              ? "bg-primary/15 text-primary border border-primary/25"
                              : "text-muted-foreground hover:text-foreground hover:bg-white/5",
                          )}
                        >
                          <Icon
                            className={cn(
                              "w-4 h-4 flex-shrink-0",
                              isActive
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-foreground",
                            )}
                          />
                          <span className="truncate">{pt.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              // Collapsed: show icons only
              PRO_TOOLS.map((pt) => {
                const isActive = location.pathname === pt.path;
                const Icon = pt.icon;
                return (
                  <Link
                    key={pt.path}
                    to={pt.path}
                    data-ocid={`sidebar.nav.${pt.ocid}.link`}
                    className={cn(
                      "flex justify-center px-4 py-2.5 transition-smooth",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    aria-label={pt.label}
                  >
                    <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                  </Link>
                );
              })
            )}
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t border-border/40 p-3 space-y-1">
          {/* Workspace switcher */}
          <button
            type="button"
            onClick={() => setWorkspaceOpen(true)}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-smooth text-xs",
              sidebarCollapsed && "justify-center",
            )}
            data-ocid="sidebar.workspace.open_modal_button"
            aria-label="Switch workspace"
          >
            <Briefcase className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && (
              <span className="truncate flex-1 text-left">Workspaces</span>
            )}
          </button>

          {/* Export presets */}
          <button
            type="button"
            onClick={() => setPresetsOpen(true)}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-smooth text-xs",
              sidebarCollapsed && "justify-center",
            )}
            data-ocid="sidebar.presets.open_modal_button"
            aria-label="Export presets"
          >
            <Settings2 className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && (
              <span className="truncate flex-1 text-left">Export Presets</span>
            )}
          </button>

          {/* Language */}
          {!sidebarCollapsed && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-smooth text-xs"
                data-ocid="sidebar.language.select"
              >
                <Globe className="w-4 h-4 flex-shrink-0" />
                <span>
                  {(() => {
                    const found = LANGUAGES.find((l) => l.code === language);
                    return found
                      ? `${found.flag} ${found.label}`
                      : "🇺🇸 English";
                  })()}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                className="glass border-white/20"
              >
                {LANGUAGES.map((lang) => (
                  <DropdownMenuItem
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={cn(
                      "text-sm gap-2",
                      language === lang.code && "text-primary",
                    )}
                    data-ocid={`sidebar.language.${lang.code}`}
                  >
                    <span>{lang.flag}</span>
                    {lang.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Theme toggle */}
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-smooth text-xs",
              sidebarCollapsed && "justify-center",
            )}
            data-ocid="sidebar.theme.toggle"
            aria-label={
              theme === "dark"
                ? t("settings.lightMode")
                : t("settings.darkMode")
            }
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
            {!sidebarCollapsed && (
              <span>
                {theme === "dark"
                  ? t("settings.lightMode")
                  : t("settings.darkMode")}
              </span>
            )}
          </button>

          {/* Install App button */}
          {canInstall && !sidebarCollapsed && (
            <button
              type="button"
              onClick={triggerInstall}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-primary hover:bg-primary/10 transition-smooth border border-primary/20"
              data-ocid="sidebar.install.button"
            >
              <Download className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{t("status.installApp")}</span>
            </button>
          )}

          {/* Collapse toggle */}
          <button
            type="button"
            onClick={toggleSidebar}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-smooth",
              sidebarCollapsed && "justify-center",
            )}
            data-ocid="sidebar.collapse.toggle"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>

      <ExportPresetsModal open={presetsOpen} onOpenChange={setPresetsOpen} />
      <WorkspaceSwitcher open={workspaceOpen} onOpenChange={setWorkspaceOpen} />
    </>
  );
}
