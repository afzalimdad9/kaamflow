"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { apiFetch, formatPaisa } from "@/components/payments/client-api";
import { useLanguage } from "@/components/shared/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { hasTranslationKey, type TranslationValues } from "@/lib/i18n";

type NotificationItem = {
  id: string;
  kind: string;
  createdAt: string | null;
  read: boolean;
  href: string | null;
  data: Record<string, string | number>;
};

type NotificationResult = {
  notifications: NotificationItem[];
  total: number;
  unreadCount: number;
};

function keysFor(kind: string) {
  const candidate = {
    title: `notification.${kind}.title`,
    message: `notification.${kind}.message`,
  };

  if (
    hasTranslationKey(candidate.title) &&
    hasTranslationKey(candidate.message)
  ) {
    return {
      title: candidate.title,
      message: candidate.message,
    };
  }

  return {
    title: "notification.activity.title" as const,
    message: "notification.activity.message" as const,
  };
}

export function NotificationsList({ businessId }: { businessId: string }) {
  const { language, t } = useLanguage();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/notifications`;

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await apiFetch<NotificationResult>(`${path}?limit=100`);

        if (active) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error ? error.message : t("notifications.error"),
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [path, t]);

  async function markRead(ids?: string[]) {
    const all = ids === undefined;
    const matching = all
      ? notifications.filter((item) => !item.read)
      : notifications.filter((item) => !item.read && ids.includes(item.id));

    if (matching.length === 0) {
      return;
    }

    setUpdating(true);
    setActionError(null);

    try {
      await apiFetch<{ marked: number }>(path, {
        method: "POST",
        body: all ? { all: true } : { ids: matching.map((item) => item.id) },
      });

      const markedIds = new Set(matching.map((item) => item.id));

      setNotifications((current) =>
        current.map((item) =>
          all || markedIds.has(item.id) ? { ...item, read: true } : item,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - matching.length));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("common.error"),
      );
    } finally {
      setUpdating(false);
    }
  }

  function formatTime(iso: string | null) {
    if (!iso) {
      return t("notifications.justNow");
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
      return t("notifications.justNow");
    }

    return new Intl.DateTimeFormat(language === "ur" ? "ur-PK" : "en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{t("nav.notifications")}</CardTitle>
            <CardDescription>{t("notifications.description")}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 ? (
              <Badge variant="secondary">
                {unreadCount} {t("notifications.unread")}
              </Badge>
            ) : null}
            {unreadCount > 0 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={updating}
                onClick={() => void markRead()}
              >
                {t("notifications.markAllRead")}
              </Button>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {actionError ? (
          <p className="text-destructive text-sm" role="alert">
            {actionError}
          </p>
        ) : null}
        {error ? (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        ) : loading ? (
          <p className="text-muted-foreground text-sm">
            {t("notifications.loading")}
          </p>
        ) : notifications.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t("notifications.empty")}
          </p>
        ) : (
          <ul className="divide-y">
            {notifications.map((item) => {
              const keys = keysFor(item.kind);
              const values: TranslationValues = { ...item.data };

              if (typeof item.data.amountPaisa === "number") {
                values.amount = formatPaisa(item.data.amountPaisa);
              }

              const title = t(keys.title);
              const message = t(keys.message, values);

              return (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {item.href ? (
                        <Link
                          href={item.href}
                          className="focus-visible:ring-ring rounded hover:underline focus-visible:ring-2 focus-visible:outline-none"
                        >
                          <span className="font-medium">{title}</span>
                        </Link>
                      ) : (
                        <p className="font-medium">{title}</p>
                      )}
                      <p className="text-muted-foreground mt-1 text-sm break-words">
                        {message}
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        {formatTime(item.createdAt)}
                      </p>
                    </div>
                    {item.read ? null : (
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="secondary">
                          {t("notifications.unread")}
                        </Badge>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          disabled={updating}
                          onClick={() => void markRead([item.id])}
                        >
                          {t("notifications.markRead")}
                        </Button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
