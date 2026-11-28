import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { CopyrightYear } from "@/components/shared/copyright-year";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const features = [
  {
    icon: Users,
    title: "Customer management",
    description: "Keep customer information and business history organized.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Job management",
    description: "Track work, assignments, deadlines, and delivery progress.",
  },
  {
    icon: ShieldCheck,
    title: "Security first",
    description: "Build business operations around strict access controls.",
  },
];

export default function HomePage() {
  return (
    <main className="bg-background min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-xl font-bold tracking-tight">
            KaamFlow
          </Link>

          <div className="flex items-center gap-6">
            <Link
              href="/portal"
              className="text-muted-foreground hover:text-foreground text-sm transition-colors"
            >
              Customer portal
            </Link>
            <Badge variant="secondary">Development preview</Badge>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="outline" className="mb-6">
            Business operations, simplified.
          </Badge>

          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Run your business.
            <span className="text-primary block">Not your paperwork.</span>
          </h1>

          <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-lg">
            Manage customers, jobs, payments, and daily business operations from
            one secure workspace.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/register">
                Get started
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>

            <Button variant="outline" asChild>
              <Link href="/login">Sign in</Link>
            </Button>

            <Button variant="ghost" asChild>
              <Link href="#features">Explore features</Link>
            </Button>
          </div>
        </div>
      </section>

      <Separator />

      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-10">
          <h2 className="text-3xl font-bold tracking-tight">
            Everything in one workspace.
          </h2>

          <p className="text-muted-foreground mt-3">
            One platform designed for the way local businesses actually operate.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <Card key={feature.title}>
                <CardHeader>
                  <div className="bg-primary/10 text-primary mb-3 flex size-11 items-center justify-center rounded-lg">
                    <Icon className="size-5" />
                  </div>

                  <CardTitle>{feature.title}</CardTitle>

                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20">
        <Card className="bg-muted/40">
          <CardContent className="flex flex-col items-start justify-between gap-5 p-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold">
                Built around business security.
              </h2>

              <p className="text-muted-foreground mt-2 text-sm">
                Every business gets its own protected workspace.
              </p>
            </div>

            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <CheckCircle2 className="text-primary size-5" />
              Security-first architecture
            </div>
          </CardContent>
        </Card>
      </section>

      <footer className="border-t">
        <div className="text-muted-foreground mx-auto max-w-7xl px-6 py-6 text-sm">
          ©{" "}
          <Suspense fallback="">
            <CopyrightYear />
          </Suspense>{" "}
          KaamFlow. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
