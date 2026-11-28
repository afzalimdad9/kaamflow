export const INDUSTRIES = [
  "tailoring",
  "electronics_repair",
  "printing",
  "furniture",
  "automotive",
  "signage",
  "gifts",
  "other",
] as const;

export type Industry = (typeof INDUSTRIES)[number];

export type Business = {
  id: string;
  name: string;
  industry: Industry;
  status: "active" | "suspended";
  ownerUid: string;
};
