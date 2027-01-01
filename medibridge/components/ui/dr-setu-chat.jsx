"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "./icon";
import Mascot from "./mascot";
import { createClient } from "../../lib/supabase/client";

const QUICK_PROMPTS = [
  "How do I understand a report?",
  "How do I find a doctor?",
  "How do I book an appointment?",
];

export default function DrSetuChat({ aboveMobileNav = false }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("live");
  const [notice, setNotice] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Namaste! I am Dr.Setu, your MediBridge care guide. Ask me about reports, doctors, booking, recovery or emergency help.",
    },
  ]);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const launcher = useRef(null);
  const returnFocus = useRef(null);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement;
      inputRef.current?.focus({ preventScroll: true });
    } else if (returnFocus.current) {
      const previous = returnFocus.current;
      const target = previous.isConnected && previous !== document.body ? previous : launcher.current;
      target?.focus({ preventScroll: true });
      returnFocus.current = null;
    }
  }, [open]);
  const [authenticated, setAuthenticated] = useState(() =>
    typeof window !== "undefined" &&
    /^\/(patient|doctor|emergency|admin)(\/|$)/.test(window.location.pathname),
  );
  const [currentRole] = useState(() => {
    if (typeof window === "undefined") return null;
    const match = window.location.pathname.match(/^\/(patient|doctor|emergency|admin)(\/|$)/);
    return match?.[1] ?? null;
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  useEffect(() => {
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, session) => {
      setAuthenticated(Boolean(session));
    });
    return () => subscription.unsubscribe();
  }, []);

  const send = useCallback(async (text) => {
    const content = text?.trim();
    if (!content || loading) return;
    inputRef.current?.focus({ preventScroll: true });
    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setNotice("");

    try {
      const response = await fetch("/api/dr-setu/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          messages: nextMessages.slice(-12).map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Dr.Setu could not answer.");
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.answer,
          action: data.action ?? null,
        },
      ]);
      setMode(data.mode === "offline" ? "offline" : "live");
      setNotice(data.notice ?? "");
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: "I could not reach the care guide just now. Please try again in a moment.",
        },
      ]);
      setMode("offline");
      setNotice(error.name === "TimeoutError" ? "The request timed out." : "");
    } finally {
      setLoading(false);
    }
  }, [loading, messages]);

  const navigate = useCallback((action) => {
    if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(action?.href)) return;
    const targetRole = action.href.match(/^\/(patient|doctor|emergency|admin)(\/|$)/)?.[1];
    if (targetRole && currentRole && currentRole !== targetRole) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: `That page is for the ${targetRole} portal. Sign out and log in with the correct account to open it.`,
        },
      ]);
      return;
    }
    if (action.authRequired && !authenticated) {
      router.push(`/login?next=${encodeURIComponent(action.href)}`);
      return;
    }
    router.push(action.href);
  }, [authenticated, currentRole, router]);

  const submit = (event) => {
    event.preventDefault();
    send(input);
  };

  useEffect(() => {
    const openChat = (event) => {
      setOpen(true);
      if (event.detail?.prompt) send(event.detail.prompt);
    };
    window.addEventListener("dr-setu-open", openChat);
    return () => window.removeEventListener("dr-setu-open", openChat);
  }, [send]);

  const bottomInset = aboveMobileNav
    ? "[--chat-bottom:calc(5rem+env(safe-area-inset-bottom))] md:[--chat-bottom:1.5rem]"
    : "[--chat-bottom:calc(1rem+env(safe-area-inset-bottom))] sm:[--chat-bottom:1.5rem]";

  return (
    <div className={`fixed right-4 bottom-(--chat-bottom) z-[70] sm:right-6 ${bottomInset}`}>
      {open && (
        <div role="dialog" aria-label="Dr.Setu chat"
          onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
          className="mb-3 flex h-[min(600px,calc(100dvh-var(--chat-bottom)-1.5rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-[0_24px_70px_rgba(20,35,59,.22)]">
          <div className="flex items-center gap-3 border-b border-line bg-mist px-4 py-3">
            <div className="guide-mascot grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-white">
              <Mascot controls={false} interactive={false} size={58} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-extrabold text-ink">Dr.Setu</p>
              <p className="text-xs text-muted">
                <span className={`mr-1 inline-block size-1.5 rounded-full ${mode === "live" ? "bg-[#1784a5]" : "bg-[#a72d59]"}`} />
                {mode === "live" ? "Live care guide" : "Local care guide"}
              </p>
            </div>
            <button aria-label="Close Dr.Setu chat" className="grid size-9 place-items-center rounded-full bg-white text-ink hover:bg-paper" onClick={() => setOpen(false)} type="button">
              ×
            </button>
          </div>
          <div aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper p-4">
            {messages.map((message, index) => (
              <div className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`} key={`${message.role}-${index}`}>
                <div className={`max-w-[88%] wrap-anywhere rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${message.role === "user" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md border border-line bg-white text-ink"}`}>
                  <p>{message.content}</p>
                  {message.action && (
                    <button
                      className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-sky px-3 font-extrabold text-ink hover:bg-[#8bdefc]"
                      onClick={() => navigate(message.action)}
                      type="button"
                    >
                      {message.action.label} →
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <p className="rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-sm text-muted">Dr.Setu is thinking…</p>
              </div>
            )}
            {notice && <p className="rounded-xl border border-[#e8c59a] bg-alert px-3 py-2 text-xs leading-relaxed text-[#6f431e]">{notice}</p>}
            <div ref={endRef} />
          </div>

          {messages.length === 1 && (
            <div className="grid max-h-[30%] gap-2 overflow-y-auto border-t border-line bg-white p-3">
              {QUICK_PROMPTS.map((prompt) => (
                <button className="rounded-xl bg-mist px-3 py-2.5 text-left text-xs font-bold text-ink hover:bg-[#d9f4ee]" onClick={() => send(prompt)} type="button" key={prompt}>
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <p className="bg-white px-3 py-1 text-xs text-muted">Messages may go to Google Gemini. Omit private information. AI can make mistakes. Call 102 in an emergency.</p>
          <form className="flex gap-2 border-t border-line bg-white p-3" onSubmit={submit}>
            <input
              ref={inputRef} aria-label="Message Dr.Setu" maxLength={1200}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-deep"
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask Dr.Setu..."
              value={input}
            />
            <button aria-label="Send message" className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky text-ink hover:bg-[#8bdefc] disabled:cursor-not-allowed disabled:opacity-50" disabled={!input.trim() || loading} type="submit">
              <Icon name="arrow" size={18} />
            </button>
          </form>
        </div>
      )}

      {!open && (
        <button
          ref={launcher} aria-label="Open Dr.Setu chat"
          className="grid size-[84px] place-items-center rounded-full border-4 border-white bg-mist p-2 shadow-[0_14px_35px_rgba(20,35,59,.18)]"
          onClick={() => setOpen(true)}
          type="button"
        >
          <div className="guide-mascot grid size-[68px] place-items-center overflow-hidden rounded-full bg-white">
            <Mascot controls={false} interactive={false} size={64} />
          </div>
        </button>
      )}
    </div>
  );
}
