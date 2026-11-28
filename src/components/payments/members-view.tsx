"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { apiFetch } from "@/components/payments/client-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Member = {
  uid: string;
  businessId: string;
  role: string;
  status: string;
};

const roles = ["manager", "employee"] as const;

const selectClass = cn(
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:ring-3",
);

export function MembersView() {
  const params = useParams<{ businessId: string }>();
  const businessId = params?.businessId;
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof roles)[number]>("employee");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) {
      return;
    }

    let active = true;
    const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/members`;

    async function load() {
      try {
        const data = await apiFetch<{ members: Member[] }>(path);

        if (active) {
          setMembers(data.members);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error ? error.message : "Could not load members.",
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!businessId) {
      setError("Business identity is unavailable.");
      return;
    }

    setPending(true);
    const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/members`;

    try {
      await apiFetch(path, {
        method: "POST",
        body: { email, role },
      });
      const data = await apiFetch<{ members: Member[] }>(path);

      setMembers(data.members);
      setNotice("Member added.");
      setEmail("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not add the member.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Add member</CardTitle>
          <CardDescription>
            The user must already have an account. Owner access cannot be
            granted here.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                maxLength={254}
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={pending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                className={selectClass}
                value={role}
                onChange={(event) =>
                  setRole(event.target.value as (typeof roles)[number])
                }
                disabled={pending}
              >
                {roles.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            {error ? (
              <p className="text-destructive text-sm" role="alert">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="text-sm" role="status">
                {notice}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Adding..." : "Add member"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Business members</CardTitle>
          <CardDescription>
            Access is enforced by server-side role checks.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2">
          {loading ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : members.length === 0 ? (
            <p className="text-muted-foreground text-sm">No members found.</p>
          ) : (
            members.map((member) => (
              <div
                key={member.uid}
                className="flex items-center justify-between gap-4 rounded-lg border p-3 text-sm"
              >
                <p className="font-mono text-xs">{member.uid}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="capitalize">
                    {member.role}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {member.status}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
