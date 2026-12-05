"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronsLeft, Download, GraduationCap, Keyboard, LogOut, Menu, Search, Settings } from "lucide-react";
import { NAV } from "@/components/nav";
import { useStore } from "@/lib/store";
import { APP_NAME } from "@/lib/constants";
import { cn, IconButton, Modal } from "@/components/ui/primitives";
import { useLearningMode } from "@/components/ui/help";
import { SettingsModal } from "@/components/settings-modal";
import { CommandPalette } from "@/components/command-palette";
import { createClient } from "@/lib/supabase/client";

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

  const fullName = store.profile?.display_name?.trim() || "";
  const name = fullName.split(" ")[0] || "My";
  const signOut = async () => {
    await createClient().auth.signOut();
    window.location.href = "/";
  };

  const sidebar = (
    <nav className="flex h-full w-60 flex-col bg-sidebar/80 text-[14px] backdrop-blur" aria-label="Main">
      <div className="relative px-2 pt-2">
        <button onClick={() => setMenu((m) => !m)} className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-hover" aria-haspopup="menu" aria-expanded={menu}>
          {store.profile?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={store.profile.avatar_url} alt="" className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lilac text-[12px] font-bold text-accent">{name[0]}</span>
          )}
          <span className="flex-1 truncate font-bold">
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
            <div role="menu" className="absolute left-2 right-2 top-12 z-30 rounded-xl bg-bg py-1.5 shadow-pop animate-fade-in">
              {fullName && <div className="truncate px-3 py-1.5 text-xs font-semibold text-muted">{fullName}</div>}
              <MenuItem icon={<Settings className="h-4 w-4" />} onClick={() => { setMenu(false); setSettings(true); }}>Settings</MenuItem>
              <MenuItem icon={<Keyboard className="h-4 w-4" />} onClick={() => { setMenu(false); setHelp(true); }}>Keyboard shortcuts</MenuItem>
              <div className="my-1 h-px bg-[var(--line)]" />
              <MenuItem icon={<LogOut className="h-4 w-4" />} onClick={signOut}>Sign out</MenuItem>
            </div>
          </>
        )}
      </div>

      <div className="px-2 pt-1">
        <button onClick={() => setPalette(true)} className="mb-1 flex w-full items-center gap-2 rounded-xl bg-card/70 px-3 py-1.5 text-muted shadow-[inset_0_0_0_1px_var(--line)] hover:bg-hover">
          <Search className="h-4 w-4" /> <span className="flex-1 text-left">Search</span>
          <kbd className="text-[11px] text-faint">⌘K</kbd>
        </button>
        {NAV.map((n) => {
          const active = pathname === n.href;
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cn("my-0.5 flex items-center gap-2.5 rounded-xl px-3 py-1.5 font-semibold text-muted transition-colors hover:bg-hover", active && "bg-accent/15 text-accent")}
            >
              <n.icon className="h-[18px] w-[18px]" strokeWidth={2} /> {n.label}
            </Link>
          );
        })}
      </div>

      <div className="flex-1" />

      <div className="px-2 pb-2">
        <a
          href="/export"
          target="_blank"
          rel="noopener"
          className="flex items-center gap-2.5 rounded-xl bg-accent/10 px-3 py-2 font-semibold text-accent transition-colors hover:bg-accent/15"
          title="Life goals, wheel of life, vision board and daily rituals as one PDF"
        >
          <Download className="h-4 w-4" strokeWidth={2} /> Download my 2027
        </a>
      </div>

      <div className="border-t border-[var(--line)] px-2 py-2">
        <label
          className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-1.5 font-semibold text-muted hover:bg-hover"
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
        <header className="sticky top-0 z-20 flex h-12 items-center gap-1 bg-bg/60 px-3 backdrop-blur-md">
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
      <nav className="fixed inset-x-3 bottom-3 z-30 flex rounded-2xl bg-card/90 pb-[env(safe-area-inset-bottom)] shadow-pop backdrop-blur md:hidden" aria-label="Bottom">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-faint", pathname === n.href && "text-accent")}>
            <n.icon className="h-5 w-5" strokeWidth={1.75} />
            {n.short}
          </Link>
        ))}
      </nav>

      <SettingsModal open={settings} onClose={() => setSettings(false)} />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <Modal open={help} onClose={() => setHelp(false)} label="Keyboard shortcuts" className="max-w-sm">
        <div className="p-5">
          <h2 className="text-lg font-bold">Keyboard shortcuts</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            {[
              ["⌘/Ctrl K", "Search & commands"],
              ["⌘/Ctrl \\", "Toggle sidebar"],
              ["1 – 9", "Toggle today's rituals"],
              ["g then w", "Go to Wheel of life"],
              ["g then v", "Go to Vision board"],
              ["g then r", "Go to Daily rituals"],
              ["g then d", "Go to What I want"],
              ["?", "This help"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{v}</dt>
                <dd>
                  <kbd className="rounded-md bg-hover px-1.5 py-0.5 text-xs">{k}</kbd>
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
    <button role="menuitem" onClick={onClick} className="mx-1.5 flex w-[calc(100%-12px)] items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-hover">
      <span className="text-muted">{icon}</span> {children}
    </button>
  );
}

function Breadcrumb() {
  const pathname = usePathname() ?? "";
  const parts: { label: string; href?: string }[] = [{ label: APP_NAME, href: "/wheel" }];
  const page = NAV.find((n) => pathname.startsWith(n.href));
  if (page) parts.push({ label: page.label, href: page.href });
  return (
    <div className="flex min-w-0 items-center gap-1 text-sm">
      {parts.map((p, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1">
          {i > 0 && <span className="text-faint">/</span>}
          {p.href && i < parts.length - 1 ? (
            <Link href={p.href} className="truncate rounded-full px-2 py-0.5 text-muted hover:bg-hover">
              {p.label}
            </Link>
          ) : (
            <span className="truncate px-2 py-0.5 font-semibold">{p.label}</span>
          )}
        </span>
      ))}
    </div>
  );
}

/** Centered page column with an optional cover and a big icon. */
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
        <div className={cn(cover ? "-mt-9" : "pt-8 md:pt-14")}>
          {icon && <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-card text-[48px] leading-none shadow-soft md:h-24 md:w-24 md:text-[56px]">{icon}</div>}
          <h1 className="mt-4 text-[32px] font-extrabold leading-tight tracking-tight md:text-[40px]">{title}</h1>
          {properties && <div className="mt-3">{properties}</div>}
        </div>
        <div className="pb-16 pt-4">{children}</div>
      </div>
    </div>
  );
}
