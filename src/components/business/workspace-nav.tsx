"use client";

import {
  ArrowUpRight,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  LineChart,
  type LucideIcon,
  ScrollText,
  Settings2,
  Tags,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { LanguageSettingsLink } from "@/components/shared/language-settings-link";
import { useLanguage } from "@/components/shared/language-provider";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type NavItem = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

export function WorkspaceNav({ businessId }: { businessId: string }) {
  const { t } = useLanguage();
  const base = `/dashboard/${encodeURIComponent(businessId)}`;
  const items: NavItem[] = [
    {
      title: t("nav.customers"),
      description: "Contacts and customer history.",
      href: `${base}/customers`,
      icon: Users,
    },
    {
      title: t("nav.jobs"),
      description: "Work, deadlines, and progress.",
      href: `${base}/jobs`,
      icon: BriefcaseBusiness,
    },
    {
      title: t("nav.jobTypes"),
      description: "Templates and custom fields.",
      href: `${base}/job-types`,
      icon: Tags,
    },
    {
      title: t("nav.workflow"),
      description: "Allowed job status transitions.",
      href: `${base}/settings/workflow`,
      icon: Settings2,
    },
    {
      title: t("nav.payments"),
      description: "Charges, refunds, and balances.",
      href: `${base}/payments`,
      icon: Wallet,
    },
    {
      title: t("nav.billing"),
      description: t("nav.billingDescription"),
      href: `${base}/billing`,
      icon: CreditCard,
    },
    {
      title: t("nav.backup"),
      description: t("nav.backupDescription"),
      href: `${base}/backup`,
      icon: Download,
    },
    {
      title: t("nav.members"),
      description: "Team access and roles.",
      href: `${base}/members`,
      icon: UsersRound,
    },
    {
      title: t("nav.audit"),
      description: "Tenant activity and changes.",
      href: `${base}/audit`,
      icon: ScrollText,
    },
    {
      title: t("nav.files"),
      description: "Documents attached to work.",
      href: `${base}/files`,
      icon: FileText,
    },
    {
      title: t("nav.reports"),
      description: "Totals and status breakdowns.",
      href: `${base}/reports`,
      icon: BarChart3,
    },
    {
      title: t("nav.analytics"),
      description: "Trends across operations.",
      href: `${base}/analytics`,
      icon: LineChart,
    },
    {
      title: t("nav.notifications"),
      description: "Updates for your workspace.",
      href: `${base}/notifications`,
      icon: Bell,
    },
    {
      title: t("nav.portal"),
      description: "Customer-facing job view.",
      href: "/portal",
      icon: ExternalLink,
    },
  ];

  return (
    <nav
      aria-label={t("nav.workspaceTools")}
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      {items.map(({ title, description, href, icon: Icon }) => (
        <Link
          key={title}
          href={href}
          className="focus-visible:ring-ring rounded-xl focus-visible:ring-2 focus-visible:outline-none"
        >
          <Card className="hover:ring-primary/30 h-full transition-all hover:ring-2">
            <CardHeader>
              <div className="bg-primary/10 text-primary mb-3 flex size-11 items-center justify-center rounded-lg">
                <Icon className="size-5" />
              </div>

              <div className="flex items-center justify-between gap-3">
                <CardTitle>{title}</CardTitle>
                <ArrowUpRight className="text-muted-foreground size-4" />
              </div>

              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        </Link>
      ))}

      <LanguageSettingsLink />
    </nav>
  );
}
