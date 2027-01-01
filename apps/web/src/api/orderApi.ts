import { apiClient } from "./apiClient";

export interface CreateOrder {
    items: {
        menuItemId: string;
        quantity: number;
    }[];
    orderType: "delivery" | "pickup";
    specialInstructions?: string;
}

export function placeOrder(item: CreateOrder, idempotencyKey: string) {
    return apiClient<CreateOrder>('/orders', {
        method: 'POST',
        headers: {
            "Idempotency-Key": idempotencyKey
        },
        body: JSON.stringify(item),
    });
}