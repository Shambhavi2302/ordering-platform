import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useRegister } from "../hooks/useAuth";
import AuthLayout from "./AuthLayout";

const inputClassName =
  "mt-[8px] h-[46px] w-full rounded-[4px] border border-solid border-[#e0e1d8] bg-white px-[13px] text-[13px] text-ink outline-none transition-[border-color,box-shadow] duration-[160ms] placeholder:text-[#989b93] focus:border-[#8aa18b] focus:shadow-[0_0_0_3px_rgba(49,93,66,0.08)]";

export default function Register() {
  const navigate = useNavigate();
  const registerMutation = useRegister();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    registerMutation.mutate(form, {
      onSuccess: () => {
        navigate("/login");
      },
    });
  }

  return (
    <AuthLayout>
      <section
        className="rounded-[5px] border border-solid border-[#eae9e2] bg-white px-[22px] py-[27px] shadow-[0_12px_34px_rgba(33,43,31,0.06)] sm:px-[40px] sm:py-[38px]"
        aria-labelledby="register-title"
      >
        <p className="m-0 flex items-center gap-[9px] text-[10px] font-bold leading-[1.4] tracking-[1.6px] text-green">
          <span className="h-[7px] w-[7px] rounded-full bg-[#8b9d5c]" aria-hidden="true" />
          A GOOD THING, MADE DAILY
        </p>
        <h1 className="mt-[15px] mb-[8px] font-serif text-[clamp(34px,8vw,42px)] font-medium leading-[1.1] tracking-[-1.7px]" id="register-title">
          Join our table.
        </h1>
        <p className="m-0 text-[13px] leading-[1.7] text-[#696d64]">
          Create an account for a little more good in every day.
        </p>

        <form className="mt-[25px] flex flex-col gap-[18px]" onSubmit={handleSubmit}>
          <label className="text-[11px] font-semibold text-[#62685d]" htmlFor="register-name">
            Your name
            <input
              className={inputClassName}
              id="register-name"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>

          <label className="text-[11px] font-semibold text-[#62685d]" htmlFor="register-email">
            Email address
            <input
              className={inputClassName}
              id="register-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>

          <label className="text-[11px] font-semibold text-[#62685d]" htmlFor="register-password">
            Password
            <input
              className={inputClassName}
              id="register-password"
              type="password"
              placeholder="Create a password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>

          <button
            className="mt-[3px] inline-flex min-h-[46px] items-center justify-center gap-[10px] rounded-[3px] border border-solid border-green bg-green px-[17px] py-[12px] text-[12px] font-semibold text-white transition duration-[160ms] hover:-translate-y-px hover:border-green-dark hover:bg-green-dark disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 motion-reduce:transition-none"
            type="submit"
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending ? "Creating your account..." : "Create account"}
            {!registerMutation.isPending && <span aria-hidden="true">→</span>}
          </button>

          {registerMutation.isError && (
            <p className="m-0 rounded-[4px] border border-solid border-[#e6cfc6] bg-[#fff9f6] px-[13px] py-[11px] text-[12px] leading-[1.6] text-[#9a5948]" role="alert">
              {registerMutation.error.message}
            </p>
          )}
        </form>

        <p className="mt-[23px] mb-0 border-t border-solid border-[#efeee9] pt-[18px] text-center text-[11px] text-[#777b72]">
          Already have an account?{" "}
          <Link className="font-semibold text-green underline decoration-[#c4d0b8] underline-offset-[3px] hover:text-green-dark" to="/login">
            Sign in
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}