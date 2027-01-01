import { apiClient } from "./apiClient";

export interface Address {
  _id: string;
  label: "Home" | "Work" | "Other";
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

export function getAddress() {
    return apiClient<Address[] | Address | null>("/address");
}
