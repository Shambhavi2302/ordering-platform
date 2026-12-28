import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiClient } from "../api/apiClient";
import { useAuth } from "../auth/AuthContext";

interface MenuCountResponse {
  pagination: {
    total: number;
  };
}

const cardClassName =
  "rounded-[5px] border border-solid border-[#eae9e2] bg-white p-[17px] shadow-[0_5px_18px_rgba(33,43,31,0.04)] sm:p-[20px]";

export default function Dashboard() {
  const { user } = useAuth();
  const activeMenuQuery = useQuery({
    queryKey: ["admin-dashboard", "active-menu"],
    queryFn: () =>
      apiClient<MenuCountResponse>("/menu?available=true&page=1&limit=1"),
  });
  const activeMenuCount = activeMenuQuery.isPending
    ? "..."
    : activeMenuQuery.isError
      ? "Unavailable"
      : activeMenuQuery.data.pagination.total.toLocaleString("en-IN");

  return (
    <main className="min-h-[calc(100vh-66px)] bg-[#f4f2e9] px-[18px] py-[34px] sm:min-h-[calc(100vh-78px)] sm:px-[32px] sm:py-[48px]">
      <div className="mx-auto max-w-[1200px]">
        <div>
          <p className="m-0 text-[10px] font-bold tracking-[1.6px] text-green">
            ADMINISTRATION
          </p>
          <h1 className="mt-[9px] mb-[5px] font-serif text-[clamp(32px,6vw,43px)] font-medium leading-[1.1] tracking-[-1.7px]">
            Dashboard
          </h1>
          <p className="m-0 text-[12px] leading-[1.6] text-[#696d64]">
            Welcome{user?.name ? `, ${user.name}` : ""}. Here’s your restaurant at a glance.
          </p>
        </div>

        <section className="mt-[25px] grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-4" aria-label="Today's summary">
          <article className={cardClassName}>
            <p className="m-0 text-[10px] font-semibold tracking-[0.7px] text-[#777b72]">
              TOTAL ORDERS TODAY
            </p>
            <p className="mt-[13px] mb-[6px] font-serif text-[32px] leading-none text-ink">
              —
            </p>
            <p className="m-0 text-[10px] text-[#8a8e83]">
              Order data is not available yet.
            </p>
          </article>
          <article className={cardClassName}>
            <p className="m-0 text-[10px] font-semibold tracking-[0.7px] text-[#777b72]">
              PENDING ORDERS
            </p>
            <p className="mt-[13px] mb-[6px] font-serif text-[32px] leading-none text-ink">
              —
            </p>
            <p className="m-0 text-[10px] text-[#8a8e83]">
              Order data is not available yet.
            </p>
          </article>
          <article className={cardClassName}>
            <p className="m-0 text-[10px] font-semibold tracking-[0.7px] text-[#777b72]">
              TODAY&apos;S REVENUE
            </p>
            <p className="mt-[13px] mb-[6px] font-serif text-[32px] leading-none text-ink">
              —
            </p>
            <p className="m-0 text-[10px] text-[#8a8e83]">
              Sales data is not available yet.
            </p>
          </article>
          <article className={cardClassName}>
            <p className="m-0 text-[10px] font-semibold tracking-[0.7px] text-[#777b72]">
              ACTIVE MENU ITEMS
            </p>
            <p className="mt-[13px] mb-[6px] font-serif text-[32px] leading-none text-ink" aria-live="polite">
              {activeMenuCount}
            </p>
            <p className="m-0 text-[10px] text-[#8a8e83]">
              {activeMenuQuery.isError
                ? activeMenuQuery.error.message
                : "Currently available to order."}
            </p>
          </article>
        </section>

        <section className="mt-[30px]" aria-labelledby="quick-actions-title">
          <h2 className="m-0 font-serif text-[23px] font-medium" id="quick-actions-title">
            Quick actions
          </h2>
          <div className="mt-[13px] grid grid-cols-1 gap-[10px] sm:grid-cols-2 lg:grid-cols-4">
            <Link
              className="inline-flex min-h-[46px] items-center justify-center gap-[8px] rounded-[3px] border border-solid border-green bg-green px-[15px] py-[12px] text-center text-[11px] font-semibold text-white no-underline transition-colors hover:border-green-dark hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
              to="/admin/menu?action=add"
            >
              <span className="text-[16px] leading-none" aria-hidden="true">+</span>
              Add Menu Item
            </Link>
            <Link
              className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-solid border-[#d7d9cf] bg-white px-[15px] py-[12px] text-center text-[11px] font-semibold text-ink no-underline transition-colors hover:border-green hover:bg-[#f1f3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
              to="#pending-orders"
            >
              View Pending Orders
            </Link>
            <Link
              className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-solid border-[#d7d9cf] bg-white px-[15px] py-[12px] text-center text-[11px] font-semibold text-ink no-underline transition-colors hover:border-green hover:bg-[#f1f3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
              to="/admin/menu"
            >
              Manage Menu
            </Link>
            <Link
              className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-solid border-[#d7d9cf] bg-white px-[15px] py-[12px] text-center text-[11px] font-semibold text-ink no-underline transition-colors hover:border-green hover:bg-[#f1f3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
              to="#sales-report"
            >
              View Sales Report
            </Link>
          </div>
        </section>

        <section className="mt-[30px] grid grid-cols-1 gap-[12px] sm:grid-cols-2">
          <article className={cardClassName} id="pending-orders">
            <h2 className="m-0 font-serif text-[20px] font-medium">Pending orders</h2>
            <p className="mt-[8px] mb-0 text-[11px] leading-[1.6] text-[#777b72]">
              Order management will be available when order data is connected.
            </p>
          </article>
          <article className={cardClassName} id="sales-report">
            <h2 className="m-0 font-serif text-[20px] font-medium">Sales report</h2>
            <p className="mt-[8px] mb-0 text-[11px] leading-[1.6] text-[#777b72]">
              Revenue reporting will be available when order data is connected.
            </p>
          </article>
        </section>
      </div>
    </main>
  );
}
