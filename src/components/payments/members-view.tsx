"use client";

import { useParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";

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
import type { InvitationView } from "@/modules/membership/types";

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

const subscribeNoop = () => () => {};

function getOrigin() {
  return window.location.origin;
}

function getServerOrigin() {
  return "";
}

export function MembersView() {
  const params = useParams<{ businessId: string }>();
  const businessId = params?.businessId;
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<InvitationView[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof roles)[number]>("employee");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const origin = useSyncExternalStore(
    subscribeNoop,
    getOrigin,
    getServerOrigin,
  );

  const paths = useMemo(() => {
    if (!businessId) {
      return null;
    }

    const base = `/api/v1/businesses/${encodeURIComponent(businessId)}`;

    return {
      members: `${base}/members`,
      invitations: `${base}/invitations`,
    };
  }, [businessId]);

  const refresh = useCallback(async () => {
    if (!paths) {
      return;
    }

    const [memberData, invitationData] = await Promise.all([
      apiFetch<{ members: Member[] }>(paths.members),
      apiFetch<{ invitations: InvitationView[] }>(paths.invitations),
    ]);

    setMembers(memberData.members);
    setInvitations(invitationData.invitations);
  }, [paths]);

  useEffect(() => {
    if (!paths) {
      return;
    }

    let active = true;

    async function load() {
      try {
        await refresh();

        if (active) {
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load members and invitations.",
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
  }, [paths, refresh]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!paths) {
      setError("Business identity is unavailable.");
      return;
    }

    setPending(true);

    try {
      const data = await apiFetch<{ invitation: InvitationView }>(
        paths.invitations,
        { method: "POST", body: { email, role } },
      );
      await refresh();
      setNotice("Invitation created. Copy the accept link below.");
      setEmail("");
      void navigator.clipboard
        .writeText(`${window.location.origin}${data.invitation.acceptPath}`)
        .then(() => setNotice("Invitation created and link copied."))
        .catch(() =>
          setNotice("Invitation created. Copy the accept link below."),
        );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not create the invite.",
      );
    } finally {
      setPending(false);
    }
  }

  async function handleCopy(invitation: InvitationView) {
    setError(null);
    setNotice(null);

    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${invitation.acceptPath}`,
      );
      setNotice("Invitation link copied.");
    } catch {
      setError("Could not copy the link. Select it and copy it manually.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Invite a member</CardTitle>
          <CardDescription>
            The invitee can sign in or create an account with this email, then
            open the accept link. Owner access cannot be granted here.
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
              {pending ? "Creating invite..." : "Create invite"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid min-w-0 gap-6">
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

        <Card>
          <CardHeader>
            <CardTitle>Pending invitations</CardTitle>
            <CardDescription>
              Each link is bound to its email address and expires after seven
              days.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-2">
            {loading ? (
              <p className="text-muted-foreground text-sm">Loading...</p>
            ) : invitations.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No pending invitations.
              </p>
            ) : (
              invitations.map((invitation) => {
                const url = origin
                  ? `${origin}${invitation.acceptPath}`
                  : invitation.acceptPath;
                const mailtoUrl = `mailto:${invitation.email}?body=${encodeURIComponent(url)}`;

                return (
                  <div
                    key={invitation.token}
                    className="space-y-2 rounded-lg border p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="break-all">{invitation.email}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">
                          {invitation.role}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {invitation.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-xs break-all">
                      {url}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      Expires {new Date(invitation.expiresAt).toLocaleString()}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => void handleCopy(invitation)}
                      >
                        Copy accept link
                      </Button>
                      <Button variant="outline" size="xs" asChild>
                        <a href={mailtoUrl}>Email invite</a>
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
