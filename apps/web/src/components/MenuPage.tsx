import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "../api/apiClient";
import { addCartItem, getCart, setCartItemQuantity } from "../api/cartApi";
import { useAuth } from "../auth/AuthContext";

interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  available: boolean;
  isVeg?: boolean;
  imageUrl?: string;
}

interface MenuResponse {
  data: MenuItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}


const PAGE_SIZE = 9;
const DEBOUNCE_MS = 300;
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
const FALLBACK_PHOTOS = [
  "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=85",
];


function useDebouncedValue(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timeout);
  }, [value, delay]);

  return debouncedValue;
}

function createMenuUrl(search: string, category: string, page: number) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  return `/menu?${params.toString()}`;
}

function MenuSkeleton() {
  return (
    <div
      className="mt-[20px] grid grid-cols-2 gap-[14px] sm:mt-[28px] sm:grid-cols-3 sm:gap-x-[22px] sm:gap-y-[25px] max-[380px]:grid-cols-1"
      role="status"
      aria-label="Loading menu items"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          className="overflow-hidden rounded-[5px] border border-solid border-[#eae9e2] bg-white"
          key={index}
          aria-hidden="true"
        >
          <SkeletonBlock className="h-[clamp(125px,35vw,185px)] sm:h-[185px] md:h-[220px] max-[380px]:h-[210px]" />
          <div className="p-[12px] sm:p-[15px_13px_13px] md:p-[17px]">
            <SkeletonBlock className="mt-0 h-[10px] w-[30%] rounded-[3px]" />
            <SkeletonBlock className="mt-[15px] h-[17px] w-[68%] rounded-[3px]" />
            <SkeletonBlock className="mt-[13px] h-[10px] rounded-[3px]" />
            <SkeletonBlock className="mt-[21px] h-[10px] w-[43%] rounded-[3px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonBlock({ className }: { className: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#eeeee9] ${className}`}>
      <span className="absolute inset-0 animate-shimmer bg-[linear-gradient(90deg,transparent,#f8f8f5,transparent)] motion-reduce:animate-none" />
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      className="h-[18px] w-[18px] shrink-0 fill-none stroke-[#7c8177] [stroke-linecap:round] [stroke-width:1.7]"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.2 4.2" />
    </svg>
  );
}

