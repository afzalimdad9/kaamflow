"use client";

import { MessageCircle } from "lucide-react";

import { useLanguage } from "@/components/shared/language-provider";
import { Button } from "@/components/ui/button";

export function WhatsAppShareButton({
  phone,
  text,
}: {
  phone?: string;
  text: string;
}) {
  const { t } = useLanguage();
  const digits = phone?.replace(/\D/g, "") ?? "";
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  const href = `${base}?text=${encodeURIComponent(text)}`;

  return (
    <Button variant="outline" asChild>
      <a href={href} target="_blank" rel="noopener noreferrer">
        <MessageCircle />
        {t("share.whatsApp")}
      </a>
    </Button>
  );
}
