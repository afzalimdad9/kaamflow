import type { JobStatus } from "@/modules/authorization/workflow";

export type CustomFieldType = "text" | "number" | "boolean" | "date";
export type CustomFieldValue = string | number | boolean;
export type CustomFields = Record<string, CustomFieldValue>;

export type JobTypeFieldDefinition = {
  key: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
};

export type JobType = {
  id: string;
  name: string;
  industry: string | null;
  description: string | null;
  active: boolean;
  version: number;
  fields: JobTypeFieldDefinition[];
  createdAt: string | null;
  updatedAt: string | null;
};

export type Job = {
  id: string;
  customerId: string;
  title: string;
  description: string;
  status: JobStatus;
  pricePaisa: number;
  paidPaisa: number;
  balancePaisa: number;
  assignedTo: string | null;
  jobTypeId: string;
  schemaVersion: number;
  customFields: CustomFields;
  dueDate: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CreateJobData = Omit<Job, "id" | "createdAt" | "updatedAt">;

export type UpdateJobData = Partial<
  Pick<
    Job,
    | "title"
    | "description"
    | "pricePaisa"
    | "balancePaisa"
    | "dueDate"
    | "assignedTo"
    | "customFields"
    | "status"
  >
>;
