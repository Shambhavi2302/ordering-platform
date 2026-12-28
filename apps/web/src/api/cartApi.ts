import { apiClient } from './apiClient';

export interface CartMenuItem {
  _id: string;
  name: string;
  price: number;
}

export interface CartResponse {
  userId: string;
  items: Array<{
    menuItemId: CartMenuItem | null;
    quantity: number;
  }>;
}

export interface AddCartItemRequest {
  menuItemId: string;
  quantity: number;
}

export function getCart() {
  return apiClient<CartResponse>('/cart');
}

export function addCartItem(item: AddCartItemRequest) {
  return apiClient<CartResponse>('/cart', {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export function setCartItemQuantity(
  menuItemId: string,
  quantity: number,
) {
  return apiClient<CartResponse>(`/cart/${encodeURIComponent(menuItemId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}
