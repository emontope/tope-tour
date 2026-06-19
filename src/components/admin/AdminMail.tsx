"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAppStore, useT } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  MailIcon,
  SearchIcon,
  CheckIcon,
  PlusIcon,
} from "@/components/icons";
import type { Mail } from "@/lib/types";
import { fmtDateTime } from "./_helpers";

interface SearchedUser {
  id: string;
  name: string;
  username: string;
  ttid: string;
  email: string;
  avatarUrl: string | null;
}

export default function AdminMail() {
  const t = useT();
  const lang = useAppStore((s) => s.language);
  const { toast } = useToast();

  const [mails, setMails] = useState<Mail[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileTab, setMobileTab] = useState<"compose" | "sent">("compose");

  // Compose state
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<SearchedUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [recipient, setRecipient] = useState<SearchedUser | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const fetchMails = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/api/mail");
      setMails(res?.mails || []);
    } catch {
      setMails([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMails();
  }, [fetchMails]);

  // Debounced search
  useEffect(() => {
    const q = searchQ.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const id = setTimeout(async () => {
      try {
        const res: any = await api.get(`/api/mail/search?q=${encodeURIComponent(q)}`);
        setSearchResults(res?.users || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [searchQ]);

  // Pick up preselected recipient from session storage (set by AdminUsers)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("adminMailRecipient");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.id) {
          setRecipient(parsed);
          setSearchQ(parsed.name || "");
          setMobileTab("compose");
        }
        sessionStorage.removeItem("adminMailRecipient");
      }
    } catch {
      // ignore
    }
  }, []);

  const sendMail = async () => {
    if (!recipient) {
      toast({ title: t("error"), description: t("select"), variant: "destructive" });
      return;
    }
    if (!subject.trim() || !body.trim()) {
      toast({ title: t("error"), description: "Subject & body required", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      await api.post("/api/mail", {
        recipientId: recipient.id,
        title: subject.trim(),
        body: body.trim(),
      });
      toast({ title: t("success"), description: t("mailSent") });
      setSubject("");
      setBody("");
      setRecipient(null);
      setSearchQ("");
      setSearchResults([]);
      await fetchMails();
    } catch (e: any) {
      toast({ title: t("error"), description: e?.message || "Failed", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold md:text-2xl text-gray-900 dark:text-gray-100">
          {t("mailSystem")}
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 md:text-sm">
          {mails.length} {t("mail")}
        </p>
      </div>

      {/* Mobile tab switch */}
      <div className="md:hidden">
        <div className="flex gap-1.5">
          {(["compose", "sent"] as const).map((tab) => {
            const active = mobileTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setMobileTab(tab)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400"
                }`}
              >
                {t(tab)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Compose pane */}
        <section
          className={`space-y-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm md:p-5 ${
            mobileTab === "compose" ? "" : "hidden md:block"
          }`}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {t("compose")}
          </h3>

          {/* Recipient search */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("player")}</Label>
            {recipient ? (
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-2">
                <Avatar className="size-8 shrink-0">
                  {recipient.avatarUrl ? (
                    <AvatarImage src={recipient.avatarUrl} alt={recipient.name} />
                  ) : null}
                  <AvatarFallback className="bg-blue-600 text-white">
                    {(recipient.name || "?").slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{recipient.name}</p>
                  <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                    @{recipient.username} · {recipient.ttid}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRecipient(null);
                    setSearchQ("");
                  }}
                  className="inline-flex h-8 items-center rounded-lg px-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                >
                  {t("cancel")}
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <SearchIcon
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <Input
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder={t("search")}
                    className="pl-9"
                  />
                </div>
                {searching ? (
                  <Skeleton className="h-16 w-full rounded-lg" />
                ) : searchResults.length > 0 ? (
                  <ul className="max-h-48 space-y-1 overflow-y-auto">
                    {searchResults.map((u) => (
                      <li key={u.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setRecipient(u);
                            setSearchQ(u.name);
                            setSearchResults([]);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg p-2 text-left transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                          <Avatar className="size-7 shrink-0">
                            {u.avatarUrl ? <AvatarImage src={u.avatarUrl} alt={u.name} /> : null}
                            <AvatarFallback className="bg-blue-600 text-white">
                              {(u.name || "?").slice(0, 1).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">{u.name}</p>
                            <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">
                              @{u.username} · {u.ttid}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
          </div>

          {/* Subject */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("subject")}</Label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={t("subject")}
            />
          </div>

          {/* Body */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t("message")}</Label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={5}
              placeholder={t("message")}
            />
          </div>

          <button
            type="button"
            disabled={sending || !recipient}
            onClick={sendMail}
            className="inline-flex w-full items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sending ? t("loading") : (
              <>
                <MailIcon size={16} /> {t("send")}
              </>
            )}
          </button>
        </section>

        {/* Sent list pane */}
        <section
          className={`space-y-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm md:p-5 ${
            mobileTab === "sent" ? "" : "hidden md:block"
          }`}
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {t("mail")} · {mails.length}
          </h3>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-lg" />
              ))}
            </div>
          ) : mails.length === 0 ? (
            <EmptyState Icon={MailIcon} message={t("noMail")} />
          ) : (
            <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
              {mails.map((m) => {
                const recipientName = (m as any).recipient?.name || "—";
                const recipientUsername = (m as any).recipient?.username || "";
                return (
                  <li
                    key={m.id}
                    className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {m.title}
                      </p>
                      {m.read ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          <CheckIcon size={10} /> Read
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">{m.body}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-400">
                      <span>
                        {t("from")}:{" "}
                        <b className="text-gray-900 dark:text-gray-100">
                          {m.sender?.name || "System"}
                        </b>{" "}
                        → {recipientName} {recipientUsername ? `@${recipientUsername}` : ""}
                      </span>
                      <time>{fmtDateTime(m.createdAt, lang)}</time>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* silence unused */}
      <span className="hidden">
        <PlusIcon /> {t("sendMail")}
      </span>
    </div>
  );
}

function EmptyState({
  Icon,
  message,
}: {
  Icon: (props: any) => ReactNode;
  message: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400 dark:bg-gray-800">
        <Icon size={24} />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{message}</p>
    </div>
  );
}
