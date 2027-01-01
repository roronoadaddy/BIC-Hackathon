"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon, { BrandMark } from "../ui/icon";
import { Avatar, Brand, Button, card, link } from "../ui/primitives";
import { usePortal } from "../providers/portal-store";
import { initialsOf } from "../../lib/utils";
import { findNavItem } from "../../constants/navigation";

function WorkspaceState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
      <div className="flex items-center gap-2.5 text-muted">
        <BrandMark size={28} />
        <span className="font-extrabold">MediBridge</span>
      </div>
      <p className="mt-4 font-bold">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button kind="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export default function AppShell({ section, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    status,
    loadError,
    reload,
    me,
    isDoctor,
    appointments,
    error,
    setError,
    onlineNow,
    simulateOffline,
    goOfflineToggle,
    notice,
    dayLabel,
    signOut,
  } = usePortal();
  const [notifications, setNotifications] = useState(false);
  const [accountMenu, setAccountMenu] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [unread, setUnread] = useState(true);
  const [profilePhoto, setProfilePhoto] = useState("");
  const main = useRef(null);
  const firstRender = useRef(true);

  const current = findNavItem(section, pathname);
  const title = current ? current.label : section.portal;
  const accountName = me?.full_name || "Your account";
  const helpHref =
    section.preferences.find((item) => item.icon === "help")?.href ?? "/patient/help";
  const personalizationHref =
    section.preferences.find((item) => item.icon === "spark")?.href ??
    (isDoctor ? "/doctor/personalization" : "/patient/personalization");
  const pendingRequests = appointments.filter((item) => item.status === "Pending").length;
  const next = appointments.filter((item) => item.status === "Confirmed")[0];
  const ready = status === "ready" && me;
  const storedProfilePhoto =
    profilePhoto ||
    (me?.id
      ? localStorage.getItem(`medibridge-profile-photo:${me.id}`) ?? ""
      : "");

  useEffect(() => {
    if (!me?.id) return;
    const loadPhoto = () =>
      setProfilePhoto(localStorage.getItem(`medibridge-profile-photo:${me.id}`) ?? "");
    window.addEventListener("medibridge-profile-photo", loadPhoto);
    return () => window.removeEventListener("medibridge-profile-photo", loadPhoto);
  }, [me?.id]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setNotifications(false);
    setAccountMenu(false);
    setCustomizeOpen(false);
    setError("");
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[224px] flex-col border-r border-line bg-white md:flex xl:w-[248px]">
        <div className="flex h-[73px] items-center border-b border-line px-6">
          <Brand />
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto px-4 pt-6">
          <p className="mb-2 px-3 text-xs font-extrabold tracking-[.14em] text-muted uppercase">
            Workspace
          </p>
          <nav aria-label={`${section.role} navigation`} className="grid gap-1">
            {section.items.map((item) => {
              const active = current?.href === item.href;
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-bold ${
                    active ? "bg-mist ring-1 ring-inset ring-[#bce9f9]" : "hover:bg-paper"
                  }`}
                  href={item.href}
                  key={item.href}
                >
                  <Icon
                    className={item.urgent ? "text-danger" : undefined}
                    name={item.icon}
                  />
                  {item.label}
                  {active && <span className="ml-auto size-1.5 rounded-full bg-[#167d9c]" />}
                </Link>
              );
            })}
          </nav>
          {section.preferences.length > 0 && (
            <div className="mt-6 border-t border-line pt-4">
              <p className="mb-2 px-3 text-xs font-extrabold tracking-[.14em] text-muted uppercase">
                Preferences
              </p>
              {section.preferences.map((item) => {
                const active = current?.href === item.href;
                return (
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-bold ${
                      active ? "bg-mist" : "hover:bg-paper"
                    }`}
                    href={item.href}
                    key={item.href}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
        <div className="relative border-t border-line px-4 py-4">
          <button
            aria-label={`${section.role} account settings`}
            aria-expanded={accountMenu}
            className="flex min-h-12 w-full items-center gap-2.5 rounded-xl px-1 text-left hover:bg-paper"
            onClick={() => {
              setNotifications(false);
              setAccountMenu((open) => !open);
            }}
            type="button"
          >
            <Avatar initials={initialsOf(accountName)} src={storedProfilePhoto || undefined} />
            <span className="min-w-0 flex-1 whitespace-normal">
              <span className="block break-words whitespace-normal font-extrabold leading-tight">{accountName}</span>
              <span className="block text-muted">{section.role} account</span>
            </span>
            <Icon name="down" size={16} />
          </button>
          {accountMenu && (
            <section
              aria-label="Account menu"
              className={`${card} absolute bottom-[68px] left-4 z-30 w-[216px] p-2 shadow-lg`}
            >
              <div className="mb-1 border-b border-line px-2 py-2">
                <p className="truncate font-extrabold">{accountName}</p>
                <p className="text-sm text-muted">{section.role} account</p>
              </div>
              <Link className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={personalizationHref}>
                <Icon name="user" size={18} /> Profile
              </Link>
              <button
                aria-expanded={customizeOpen}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left font-bold hover:bg-paper"
                onClick={() => setCustomizeOpen((open) => !open)}
                type="button"
              >
                <Icon name="settings" size={18} /> Customization
              </button>
              {customizeOpen && (
                <Link className="ml-7 flex min-h-9 items-center rounded-lg px-2 text-sm font-bold text-muted hover:bg-paper hover:text-ink" href={section.account.href}>
                  Personalize profile
                </Link>
              )}
              <Link className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={personalizationHref}>
                <Icon name="spark" size={18} /> Personalization
              </Link>
              <button
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left font-bold hover:bg-paper"
                onClick={() => {
                  goOfflineToggle();
                  setAccountMenu(false);
                }}
                type="button"
              >
                <Icon name="pulse" size={18} /> {simulateOffline ? "End offline demo" : "Simulate offline"}
              </button>
              <Link className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={helpHref}>
                <Icon name="help" size={18} /> Help & support
              </Link>
              <button
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left font-bold hover:bg-[#ffe2ec]"
                onClick={() => {
                  setAccountMenu(false);
                  signOut();
                  router.push("/");
                }}
                type="button"
              >
                <Icon name="logout" size={18} /> Log out
              </button>
            </section>
          )}
        </div>
      </aside>

      <div className="md:ml-[224px] xl:ml-[248px]">
        <header className="relative z-10 flex h-[73px] items-center justify-between gap-2 border-b border-line bg-white px-4 sm:px-6 xl:px-8">
          <div className="md:hidden">
            <Brand />
          </div>
          <div className="hidden items-center gap-2 font-bold md:flex">
            <span className="text-muted">{section.portal}</span>
            <Icon name="chevron" size={14} />
            <span>{title}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden items-center gap-2 font-semibold text-muted lg:flex">
              <Icon name="calendar" size={17} />
              {dayLabel(0, { weekday: "long", month: "short", day: "numeric" })}
            </span>
            <button
              aria-expanded={notifications}
              aria-label="Notifications"
              className={`${card} relative grid size-11 place-items-center hover:bg-paper`}
              onClick={() => {
                setNotifications(!notifications);
                setUnread(false);
              }}
              type="button"
            >
              <Icon name="bell" />
              {unread && ready && (
                <span className="absolute top-2 right-2 size-2 rounded-full bg-[#167d9c] ring-2 ring-white" />
              )}
            </button>
            <button
              aria-label={`${section.role} account settings`}
              aria-expanded={accountMenu}
              className="grid size-11 place-items-center rounded-full md:hidden"
              onClick={() => {
                setNotifications(false);
                setAccountMenu((open) => !open);
              }}
              type="button"
            >
              <Avatar initials={initialsOf(accountName)} src={storedProfilePhoto || undefined} />
            </button>
          </div>
          {notifications && (
            <section
              aria-label="Notifications panel"
              className={`${card} absolute top-[66px] right-4 z-20 w-[min(320px,calc(100%-2rem))] p-4 shadow-sm`}
            >
              <h2 className="font-extrabold">Notifications</h2>
              <p className="mt-2 text-muted">
                {isDoctor
                  ? `${pendingRequests} pending appointment ${pendingRequests === 1 ? "request" : "requests"}.`
                  : next
                    ? `Upcoming visit: ${dayLabel(next.day)} at ${next.time}.`
                    : "No upcoming visits."}
              </p>
              <Link
                className={link}
                href={isDoctor ? "/doctor/appointments" : "/patient/appointments"}
              >
                Open appointments <Icon name="arrow" size={16} />
              </Link>
            </section>
          )}
          {accountMenu && (
            <section
              aria-label="Account menu"
              className={`${card} absolute top-[66px] right-4 z-30 w-[min(280px,calc(100%-2rem))] p-2 shadow-lg md:hidden`}
            >
              <div className="mb-1 border-b border-line px-2 py-2">
                <p className="truncate font-extrabold">{accountName}</p>
                <p className="text-sm text-muted">{section.role} account</p>
              </div>
              <Link className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={section.account.href}>
                <Icon name="user" size={18} /> Profile
              </Link>
              <Link className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={section.account.href}>
                <Icon name="settings" size={18} /> Customization
              </Link>
              <Link className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={section.account.href}>
                <Icon name="spark" size={18} /> Personalization
              </Link>
              <button
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left font-bold hover:bg-paper"
                onClick={() => {
                  goOfflineToggle();
                  setAccountMenu(false);
                }}
                type="button"
              >
                <Icon name="pulse" size={18} /> {simulateOffline ? "End offline demo" : "Simulate offline"}
              </button>
              <Link className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={helpHref}>
                <Icon name="help" size={18} /> Help & support
              </Link>
              <button
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left font-bold hover:bg-[#ffe2ec]"
                onClick={() => {
                  setAccountMenu(false);
                  signOut();
                  router.push("/");
                }}
                type="button"
              >
                <Icon name="logout" size={18} /> Log out
              </button>
            </section>
          )}
        </header>

        <main
          className="mx-auto max-w-[1440px] px-4 pt-5 pb-28 outline-none sm:px-6 md:pb-6 xl:px-8 xl:pt-7"
          ref={main}
          tabIndex={-1}
        >
          {!onlineNow && (
            <div
              className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-alert px-4 py-2"
              role="status"
            >
              <span className="font-bold">
                Offline · You can browse what has already loaded.
              </span>
              {simulateOffline && (
                <Button kind="outline" onClick={goOfflineToggle}>
                  Go back online
                </Button>
              )}
            </div>
          )}
          {error && (
            <div
              className="mb-4 flex items-start gap-2 rounded-xl border border-line bg-alert p-3 font-semibold"
              role="alert"
            >
              <Icon name="alert" />
              <span>{error}</span>
            </div>
          )}

          {status === "loading" && (
            <WorkspaceState message="Loading your workspace…" />
          )}

          {status === "signed-out" && (
            <>
              <WorkspaceState message="You are not logged in." />
              <div className="mt-4">
                <Button href="/login">Log in</Button>
              </div>
            </>
          )}

          {status === "error" && (
            <WorkspaceState
              message={loadError || "Your workspace could not be loaded."}
              onRetry={reload}
            />
          )}

          {status === "ready" && !me && (
            <WorkspaceState
              message="Your profile could not be loaded. Ask an administrator to check your account."
              onRetry={reload}
            />
          )}

          <div hidden={!ready}>{children}</div>

          <footer className="mt-7 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-line pt-3 text-muted">
            <span className="inline-flex items-center gap-2">
              <Icon name="shield" size={17} /> Demo workspace · Fictional Nepali data
            </span>
            <Link className={link} href="/">
              Explore MediBridge <Icon name="arrow" size={15} />
            </Link>
          </footer>
        </main>
      </div>

      <nav
        aria-label={`${section.role} mobile navigation`}
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white px-1 pt-1 pb-[max(6px,env(safe-area-inset-bottom))] md:hidden"
      >
        {section.mobile.map((item) => {
          const active = current?.href === item.href;
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-xs font-bold ${
                active ? "bg-mist" : ""
              }`}
              href={item.href}
              key={item.href}
            >
              <Icon
                className={item.urgent ? "text-danger" : undefined}
                name={item.icon}
                size={19}
              />
              <span className="w-full truncate text-center">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {notice && (
        <div
          className="fixed right-4 bottom-24 z-40 max-w-[calc(100%-2rem)] rounded-xl border border-line bg-[#d6faf2] px-4 py-3 font-bold shadow-sm md:bottom-5"
          role="status"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
