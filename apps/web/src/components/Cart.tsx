import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useRef } from "react";
import { getCart, setCartItemQuantity } from "../api/cartApi";
import { useAuth } from "../auth/AuthContext";
import { getAddress } from "../api/address";
import { CreateOrder, placeOrder } from "../api/orderApi";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Cart({ isOpen, onClose }: CartProps) {
  const { status: authStatus, user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const quantityMutation = useMutation({
    mutationFn: ({
      menuItemId,
      quantity,
    }: {
      menuItemId: string;
      quantity: number;
    }) => setCartItemQuantity(menuItemId, quantity),
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(["cart", user?.id], updatedCart);
    },
  });
  const placeOrderMutation = useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: CreateOrder;
      idempotencyKey: string;
    }) => placeOrder(payload, idempotencyKey),

    // onMutate: async () => {
    //   await queryClient.cancelQueries({
    //     queryKey: ["cart", user?.id]
    //   })
    //   const previousCart = queryClient.getQueryData<CartResponse>(
    //     ["cart", user?.id]
    //   )

    //   queryClient.setQueryData<CartResponse>(
    //     ["cart", user?.id],
    //     (cart:CartResponse|undefined) => cart ? { ...cart, items: [] } : cart,
    //   )
    //   return { previousCart }
    // },

    onError: (_error, _variables, context) => {
      toast.error("Could not place order")
    },
    onSuccess: () => {
      idempotencyKeyRef.current = null;
      queryClient.invalidateQueries({
        queryKey: ["cart", user?.id],
      });
      toast.success("Order placed!")
      navigate('/menu')
    },
  });
  const cartQuery = useQuery({
    queryKey: ["cart", user?.id],
    queryFn: getCart,
    enabled: authStatus === "authenticated" && Boolean(user),
  });

  const addressQuery = useQuery({
    queryKey: ["address", user?.id],
    queryFn: getAddress,
    enabled: authStatus === "authenticated" && Boolean(user),
  });


  const addressData = addressQuery.data;
  const addresses = Array.isArray(addressData)
    ? addressData
    : addressData
      ? [addressData]
      : [];

  useEffect(() => {
    const addresses = Array.isArray(addressData)
      ? addressData
      : addressData
        ? [addressData]
        : [];

    if (addresses.length === 0) {
      setSelectedAddressId(null);
      return;
    }

    const selectedAddressExists = addresses.some(
      (address) => address._id === selectedAddressId,
    );
    if (!selectedAddressExists) {
      const defaultAddress = addresses.find((address) => address.isDefault);
      setSelectedAddressId(defaultAddress?._id ?? addresses[0]._id);
    }
  }, [addressData, selectedAddressId]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const items = cartQuery.data?.items ?? [];
  const total = items.reduce(
    (sum, item) => sum + (item.menuItemId?.price ?? 0) * item.quantity,
    0,
  );

  const handlePlaceorder = () => {
    if (authStatus !== "authenticated" || !selectedAddressId || placeOrderMutation.isPending) {
      return;
    }
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    const orderItems = items.filter(({ menuItemId }) => menuItemId !== null).map(({ menuItemId, quantity }) => ({
      menuItemId: menuItemId!._id,
      quantity
    }))
    placeOrderMutation.mutate({
      idempotencyKey: idempotencyKeyRef.current,
      payload: {
        items: orderItems,
        orderType: "delivery"
      },
    },

    )
  }

  return (
    <>
      {isOpen ? (
        <button
          type="button"
          aria-label="Close cart"
          className="fixed inset-0 z-40 cursor-default border-0 bg-black/40"
          onClick={onClose}
        />
      ) : null}
      <main
        role="dialog"
        aria-modal={isOpen}
        aria-label="Your cart"
        aria-hidden={!isOpen}
        className={`
          fixed right-0 top-0 z-50
          h-dvh w-full max-w-[440px]
          overflow-y-auto bg-[#F7F5ED]
          px-6 py-8 shadow-2xl
          transition-transform duration-300
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        <div className="mb-8 flex items-center justify-between">
          <h2 className="font-serif text-3xl text-[#2D5A43]">
            Your Cart
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="text-2xl text-[#2D5A43]"
            aria-label="Close cart"
          >
            ✕
          </button>
        </div>

        {authStatus === "loading" ? (
          <p>Checking your session…</p>
        ) : authStatus !== "authenticated" ? (
          <p>Please sign in to view your cart.</p>
        ) : cartQuery.isPending ? (
          <p>Loading cart…</p>
        ) : cartQuery.isError ? (
          <p role="alert">Could not load cart: {cartQuery.error.message}</p>
        ) : (
          <>
            <h4>Deliver To</h4>
            <div>
              {addressQuery.isPending ? (
                <p className="mt-[16px] text-[13px] text-[#777b72]">
                  Loading addresses…
                </p>
              ) : addressQuery.isError ? (
                <p role="alert" className="mt-[16px] text-[13px] text-[#777b72]">
                  Could not load addresses: {addressQuery.error.message}
                </p>
              ) : addresses.length === 0 ? (
                <p className="mt-[16px] text-[13px] text-[#777b72]">
                  No saved address. Please add one before placing the order.
                </p>
              ) : (
                <div className="mt-[12px]">
                  <label
                    htmlFor="delivery-address"
                    className="mb-[6px] block text-[12px] font-semibold"
                  >
                    Delivery address
                  </label>
                  <select
                    id="delivery-address"
                    name="delivery-address"
                    value={selectedAddressId ?? ""}
                    onChange={(event) => setSelectedAddressId(event.target.value)}
                    className="w-full rounded-[3px] border border-solid border-line bg-white px-[12px] py-[11px] text-[13px] outline-none focus:border-green focus:ring-1 focus:ring-green"
                  >
                    {addresses.map((address) => (
                      <option key={address._id} value={address._id}>
                        {address.fullName} - {address.label} - {address.addressLine1},
                        {" "}{address.city}, {address.state} {address.postalCode}
                        {address.isDefault ? " (Default)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            {items.length === 0 ? (
              <p className="mt-[16px] text-[13px] text-[#777b72]">
                Your cart is empty.
              </p>
            ) : (
              <>
                <ul className="mt-[20px] list-none border-y border-solid border-line p-0">
                  {items.map(({ menuItemId, quantity }) =>
                    menuItemId ? (
                      <li
                        className="flex items-center justify-between gap-[16px] border-b border-solid border-line py-[14px] last:border-b-0"
                        key={menuItemId._id}
                      >
                        <div>
                          <span className="block font-medium">{menuItemId.name}</span>
                          <span className="text-[12px] text-[#777b72]">
                            {currencyFormatter.format(menuItemId.price)}
                          </span>
                        </div>
                        <div className="flex items-center gap-[10px]">
                          <button
                            type="button"
                            aria-label={`Decrease ${menuItemId.name} quantity`}
                            disabled={quantityMutation.isPending}
                            onClick={() => quantityMutation.mutate({
                              menuItemId: menuItemId._id,
                              quantity: quantity - 1,
                            })}
                            className="h-[32px] w-[32px] rounded-full border border-solid border-line bg-white"
                          >
                            −
                          </button>
                          <span className="min-w-[20px] text-center">{quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${menuItemId.name} quantity`}
                            disabled={quantityMutation.isPending}
                            onClick={() => quantityMutation.mutate({
                              menuItemId: menuItemId._id,
                              quantity: quantity + 1,
                            })}
                            className="h-[32px] w-[32px] rounded-full border border-solid border-line bg-white"
                          >
                            +
                          </button>
                        </div>
                      </li>
                    ) : null,
                  )}
                </ul>
                <div className="mt-[26px] flex flex-col items-stretch gap-[16px] sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-[10px]">
                    <label
                      htmlFor="payment-method"
                      className="text-[13px] font-semibold"
                    >
                      Pay:
                    </label>
                    <select
                      id="payment-method"
                      name="payment-method"
                      className="rounded-[3px] border border-solid border-line bg-white px-[12px] py-[11px] text-[13px] outline-none focus:border-green focus:ring-1 focus:ring-green"
                    >
                      <option value="cod">COD</option>
                      <option value="upi">UPI</option>
                    </select>
                  </div>
                  <button className="inline-flex items-center gap-[24px] rounded-[3px] bg-green px-[17px] py-[13px] text-[12px] font-semibold text-white no-underline transition duration-[160ms] hover:-translate-y-px hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 motion-reduce:transition-none" onClick={handlePlaceorder} disabled={placeOrderMutation.isPending}>
                    {
                      placeOrderMutation.isPending ? "Placing Order..." :
                        `${currencyFormatter.format(total)} Place Order`
                    }
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
