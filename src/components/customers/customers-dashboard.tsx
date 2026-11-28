"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type FormEvent } from "react";

import { apiFetch } from "@/components/customers/api";
import { CustomerPortalLinkButton } from "@/components/customers/customer-portal-link-button";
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
import {
  createAsyncResource,
  useAsyncResource,
} from "@/lib/hooks/use-async-resource";
import type { Customer } from "@/modules/customers/types";

type CustomerForm = {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
};

const emptyForm: CustomerForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function CustomersDashboard({ businessId }: { businessId: string }) {
  const [form, setForm] = useState<CustomerForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const fetchCustomers = useCallback(async () => {
    const data = await apiFetch<{ customers: Customer[] }>(
      `/api/v1/businesses/${encodeURIComponent(businessId)}/customers?limit=100`,
    );

    return data.customers;
  }, [businessId]);

  const customersResource = useMemo(
    () => createAsyncResource(fetchCustomers),
    [fetchCustomers],
  );
  const {
    data: customers,
    error: loadError,
    refresh,
  } = useAsyncResource(customersResource);
  const visibleError = error ?? loadError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const payload: Record<string, string> = { name: form.name.trim() };

    for (const key of ["phone", "email", "address", "notes"] as const) {
      const value = form[key].trim();

      if (value) {
        payload[key] = value;
      }
    }

    try {
      await apiFetch(
        `/api/v1/businesses/${encodeURIComponent(businessId)}/customers`,
        { method: "POST", body: JSON.stringify(payload) },
      );
      setForm(emptyForm);
      await refresh();
    } catch (error) {
      setError(errorMessage(error, "Could not create the customer."));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Keep customer contact details in one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}`}>Workspace</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}/jobs`}>Jobs</Link>
          </Button>
        </div>
      </header>

      {visibleError ? (
        <p role="alert" className="text-destructive mb-4 text-sm">
          {visibleError}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Add a customer</CardTitle>
            <CardDescription>Only a name is required.</CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customer-name">Name</Label>
                <Input
                  id="customer-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  minLength={2}
                  maxLength={120}
                  required
                  disabled={pending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer-phone">Phone</Label>
                <Input
                  id="customer-phone"
                  value={form.phone}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      phone: event.target.value,
                    }))
                  }
                  maxLength={50}
                  disabled={pending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer-email">Email</Label>
                <Input
                  id="customer-email"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                  maxLength={254}
                  disabled={pending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer-address">Address</Label>
                <Input
                  id="customer-address"
                  value={form.address}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      address: event.target.value,
                    }))
                  }
                  maxLength={500}
                  disabled={pending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer-notes">Notes</Label>
                <Input
                  id="customer-notes"
                  value={form.notes}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  maxLength={2000}
                  disabled={pending}
                />
              </div>

              <Button type="submit" disabled={pending}>
                {pending ? "Saving..." : "Add customer"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer list</CardTitle>
            <CardDescription>Sorted by name.</CardDescription>
          </CardHeader>

          <CardContent>
            {customers === null ? (
              <p className="text-muted-foreground text-sm">Loading...</p>
            ) : customers.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No customers yet. Add one to get started.
              </p>
            ) : (
              <ul className="divide-y">
                {customers.map((customer) => (
                  <li
                    key={customer.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-muted-foreground text-sm">
                        {[customer.phone, customer.email]
                          .filter(Boolean)
                          .join(" · ") || "No contact details"}
                      </p>
                    </div>
                    <CustomerPortalLinkButton
                      businessId={businessId}
                      customerId={customer.id}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
