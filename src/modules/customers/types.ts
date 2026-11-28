export type Customer = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type {
  CreateCustomerInput,
  UpdateCustomerInput,
} from "./validation/customer.schemas";
