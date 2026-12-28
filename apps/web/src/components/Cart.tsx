import { useQuery } from "@tanstack/react-query";
import { getCart } from "../api/cartApi";
import { useAuth } from "../auth/AuthContext";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export default function Cart() {
  const { status: authStatus, user } = useAuth();
  const cartQuery = useQuery({
    queryKey: ["cart", user?.id],
    queryFn: getCart,
    enabled: authStatus === "authenticated" && Boolean(user),
  });

  if (authStatus === "loading") return <p>Checking your session…</p>;
  if (authStatus !== "authenticated") {
    return <p>Please sign in to view your cart.</p>;
  }
  if (cartQuery.isPending) return <p>Loading cart…</p>;
  if (cartQuery.isError) {
    return (
      <p role="alert">Could not load cart: {cartQuery.error.message}</p>
    );
  }

  const items = cartQuery.data.items;
  const total = items.reduce(
    (sum, item) => sum + (item.menuItemId?.price ?? 0) * item.quantity,
    0,
  );

  return (
    <main className="mx-auto min-h-[calc(100vh-66px)] w-[calc(100%-36px)] max-w-[800px] py-[32px] sm:min-h-[calc(100vh-78px)] sm:w-[calc(100%-64px)] sm:py-[48px]">
      <h1 className="m-0 font-serif text-[32px] font-medium">Your cart</h1>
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
                  <span>{menuItemId.name} × {quantity}</span>
                  <span>
                    {currencyFormatter.format(menuItemId.price * quantity)}
                  </span>
                </li>
              ) : null,
            )}
          </ul>
          <p className="mt-[18px] text-right text-[16px] font-bold">
            Total: {currencyFormatter.format(total)}
          </p>
        </>
      )}
    </main>
  );
}
