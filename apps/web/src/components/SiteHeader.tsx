import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { getCart } from "../api/cartApi";

interface SiteHeaderProps {
  onOpenCart: () => void;
}

export default function SiteHeader({ onOpenCart }: SiteHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, status, signOut } = useAuth();
  const queryClient = useQueryClient();
  const cartQuery = useQuery({
    queryKey: ["cart", user?.id],
    queryFn: getCart,
    enabled: status === "authenticated" && Boolean(user),
  });
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const firstLetter = user?.name.charAt(0).toUpperCase() || "?";
  const cartCount =
    cartQuery.data?.items.reduce((count, item) => count + item.quantity, 0) ?? 0;
  const isMenuPage =
    location.pathname === "/" || location.pathname === "/menu";
  const guestAction =
    location.pathname === "/login"
      ? { label: "Create account", to: "/register" }
      : location.pathname === "/register"
        ? { label: "Sign in", to: "/login" }
        : { label: "Sign in", to: "/login" };

  useEffect(() => {
    if (!accountMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !accountMenuRef.current?.contains(event.target)
      ) {
        setAccountMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
        accountButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  async function handleLogout() {
    const userId = user?.id;
    const error = await signOut();
    if (userId) {
      queryClient.removeQueries({ queryKey: ["cart", userId] });
    }
    navigate("/login", {
      replace: true,
      state: error ? { logoutError: error } : undefined,
    });
  }

  return (
    <header className="h-[66px] border-b border-solid border-[rgba(32,37,31,0.08)] bg-[rgba(251,250,247,0.96)] sm:h-[78px]">
      <div className="relative mx-auto flex h-full w-[calc(100%-36px)] max-w-[520px] items-center justify-between sm:w-[calc(100%-64px)] sm:max-w-[1200px]">
        <Link
          className="inline-flex items-center gap-[9px] text-ink no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
          to="/"
          aria-label="Gather and Grain home"
        >
          <span className="inline-grid h-[34px] w-[34px] place-items-center rounded-full bg-[#e5edcf]">
            <svg className="h-[27px] w-[27px] fill-none stroke-green [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.7]" viewBox="0 0 36 36" aria-hidden="true">
              <path d="M28.9 6.8C18.2 7.2 9.2 10.2 8.2 18.1c-.5 4.4 2.5 7 6.2 6.5 7.2-1 10.7-8.9 14.5-17.8Z" />
              <path d="M7.2 29.2c3.5-7 9-11.3 16.2-15.1" />
            </svg>
          </span>
          <span className="font-serif text-[19px] font-bold tracking-[-1.1px] sm:text-[21px]">
            gather<span className="mx-[2px] font-normal italic text-[#7a9662]">&</span>grain
          </span>
        </Link>

        <nav className="absolute left-1/2 hidden h-full -translate-x-1/2 items-center gap-[38px] sm:flex" aria-label="Main navigation">
          <Link
            className={`text-[13px] no-underline transition-colors duration-[160ms] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 ${isMenuPage ? "font-semibold text-ink" : "text-[#74796f]"
              }`}
            to="/#menu"
          >
            The menu
          </Link>
          <Link
            className="text-[13px] text-[#74796f] no-underline transition-colors duration-[160ms] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
            to="/#our-story"
          >
            Our story
          </Link>
          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center justify-center !border-0 !bg-transparent !p-0 !shadow-none !outline-none cursor-pointer"
            aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
          >
            <ShoppingCart size={20} />

            {status === "authenticated" && cartCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-3 min-w-3 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
                {cartCount}
              </span>
            )}
          </button>
          <Link className="no-underline focus-visible:outline-none text-black" to='/dashboard'><h5>{user?.role === 'ADMIN' ? 'Admin Dashboard' : ''}</h5></Link>
        </nav>

        <button
          type="button"
          onClick={onOpenCart}
          className="relative ml-auto mr-[10px] inline-flex border-0 bg-transparent p-2 text-ink sm:hidden"
          aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
        >
          <ShoppingCart size={20} />
          {status === "authenticated" && cartCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
              {cartCount}
            </span>
          )}
        </button>

        {status === "authenticated" && user ? (
          <div className="relative ml-auto" ref={accountMenuRef}>
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full border-0 bg-green text-lg font-semibold text-white transition-colors hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
              type="button"
              ref={accountButtonRef}
              aria-label={`Open ${user.name}'s account menu`}
              aria-expanded={accountMenuOpen}
              aria-controls="account-menu"
              onClick={() => setAccountMenuOpen((open) => !open)}
            >
              {firstLetter}
            </button>
            {accountMenuOpen && (
              <div
                className="absolute right-0 top-full z-[50] mt-[9px] w-[190px] overflow-hidden rounded-[5px] border border-solid border-[#eae9e2] bg-white py-[5px] shadow-[0_12px_30px_rgba(33,43,31,0.12)]"
                id="account-menu"
              >
                <Link
                  className="block px-[15px] py-[11px] text-[12px] font-medium text-ink no-underline transition-colors hover:bg-[#f4f5ef] focus-visible:bg-[#f4f5ef] focus-visible:outline-none"
                  to="/profile"
                  onClick={() => setAccountMenuOpen(false)}
                >
                  Profile
                </Link>
                <button
                  className="block w-full border-0 bg-transparent px-[15px] py-[11px] text-left text-[12px] font-medium text-ink transition-colors hover:bg-[#f4f5ef] focus-visible:bg-[#f4f5ef] focus-visible:outline-none"
                  type="button"
                  onClick={() => void handleLogout()}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            className="min-w-0 rounded-[4px] border border-solid border-[#d7d9cf] px-[11px] py-[9px] text-center text-[11px] font-semibold text-ink no-underline transition-colors duration-[160ms] hover:border-green hover:bg-[#f1f3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 sm:min-w-[105px] sm:px-[15px] sm:py-[11px] sm:text-[12px]"
            to={guestAction.to}
          >
            {guestAction.label} <span className="ml-[7px] text-green" aria-hidden="true">↗</span>
          </Link>
        )}
      </div>
    </header>
  );
}
