"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BarChart3, CalendarDays, ChevronDown, ChevronsLeft, GraduationCap, Keyboard, LogOut, Menu, NotebookPen, Plus, Search, Settings, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { APP_NAME, MAX_GOALS } from "@/lib/constants";
import { cn, IconButton, Modal, Skeleton } from "@/components/ui/primitives";
import { useLearningMode } from "@/components/ui/help";
import { SettingsModal } from "@/components/settings-modal";
import { CommandPalette } from "@/components/command-palette";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/today", label: "Today", icon: CalendarDays, key: "t" },
  { href: "/goals", label: "Goals", icon: Target, key: "g" },
  { href: "/progress", label: "Progress", icon: BarChart3, key: "p" },
  { href: "/review", label: "Weekly review", icon: NotebookPen, key: "r" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const store = useStore();
  const learning = useLearningMode();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [settings, setSettings] = useState(false);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("sidebar-collapsed") === "1");
    } catch {}
  }, []);

  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem("sidebar-collapsed", c ? "0" : "1");
      } catch {}
      return !c;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("serif-pages", !!store.profile?.serif);
  }, [store.profile?.serif]);

  // Global shortcuts: ⌘K, ⌘\, g + t/g/p/r, ?
  useEffect(() => {
    let gPressed = 0;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.closest("input, textarea, select, [contenteditable=true]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "?") {
        setHelp(true);
        return;
      }
      if (e.key === "g") {
        gPressed = Date.now();
        return;
      }
      if (Date.now() - gPressed < 1000) {
        const item = NAV.find((n) => n.key === e.key);
        if (item) {
          router.push(item.href);
          gPressed = 0;
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, toggleSidebar]);

  useEffect(() => setDrawer(false), [pathname]);

  const name = store.profile?.display_name?.split(" ")[0] ?? "My";
  const goals = store.goals.filter((g) => g.status !== "archived");

  const signOut = async () => {
    await createClient().auth.signOut();
    window.location.href = "/";
  };

  const sidebar = (
    <nav className="flex h-full w-60 flex-col bg-sidebar text-[14px]" aria-label="Main">
      <div className="relative px-2 pt-2">
        <button onClick={() => setMenu((m) => !m)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-hover" aria-haspopup="menu" aria-expanded={menu}>
          {store.profile?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={store.profile.avatar_url} alt="" className="h-5 w-5 rounded" referrerPolicy="no-referrer" />
          ) : (
            <span className="flex h-5 w-5 items-center justify-center rounded bg-pressed text-[11px] font-medium">{name[0]}</span>
          )}
          <span className="flex-1 truncate font-medium">
            {name}&apos;s {APP_NAME}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-faint" />
        </button>
        <span className="absolute right-3 top-3 hidden md:block">
          <IconButton label="Collapse sidebar (⌘\)" onClick={toggleSidebar} className="h-6 w-6">
            <ChevronsLeft className="h-4 w-4" />
          </IconButton>
        </span>
        {menu && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
            <div role="menu" className="absolute left-2 right-2 top-11 z-30 rounded-md bg-bg py-1 shadow-pop animate-fade-in">
              <div className="truncate px-3 py-1.5 text-xs text-faint">{store.email}</div>
              <MenuItem icon={<Settings className="h-4 w-4" />} onClick={() => { setMenu(false); setSettings(true); }}>Settings</MenuItem>
              <MenuItem icon={<Keyboard className="h-4 w-4" />} onClick={() => { setMenu(false); setHelp(true); }}>Keyboard shortcuts</MenuItem>
              <div className="my-1 h-px bg-[var(--line)]" />
              <MenuItem icon={<LogOut className="h-4 w-4" />} onClick={signOut}>Sign out</MenuItem>
            </div>
          </>
        )}
      </div>

      <div className="px-2 pt-1">
        <button onClick={() => setPalette(true)} className="flex w-full items-center gap-2 rounded px-2 py-1 text-muted hover:bg-hover">
          <Search className="h-4 w-4" /> <span className="flex-1 text-left">Search</span>
          <kbd className="text-[11px] text-faint">⌘K</kbd>
        </button>
        {NAV.map((n) => {
          const active = pathname === n.href || (n.href === "/goals" && pathname === "/goals");
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cn("flex items-center gap-2 rounded px-2 py-1 text-muted hover:bg-hover", active && "bg-pressed font-medium text-fg")}
            >
              <n.icon className="h-4 w-4" strokeWidth={1.75} /> {n.label}
            </Link>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-between px-4 pb-1 text-xs font-medium text-faint">
        <span>Goals</span>
        {store.activeGoals.length < MAX_GOALS && (
          <Link href="/goals/new" aria-label="New goal" className="rounded p-0.5 hover:bg-hover">
            <Plus className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-4">
        {store.loading ? (
          <div className="space-y-2 px-2 pt-1">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-28" />
          </div>
        ) : goals.length === 0 ? (
          <p className="px-2 py-1 text-[13px] italic text-faint">No goals yet</p>
        ) : (
          goals.map((g) => (
            <Link
              key={g.id}
              href={`/goals/${g.id}`}
              className={cn("flex items-center gap-2 rounded px-2 py-1 text-muted hover:bg-hover", pathname?.startsWith(`/goals/${g.id}`) && "bg-pressed text-fg")}
            >
              <span className="text-[15px]">{g.icon}</span>
              <span className={cn("truncate", g.status === "achieved" && "line-through decoration-faint")}>{g.title || "Untitled"}</span>
            </Link>
          ))
        )}
      </div>

      <div className="border-t border-[var(--line)] px-2 py-2">
        <label
          className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-muted hover:bg-hover"
          title="Show explanations on every page"
        >
          <GraduationCap className="h-4 w-4" strokeWidth={1.75} />
          <span className="flex-1">Learning mode</span>
          <input
            type="checkbox"
            checked={learning}
            onChange={(e) => store.updateProfile({ learning_mode: e.target.checked })}
            className="h-4 w-4 cursor-pointer accent-[rgb(var(--accent))]"
          />
        </label>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* desktop sidebar */}
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 border-r border-[var(--line)] transition-[margin] duration-200 md:block", collapsed && "-ml-60")}>{sidebar}</aside>

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setDrawer(false)}>
          <div className="absolute inset-0 bg-black/30 animate-fade-in" />
          <div className="absolute inset-y-0 left-0 shadow-pop animate-slide-in-right" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-11 items-center gap-1 bg-bg/90 px-3 backdrop-blur">
          <IconButton label="Open menu" className="md:hidden" onClick={() => setDrawer(true)}>
            <Menu className="h-4 w-4" />
          </IconButton>
          {collapsed && (
            <IconButton label="Expand sidebar (⌘\)" className="hidden md:inline-flex" onClick={toggleSidebar}>
              <Menu className="h-4 w-4" />
            </IconButton>
          )}
          <Breadcrumb />
        </header>
        <main className="page-content flex-1 pb-24 md:pb-10">{children}</main>
      </div>

      {/* mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[var(--line)] bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Bottom">
        {NAV.slice(0, 3).map((n) => (
          <Link key={n.href} href={n.href} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] text-faint", pathname === n.href && "text-fg")}>
            <n.icon className="h-5 w-5" strokeWidth={1.75} />
            {n.label}
          </Link>
        ))}
      </nav>

      <SettingsModal open={settings} onClose={() => setSettings(false)} />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <Modal open={help} onClose={() => setHelp(false)} label="Keyboard shortcuts" className="max-w-sm">
        <div className="p-5">
          <h2 className="text-lg font-semibold">Keyboard shortcuts</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            {[
              ["⌘/Ctrl K", "Search & commands"],
              ["⌘/Ctrl \\", "Toggle sidebar"],
              ["1 – 9", "Toggle today's rituals"],
              ["g then t", "Go to Today"],
              ["g then g", "Go to Goals"],
              ["g then p", "Go to Progress"],
              ["g then r", "Go to Weekly review"],
              ["?", "This help"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{v}</dt>
                <dd>
                  <kbd className="rounded bg-hover px-1.5 py-0.5 text-xs">{k}</kbd>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Modal>
    </div>
  );
}

function MenuItem({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button role="menuitem" onClick={onClick} className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-hover">
      <span className="text-muted">{icon}</span> {children}
    </button>
  );
}

function Breadcrumb() {
  const pathname = usePathname() ?? "";
  const { goals, drafts } = useStore();
  const parts: { label: string; href?: string }[] = [{ label: APP_NAME, href: "/today" }];
  const seg = pathname.split("/").filter(Boolean);
  const titles: Record<string, string> = { today: "Today", goals: "Goals", progress: "Progress", review: "Weekly review" };
  if (seg[0]) parts.push({ label: titles[seg[0]] ?? seg[0], href: `/${seg[0]}` });
  if (seg[0] === "goals" && seg[1]) {
    if (seg[1] === "new") parts.push({ label: "New goal" });
    else {
      const g = [...goals, ...drafts].find((x) => x.id === seg[1]);
      parts.push({ label: g ? `${g.icon} ${g.title || "Untitled"}` : "…", href: `/goals/${seg[1]}` });
      if (seg[2] === "sharpen") parts.push({ label: "Re-sharpen" });
    }
  }
  return (
    <div className="flex min-w-0 items-center gap-1 text-sm">
      {parts.map((p, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1">
          {i > 0 && <span className="text-faint">/</span>}
          {p.href && i < parts.length - 1 ? (
            <Link href={p.href} className="truncate rounded px-1 py-0.5 text-muted hover:bg-hover">
              {p.label}
            </Link>
          ) : (
            <span className="truncate px-1 py-0.5">{p.label}</span>
          )}
        </span>
      ))}
    </div>
  );
}

/** Centered page column with optional cover + big icon, Notion-style. */
export function Page({
  icon,
  title,
  cover,
  wide = false,
  children,
  properties,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  cover?: string;
  wide?: boolean;
  children: React.ReactNode;
  properties?: React.ReactNode;
}) {
  return (
    <div>
      {cover && <div className="h-[120px] w-full md:h-[160px]" style={{ background: cover }} />}
      <div className={cn("mx-auto w-full px-6 md:px-24", wide ? "max-w-[1200px]" : "max-w-[900px]")}>
        <div className={cn(cover ? "-mt-9" : "pt-12 md:pt-20")}>
          {icon && <div className="text-[64px] leading-none md:text-[72px]">{icon}</div>}
          <h1 className="mt-3 text-[32px] font-bold leading-tight tracking-tight md:text-[40px]">{title}</h1>
          {properties && <div className="mt-3">{properties}</div>}
        </div>
        <div className="pb-16 pt-4">{children}</div>
      </div>
    </div>
  );
}
