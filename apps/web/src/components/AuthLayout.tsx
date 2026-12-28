import { Link } from "react-router-dom";

interface AuthLayoutProps {
  children: React.ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <main className="bg-[#f4f2e9]">
        <section className="relative overflow-hidden px-[18px] py-[48px] sm:px-[32px] sm:py-[72px]">
          <span className="pointer-events-none absolute -right-[30px] top-[24px] text-[120px] leading-none text-[#e7eadb] sm:right-[4%] sm:top-[38px] sm:text-[170px]" aria-hidden="true">
            ✳
          </span>
          <div className="relative mx-auto w-full max-w-[480px]">
            {children}
          </div>
        </section>
      </main>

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