function MenuCard({
  item,
  index,
  quantity,
  cartUpdating,
  onAdd,
  onIncrement,
  onDecrement,
}: {
  item: MenuItem;
  index: number;
  quantity: number;
  cartUpdating: boolean;
  onAdd: (item: MenuItem) => void;
  onIncrement: (item: MenuItem) => void;
  onDecrement: (item: MenuItem) => void;
}) {
  return (
    <article className="group min-w-0 overflow-hidden rounded-[5px] border border-solid border-[#eae9e2] bg-white transition-[box-shadow,transform] duration-[180ms] hover:-translate-y-[3px] hover:shadow-[0_12px_30px_rgba(33,43,31,0.08)] motion-reduce:transition-none">
      <div className="relative h-[clamp(125px,35vw,185px)] overflow-hidden bg-[#e6e8dc] sm:h-[185px] md:h-[220px] max-[380px]:h-[210px]">
        <img
          className={`block h-full w-full object-cover transition-transform duration-[250ms] group-hover:scale-[1.035] motion-reduce:transition-none${item.available ? "" : " saturate-[0.55]"}`}
          src={item.imageUrl || FALLBACK_PHOTOS[index % FALLBACK_PHOTOS.length]}
          alt={item.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.visibility = "hidden";
          }}
        />
        {item.isVeg && (
          <span
            className="absolute left-[9px] top-[9px] inline-flex items-center gap-[6px] rounded-[3px] bg-[rgba(255,255,255,0.94)] px-[7px] py-[6px] text-[9px] font-semibold text-[#3e6045] sm:left-[13px] sm:top-[13px] sm:px-[9px] sm:py-[7px] sm:text-[10px]"
            aria-label="Vegetarian"
          >
            <span
              className="relative grid h-[10px] w-[10px] place-items-center rounded-[2px] border border-solid border-[#4f7a53] after:h-[4px] after:w-[4px] after:rounded-full after:bg-[#4f7a53] after:content-['']"
              aria-hidden="true"
            />
            Veg
          </span>
        )}
        {!item.available && (
          <span className="absolute right-[9px] top-[9px] inline-flex items-center gap-[6px] rounded-[3px] bg-[rgba(255,255,255,0.94)] px-[7px] py-[6px] text-[9px] font-semibold text-[#72483e] sm:right-[13px] sm:top-[13px] sm:px-[9px] sm:py-[7px] sm:text-[10px]">
            Sold out
          </span>
        )}
      </div>
      <div className="p-[12px_11px_11px] sm:p-[15px_13px_13px] md:p-[17px_17px_14px]">
        <div className="flex flex-col gap-[5px] sm:flex-row sm:items-start sm:justify-between sm:gap-[12px] max-[380px]:flex-row max-[380px]:items-center">
          <h3 className="m-0 font-serif text-[17px] font-medium leading-[1.2] sm:text-[18px] md:text-[20px]">
            {item.name}
          </h3>
          <span className="shrink-0 pt-[3px] text-[12px] font-bold text-green sm:text-[13px]">
            {currencyFormatter.format(item.price)}
          </span>
        </div>
        <p className="my-[9px] mb-[13px] min-h-0 text-[10px] leading-[1.7] text-[#777b72] sm:my-[10px] sm:mb-[16px] sm:min-h-[39px] sm:text-[11px]">
          {item.description || "Made fresh with thoughtfully sourced ingredients."}
        </p>
        {item.available && (
          <div className="mb-[12px] flex min-h-[34px] items-center">
            {quantity === 0 ? (
              <button
                className="min-h-[34px] rounded-[3px] border border-solid border-green bg-green px-[13px] text-[11px] font-semibold text-white transition-colors hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                type="button"
                onClick={() => onAdd(item)}
                disabled={cartUpdating}
                aria-label={`Add ${item.name} to cart`}
              >
                ADD
              </button>
            ) : (
              <div className="inline-flex min-h-[34px] items-center gap-[12px] rounded-[3px] border border-solid border-[#e1e2d9] px-[6px]">
                <button
                  className="grid h-[26px] w-[26px] place-items-center rounded-[3px] border-0 bg-[#f2f3ed] text-[16px] text-green hover:bg-[#e8eddd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
                  type="button"
                  onClick={() => onDecrement(item)}
                  disabled={cartUpdating}
                  aria-label={`Decrease ${item.name} quantity`}
                >
                  −
                </button>
                <span className="min-w-[16px] text-center text-[12px] font-semibold" aria-live="polite">
                  {quantity}
                </span>
                <button
                  className="grid h-[26px] w-[26px] place-items-center rounded-[3px] border-0 bg-[#f2f3ed] text-[16px] text-green hover:bg-[#e8eddd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
                  type="button"
                  onClick={() => onIncrement(item)}
                  disabled={cartUpdating}
                  aria-label={`Increase ${item.name} quantity`}
                >
                  +
                </button>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-col items-start gap-[7px] border-t border-solid border-[#efeee9] pt-[12px] text-[9px] text-[#8a8e83] md:flex-row md:items-center md:justify-between md:gap-[10px] md:text-[10px] max-[380px]:flex-row max-[380px]:items-center">
          <span className="font-semibold text-[#62685d]">{item.category}</span>
          {item.available ? (
            <span className="inline-flex items-center gap-[5px]">
              <span className="h-[6px] w-[6px] rounded-full bg-[#79a06d]" aria-hidden="true" />
              Made fresh today
            </span>
          ) : (
            <span className="text-[#9b695b]">Currently unavailable</span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function MenuPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const { status: authStatus, user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const cartQueryKey = ["cart", user?.id];
  const debouncedSearch = useDebouncedValue(search.trim(), DEBOUNCE_MS);

  const cartQuery = useQuery({
    queryKey: cartQueryKey,
    queryFn: getCart,
    enabled: authStatus === "authenticated" && Boolean(user),
  });
  const addCartMutation = useMutation({
    mutationFn: addCartItem,
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(cartQueryKey, updatedCart);
    },
  });
  const quantityMutation = useMutation({
    mutationFn: ({
      menuItemId,
      quantity,
    }: {
      menuItemId: string;
      quantity: number;
    }) => setCartItemQuantity(menuItemId, quantity),
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(cartQueryKey, updatedCart);
    },
  });

  const categoriesQuery = useQuery({
    queryKey: ["menu-categories"],
    queryFn: () => apiClient<MenuResponse>("/menu?page=1&limit=100"),
  });

  const menuQuery = useQuery({
    queryKey: ["menu", debouncedSearch, category, page],
    queryFn: () =>
      apiClient<MenuResponse>(createMenuUrl(debouncedSearch, category, page)),
    placeholderData: (previousData) => previousData,
  });

  const categories = Array.from(
    new Set((categoriesQuery.data?.data || []).map((item) => item.category)),
  ).sort((first, second) => first.localeCompare(second));
  const items = menuQuery.data?.data || [];
  const pagination = menuQuery.data?.pagination;
  const cartLines = cartQuery.data?.items ?? [];
  const cartQuantities = new Map<string, number>();
  cartLines.forEach(({ menuItemId, quantity }) => {
    if (menuItemId) cartQuantities.set(menuItemId._id, quantity);
  });
  const cartItemCount = cartLines.reduce((count, line) => count + line.quantity, 0);
  const cartTotal = cartLines.reduce(
    (total, line) => total + (line.menuItemId?.price ?? 0) * line.quantity,
    0,
  );
  const cartUpdating =
    (authStatus === "authenticated" && cartQuery.isPending) ||
    addCartMutation.isPending ||
    quantityMutation.isPending;
  const cartMutationError = addCartMutation.error ?? quantityMutation.error;

  function addToCart(item: MenuItem) {
    if (authStatus !== "authenticated") {
      navigate("/login");
      return;
    }
    addCartMutation.mutate({ menuItemId: item._id, quantity: 1 });
  }

  function changeCartQuantity(item: MenuItem, change: number) {
    if (authStatus !== "authenticated") {
      navigate("/login");
      return;
    }
    quantityMutation.mutate({
      menuItemId: item._id,
      quantity: Math.max(0, (cartQuantities.get(item._id) ?? 0) + change),
    });
  }

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  return (
    <div className={`min-h-screen bg-paper text-ink${cartItemCount > 0 ? " pb-[76px] sm:pb-[84px]" : ""}`}>
      <main>
        <section className="overflow-hidden bg-[#f4f2e9]" aria-labelledby="hero-title">
          <div className="relative mx-auto grid min-h-0 w-[calc(100%-36px)] max-w-[520px] grid-cols-1 items-center gap-y-[34px] pt-[53px] pb-[49px] sm:w-[calc(100%-64px)] sm:max-w-[1200px] sm:min-h-[450px] sm:grid-cols-[0.91fr_1.09fr] sm:gap-x-[30px] sm:gap-y-0 sm:pt-[44px] sm:pb-[52px] md:min-h-[510px] md:gap-x-[55px]">
            <div className="relative z-[1] p-0 sm:pt-[15px] sm:pb-[7px] sm:pl-[12px]">
              <p className="m-0 flex items-center gap-[9px] text-[10px] font-bold leading-[1.4] tracking-[1.6px] text-green">
                <span className="h-[7px] w-[7px] rounded-full bg-[#8b9d5c]" aria-hidden="true" />
                GOOD FOOD, GROWN CLOSE
              </p>
              <h1 className="my-[17px] mt-[17px] max-w-[450px] font-serif text-[clamp(47px,11vw,64px)] font-medium leading-[0.99] tracking-[-2.8px] sm:mt-[22px] sm:mb-[17px] sm:max-w-[500px] sm:text-[clamp(43px,6vw,59px)] sm:tracking-[-3.6px] md:text-[clamp(47px,5.2vw,70px)]" id="hero-title">
                A little more
                <br />
                <em className="font-normal text-green">good</em> in every day.
              </h1>
              <p className="m-0 max-w-[410px] text-[13px] leading-[1.8] text-[#696d64] sm:max-w-[375px] sm:text-[14px]">
                Seasonal plates, honest ingredients, and the kind of food that
                brings everyone to the table.
              </p>
              <a className="mt-[26px] inline-flex items-center gap-[24px] rounded-[3px] bg-green px-[17px] py-[13px] text-[12px] font-semibold text-white no-underline transition duration-[160ms] hover:-translate-y-px hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 motion-reduce:transition-none" href="#menu">
                Explore the menu <span className="text-[16px] leading-[10px]" aria-hidden="true">↓</span>
              </a>
              <div className="mt-[25px] flex items-center gap-[11px] sm:mt-[38px]">
                <span className="inline-grid h-[34px] w-[34px] place-items-center rounded-full bg-[#e8ead9] text-[19px] text-green" aria-hidden="true">
                  ✳
                </span>
                <span>
                  <strong className="block text-[11px] font-bold">Thoughtfully made</strong>
                  <small className="mt-[4px] block text-[10px] text-[#777b72]">Fresh from our kitchen, every day</small>
                </span>
              </div>
            </div>
            <div className="relative mx-auto h-[min(77vw,340px)] w-[calc(100%-20px)] rounded-[46%_46%_3px_3px] bg-[#d9dfc4] sm:h-[340px] sm:w-auto sm:rounded-[48%_48%_3px_3px] md:h-[398px]">
              <img
                className="block h-full w-full rounded-[inherit] object-cover object-center"
                src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1400&q=90"
                alt="A fresh seasonal meal with vegetables and grains"
                fetchPriority="high"
              />
              <div className="absolute right-[-15px] bottom-[17px] flex h-[112px] w-[112px] rotate-[8deg] flex-col items-center justify-center gap-[8px] rounded-full border-[5px] border-solid border-[#f4f2e9] bg-lime text-center font-serif text-[12px] leading-[1.25] text-green-dark sm:right-[-13px] sm:bottom-[32px] sm:h-[125px] sm:w-[125px] sm:border-[7px] sm:text-[13px] md:right-[-22px] md:h-[148px] md:w-[148px] md:text-[15px]">
                <span className="font-sans text-[22px]" aria-hidden="true">
                  ✳
                </span>
                <span>
                  Local ingredients.
                  <br />
                  Lots of love.
                </span>
              </div>
              <span className="absolute bottom-[-21px] left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] tracking-[1.7px] text-[#70746a] sm:bottom-[-24px] sm:text-[9px]">
                A GOOD THING, MADE DAILY
              </span>
            </div>
            <span className="absolute right-[-45px] bottom-[10px] text-[100px] leading-none text-[#dce3c8] sm:right-[-78px] sm:text-[140px]" aria-hidden="true">✳</span>
          </div>
        </section>

        <section className="scroll-mt-[28px] py-[60px] pb-[64px] sm:py-[82px] sm:pb-[90px]" id="menu" aria-labelledby="menu-title">
          <div className="mx-auto w-[calc(100%-36px)] max-w-[520px] sm:w-[calc(100%-64px)] sm:max-w-[1200px]">
            <div className="flex flex-col items-stretch gap-[21px] sm:flex-row sm:items-end sm:justify-between sm:gap-[32px]">
              <div>
                <p className="m-0 flex items-center gap-[9px] text-[10px] font-bold leading-[1.4] tracking-[1.6px] text-[#8a8d7c]">FROM OUR KITCHEN</p>
                <h2 className="mt-[12px] mb-[7px] font-serif text-[clamp(34px,8vw,42px)] font-medium leading-[1.1] tracking-[-1.7px] sm:text-[clamp(34px,4vw,46px)]" id="menu-title">
                  Made for the moment.
                </h2>
                <p className="m-0 text-[13px] leading-[1.6] text-muted">
                  Find your new favorite, made with what’s good right now.
                </p>
              </div>
              <div className="flex h-[46px] w-full flex-[0_0_46px] items-center gap-[10px] rounded-[4px] border border-solid border-[#e0e1d8] bg-white px-[13px] transition-[border-color,box-shadow] duration-[160ms] focus-within:border-[#8aa18b] focus-within:shadow-[0_0_0_3px_rgba(49,93,66,0.08)] sm:w-[min(300px,100%)] sm:flex-[0_0_300px] motion-reduce:transition-none">
                <SearchIcon />
                <label className="sr-only" htmlFor="menu-search">
                  Search the menu
                </label>
                <input
                  className="min-w-0 w-full border-0 bg-transparent p-0 text-[12px] text-ink outline-none placeholder:text-[#989b93] [&::-webkit-search-cancel-button]:hidden"
                  id="menu-search"
                  type="search"
                  placeholder="Search dishes..."
                  value={search}
                  onChange={(event) => updateSearch(event.target.value)}
                  autoComplete="off"
                />
                {search && (
                  <button
                    className="inline-grid h-[24px] w-[24px] shrink-0 place-items-center rounded-full border-0 bg-[#f0f1ec] text-[18px] leading-none text-[#62685f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                    type="button"
                    onClick={() => updateSearch("")}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <div className="mt-[20px] flex min-h-[65px] flex-col items-start gap-0 border-y border-solid border-line sm:mt-[26px] sm:min-h-[75px] sm:flex-row sm:items-center sm:justify-between sm:gap-[18px]">
              <div className="flex w-full min-w-0 items-center gap-[7px] overflow-x-auto py-[13px] pb-[8px] [scrollbar-width:thin] sm:w-auto sm:gap-[8px] sm:pb-[13px]" role="group" aria-label="Filter by category">
                <button
                  className={`shrink-0 rounded-full border border-solid px-[14px] text-[11px] transition-colors duration-[150ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 ${category === ""
                    ? "min-h-[34px] border-green bg-green text-white hover:border-green hover:bg-green"
                    : "min-h-[34px] border-[#e4e5dc] bg-transparent text-[#62675e] hover:border-[#9eae9c] hover:text-green"
                    }`}
                  type="button"
                  aria-pressed={category === ""}
                  onClick={() => updateCategory("")}
                >
                  Everything
                </button>
                {categories.map((itemCategory) => (
                  <button
                    className={`shrink-0 rounded-full border border-solid px-[14px] text-[11px] transition-colors duration-[150ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 ${category === itemCategory
                      ? "min-h-[34px] border-green bg-green text-white hover:border-green hover:bg-green"
                      : "min-h-[34px] border-[#e4e5dc] bg-transparent text-[#62675e] hover:border-[#9eae9c] hover:text-green"
                      }`}
                    type="button"
                    aria-pressed={category === itemCategory}
                    key={itemCategory}
                    onClick={() => updateCategory(itemCategory)}
                  >
                    {itemCategory}
                  </button>
                ))}
              </div>
              {pagination && (
                <p className="m-0 shrink-0 pb-[11px] text-[10px] text-[#777b72] sm:pb-0 sm:text-[11px]" aria-live="polite">
                  {pagination.total} {pagination.total === 1 ? "dish" : "dishes"}
                </p>
              )}
            </div>

            {categoriesQuery.isError && (
              <p className="mt-[18px] mb-0 rounded-[4px] border border-solid border-[#ead9ab] bg-[#fff9e9] px-[15px] py-[12px] text-[12px] text-[#6b5522]" role="status">
                Category filters couldn’t be loaded. You can still browse and
                search the menu.
              </p>
            )}
            {authStatus === "authenticated" && cartQuery.isError && (
              <p className="mt-[18px] mb-0 rounded-[4px] border border-solid border-[#e6cfc6] bg-[#fff9f6] px-[15px] py-[12px] text-[12px] text-[#72483e]" role="alert">
                Could not load your cart: {cartQuery.error.message}
              </p>
            )}
            {cartMutationError && (
              <p className="mt-[18px] mb-0 rounded-[4px] border border-solid border-[#e6cfc6] bg-[#fff9f6] px-[15px] py-[12px] text-[12px] text-[#72483e]" role="alert">
                Could not update your cart: {cartMutationError.message}
              </p>
            )}

            {menuQuery.isPending ? (
              <MenuSkeleton />
            ) : menuQuery.isError ? (
              <div className="mt-[28px] flex min-h-[300px] flex-col items-center justify-center rounded-[5px] border border-dashed border-[#e6cfc6] bg-[#fff9f6] px-[20px] py-[48px] text-center" role="alert">
                <span className="inline-grid h-[44px] w-[44px] place-items-center rounded-full bg-[#f3e5df] font-serif text-[25px] text-[#9a5948]" aria-hidden="true">!</span>
                <h3 className="mt-[16px] mb-[7px] font-serif text-[23px] font-medium">We couldn’t load the menu.</h3>
                <p className="m-0 max-w-[370px] text-[12px] leading-[1.7] text-[#777b72]">Please check your connection and try again.</p>
                <button
                  className="mt-[19px] rounded-[3px] border border-solid border-green bg-green px-[16px] py-[10px] text-[11px] font-semibold text-white hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                  type="button"
                  onClick={() => void menuQuery.refetch()}
                >
                  Try again
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="mt-[28px] flex min-h-[300px] flex-col items-center justify-center rounded-[5px] border border-dashed border-[#dfe1d7] bg-[#f8f8f3] px-[20px] py-[48px] text-center">
                <span className="inline-grid h-[44px] w-[44px] place-items-center rounded-full bg-[#e9eddd] font-serif text-[25px] text-green" aria-hidden="true">⌕</span>
                <h3 className="mt-[16px] mb-[7px] font-serif text-[23px] font-medium">
                  {debouncedSearch || category
                    ? "Nothing on the menu just yet."
                    : "Our menu is getting ready."}
                </h3>
                <p className="m-0 max-w-[370px] text-[12px] leading-[1.7] text-[#777b72]">
                  {debouncedSearch || category
                    ? "Try another search or clear your filters to see what’s cooking."
                    : "Please check back soon for something delicious."}
                </p>
                {(debouncedSearch || category) && (
                  <button
                    className="mt-[19px] rounded-[3px] border border-solid border-green bg-transparent px-[16px] py-[10px] text-[11px] font-semibold text-green hover:bg-[#eef1e7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                    type="button"
                    onClick={() => {
                      updateSearch("");
                      updateCategory("");
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="mt-[20px] grid grid-cols-2 gap-[14px] sm:mt-[28px] sm:grid-cols-3 sm:gap-x-[22px] sm:gap-y-[25px] max-[380px]:grid-cols-1">
                  {items.map((item, index) => (
                    <MenuCard
                      item={item}
                      index={index}
                      key={item._id}
                      quantity={cartQuantities.get(item._id) ?? 0}
                      cartUpdating={cartUpdating}
                      onAdd={addToCart}
                      onIncrement={(cartItem) => changeCartQuantity(cartItem, 1)}
                      onDecrement={(cartItem) => changeCartQuantity(cartItem, -1)}
                    />
                  ))}
                </div>
                {pagination && pagination.totalPages > 1 && (
                  <nav className="mt-[38px] flex items-center justify-center gap-[25px] text-[11px] text-[#777b72]" aria-label="Menu pages">
                    <button
                      className="rounded-[3px] border border-solid border-[#e1e2d9] bg-white px-[12px] py-[9px] text-[11px] text-green hover:border-[#8fa68f] hover:bg-[#f5f7f1] disabled:cursor-not-allowed disabled:text-[#afb1a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                      type="button"
                      onClick={() => setPage((current) => current - 1)}
                      disabled={page <= 1 || menuQuery.isFetching}
                    >
                      <span aria-hidden="true">←</span> Previous
                    </button>
                    <span className="text-center">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      className="rounded-[3px] border border-solid border-[#e1e2d9] bg-white px-[12px] py-[9px] text-[11px] text-green hover:border-[#8fa68f] hover:bg-[#f5f7f1] disabled:cursor-not-allowed disabled:text-[#afb1a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                      type="button"
                      onClick={() => setPage((current) => current + 1)}
                      disabled={
                        page >= pagination.totalPages || menuQuery.isFetching
                      }
                    >
                      Next <span aria-hidden="true">→</span>
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </section>

        <section className="flex min-h-[120px] flex-wrap items-center justify-center gap-x-[10px] gap-y-[8px] bg-[#e8eddd] px-[24px] py-[27px] text-center sm:min-h-[125px] sm:flex-nowrap sm:gap-[15px]" id="our-story">
          <span className="text-[21px] text-green sm:text-[27px]" aria-hidden="true">✳</span>
          <p className="m-0 max-w-[290px] font-serif text-[clamp(17px,2.5vw,23px)] sm:max-w-none">
            Good food should feel good, too. <span className="italic text-green">That’s our whole thing.</span>
          </p>
          <span className="w-full text-[8px] tracking-[1.1px] text-[#737b68] sm:ml-[20px] sm:w-auto">
            GROWN WITH CARE · SERVED WITH JOY
          </span>
        </section>
      </main>

      {cartItemCount > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-20 border-t border-solid border-[#e1e2d9] bg-white shadow-[0_-8px_24px_rgba(33,43,31,0.08)]"
          role="status"
          aria-live="polite"
          aria-label="Cart total"
        >
          <div className="mx-auto flex min-h-[76px] w-[calc(100%-36px)] max-w-[520px] items-center justify-between gap-[16px] sm:min-h-[84px] sm:w-[calc(100%-64px)] sm:max-w-[1200px]">
            <div>
              <p className="m-0 text-[12px] font-semibold text-ink">Your cart</p>
              <p className="mt-[4px] mb-0 text-[10px] text-[#777b72]">
                {cartItemCount} {cartItemCount === 1 ? "item" : "items"}
              </p>
            </div>
            <p className="m-0 text-[15px] font-bold text-green" aria-label={`Total ${currencyFormatter.format(cartTotal)}`}>
              {currencyFormatter.format(cartTotal)}
            </p>
          </div>
        </div>
      )}

      <footer className="mx-auto flex min-h-[106px] w-[calc(100%-36px)] max-w-[520px] flex-wrap items-center justify-center gap-x-[18px] gap-y-[6px] py-[17px] sm:w-[calc(100%-64px)] sm:max-w-[1200px] sm:min-h-[90px] sm:flex-nowrap sm:justify-between sm:gap-[20px] sm:py-0">
        <Link className="inline-flex items-center gap-[9px] text-ink no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2" to="/">
          <span className="inline-grid h-[29px] w-[29px] place-items-center rounded-full bg-[#e5edcf]" aria-hidden="true">
            <svg className="h-[23px] w-[23px] fill-none stroke-green [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.7]" viewBox="0 0 36 36">
              <path d="M28.9 6.8C18.2 7.2 9.2 10.2 8.2 18.1c-.5 4.4 2.5 7 6.2 6.5 7.2-1 10.7-8.9 14.5-17.8Z" />
              <path d="M7.2 29.2c3.5-7 9-11.3 16.2-15.1" />
            </svg>
          </span>
          <span className="font-serif text-[18px] font-bold tracking-[-1.1px]">
            gather<span className="mx-[2px] font-normal italic text-[#7a9662]">&</span>grain
          </span>
        </Link>
        <p className="m-0 hidden text-[10px] text-[#85887f] sm:block">Good things grow around the table.</p>
        <span className="text-[10px] text-[#85887f]">© 2026 Gather & Grain</span>
      </footer>
    </div>
  );
}
