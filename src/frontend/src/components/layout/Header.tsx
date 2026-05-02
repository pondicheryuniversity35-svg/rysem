import { createActor } from "@/backend";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import { useActor } from "@caffeineai/core-infrastructure";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Keyboard, LogIn, LogOut, Menu } from "lucide-react";
import { useEffect } from "react";

/** Truncate a principal string for display: first 5 + … + last 3 chars */
function truncatePrincipal(principal: string): string {
  if (principal.length <= 12) return principal;
  return `${principal.slice(0, 5)}…${principal.slice(-3)}`;
}

export function Header() {
  const { t } = useTranslation();
  const {
    workspaceName,
    setShortcutsPanelOpen,
    toggleSidebar,
    language,
    setLanguage,
  } = useAppStore();
  const {
    identity,
    login,
    clear,
    isAuthenticated,
    isLoggingIn,
    isInitializing,
  } = useInternetIdentity();
  const { actor } = useActor(createActor);

  // Sync language preference from backend after login
  useEffect(() => {
    if (!isAuthenticated || !actor) return;
    actor
      .getLanguage()
      .then((lang) => {
        if (lang && lang !== language) {
          setLanguage(lang as Parameters<typeof setLanguage>[0]);
        }
      })
      .catch(() => {
        /* silent — unauthenticated calls return anon language */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, actor, language, setLanguage]);

  const principalText = identity
    ? truncatePrincipal(identity.getPrincipal().toText())
    : null;

  return (
    <header
      className="h-14 flex items-center gap-4 px-5 border-b border-border/40 bg-card/60 backdrop-blur-xl flex-shrink-0"
      data-ocid="header"
    >
      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={toggleSidebar}
        className="lg:hidden text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Toggle menu"
        data-ocid="header.menu.toggle"
      >
        <Menu className="w-5 h-5" />
      </button>

      <div className="flex-1 min-w-0">
        <h1 className="text-sm font-medium text-foreground truncate">
          {workspaceName}
        </h1>
      </div>

      {/* Auth section */}
      {isAuthenticated && principalText ? (
        <div
          className="flex items-center gap-2 glass-sm rounded-full px-3 py-1.5"
          data-ocid="header.user_pill"
        >
          {/* Online indicator dot */}
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)] shadow-[0_0_6px_var(--color-success)] flex-shrink-0"
            aria-hidden="true"
          />
          <span
            className="text-xs text-foreground/80 font-mono leading-none hidden sm:inline"
            title={identity?.getPrincipal().toText()}
          >
            {principalText}
          </span>
          <button
            type="button"
            onClick={clear}
            className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors ml-1"
            aria-label="Logout"
            data-ocid="header.logout_button"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-xs">Logout</span>
          </button>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          onClick={login}
          disabled={isLoggingIn || isInitializing}
          className="gap-1.5 glass-sm rounded-full border-0 text-muted-foreground hover:text-foreground hover:bg-primary/10 transition-smooth"
          data-ocid="header.login_button"
          aria-label="Login with Internet Identity"
        >
          <LogIn className="w-4 h-4" />
          <span className="hidden sm:inline text-xs">
            {isLoggingIn ? "Connecting…" : "Login"}
          </span>
        </Button>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShortcutsPanelOpen(true)}
        className="text-muted-foreground hover:text-foreground gap-1.5"
        data-ocid="header.shortcuts.open_modal_button"
        aria-label={t("shortcuts.title")}
      >
        <Keyboard className="w-4 h-4" />
        <span className="hidden sm:inline text-xs">?</span>
      </Button>
    </header>
  );
}
