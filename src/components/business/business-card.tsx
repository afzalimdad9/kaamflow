"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Business, Industry } from "@/modules/businesses/types";

const industryLabels: Record<Industry, string> = {
  tailoring: "Tailoring",
  electronics_repair: "Electronics repair",
  printing: "Printing",
  furniture: "Furniture",
  automotive: "Automotive",
  signage: "Signage",
  gifts: "Gifts",
  other: "Other",
};

export function BusinessCard({ business }: { business: Business }) {
  return (
    <Link
      href={`/dashboard/${business.id}`}
      className="focus-visible:ring-ring rounded-xl focus-visible:ring-2 focus-visible:outline-none"
    >
      <Card className="hover:ring-primary/30 h-full transition-all hover:ring-2">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CardTitle>{business.name}</CardTitle>
            <ArrowUpRight className="text-muted-foreground size-4" />
          </div>

          <CardDescription>{industryLabels[business.industry]}</CardDescription>

          <Badge
            variant={business.status === "active" ? "secondary" : "destructive"}
            className="w-fit capitalize"
          >
            {business.status}
          </Badge>
        </CardHeader>
      </Card>
    </Link>
  );
}
