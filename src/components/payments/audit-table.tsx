"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { apiFetch } from "@/components/payments/client-api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuditEvent = {
  id: string;
  action: string;
  actorUid: string;
  resourceType: string;
  resourceId: string;
  createdAt: string | null;
};

export function AuditTable() {
  const params = useParams<{ businessId: string }>();
  const businessId = params?.businessId;
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) {
      return;
    }

    let active = true;
    const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/audit`;

    async function load() {
      try {
        const data = await apiFetch<{ events: AuditEvent[] }>(path);

        if (active) {
          setEvents(data.events);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load audit events.",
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
  }, [businessId]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit log</CardTitle>
        <CardDescription>
          Sensitive operations are recorded with an actor and timestamp.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {error ? (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        ) : loading ? (
          <p className="text-muted-foreground text-sm">Loading...</p>
        ) : events.length === 0 ? (
          <p className="text-muted-foreground text-sm">No audit events yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground text-xs uppercase">
                <tr>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Actor</th>
                  <th className="py-2 pr-4">Resource</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id} className="border-t align-top">
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {event.createdAt
                        ? new Date(event.createdAt).toLocaleString()
                        : "Just now"}
                    </td>
                    <td className="py-2 pr-4 font-medium">{event.action}</td>
                    <td className="py-2 pr-4 font-mono text-xs">
                      {event.actorUid}
                    </td>
                    <td className="py-2 pr-4 text-xs">
                      {event.resourceType}/{event.resourceId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
