import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLogin } from "../hooks/useAuth";
import { useAuth } from "../auth/AuthContext";
import AuthLayout from "./AuthLayout";

const inputClassName =
  "mt-[8px] h-[46px] w-full rounded-[4px] border border-solid border-[#e0e1d8] bg-white px-[13px] text-[13px] text-ink outline-none transition-[border-color,box-shadow] duration-[160ms] placeholder:text-[#989b93] focus:border-[#8aa18b] focus:shadow-[0_0_0_3px_rgba(49,93,66,0.08)]";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const loginMutation = useLogin();
  const navigationState = location.state as
    | { from?: { pathname?: string }; logoutError?: string }
    | null;
  const logoutError = navigationState?.logoutError;
  const redirectTo = navigationState?.from?.pathname || "/dashboard";

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    loginMutation.mutate(form, {
      onSuccess: (data) => {
        signIn(data);
        console.log("Data:", data.user.role)
        if (data.user.role === 'ADMIN') {
          navigate(redirectTo, { replace: true });
        }
        else{
          navigate('/')
        }
      },
    });
  }

  return (
    <AuthLayout>
      <section
        className="rounded-[5px] border border-solid border-[#eae9e2] bg-white px-[22px] py-[27px] shadow-[0_12px_34px_rgba(33,43,31,0.06)] sm:px-[40px] sm:py-[38px]"
        aria-labelledby="login-title"
      >
        <p className="m-0 flex items-center gap-[9px] text-[10px] font-bold leading-[1.4] tracking-[1.6px] text-green">
          <span className="h-[7px] w-[7px] rounded-full bg-[#8b9d5c]" aria-hidden="true" />
          GOOD FOOD, GROWN CLOSE
        </p>
        <h1 className="mt-[15px] mb-[8px] font-serif text-[clamp(34px,8vw,42px)] font-medium leading-[1.1] tracking-[-1.7px]" id="login-title">
          Welcome back.
        </h1>
        <p className="m-0 text-[13px] leading-[1.7] text-[#696d64]">
          Sign in to pick up where the good things begin.
        </p>

        {logoutError && (
          <p className="mt-[20px] mb-0 rounded-[4px] border border-solid border-[#ead9ab] bg-[#fff9e9] px-[13px] py-[11px] text-[12px] leading-[1.6] text-[#6b5522]" role="alert">
            {logoutError}
          </p>
        )}

        <form className="mt-[25px] flex flex-col gap-[18px]" onSubmit={handleSubmit}>
          <label className="text-[11px] font-semibold text-[#62685d]" htmlFor="login-email">
            Email address
            <input
              className={inputClassName}
              id="login-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>

          <label className="text-[11px] font-semibold text-[#62685d]" htmlFor="login-password">
            Password
            <input
              className={inputClassName}
              id="login-password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>

          <button
            className="mt-[3px] inline-flex min-h-[46px] items-center justify-center gap-[10px] rounded-[3px] border border-solid border-green bg-green px-[17px] py-[12px] text-[12px] font-semibold text-white transition duration-[160ms] hover:-translate-y-px hover:border-green-dark hover:bg-green-dark disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2 motion-reduce:transition-none"
            type="submit"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Signing in..." : "Sign in"}
            {!loginMutation.isPending && <span aria-hidden="true">→</span>}
          </button>

          {loginMutation.isError && (
            <p className="m-0 rounded-[4px] border border-solid border-[#e6cfc6] bg-[#fff9f6] px-[13px] py-[11px] text-[12px] leading-[1.6] text-[#9a5948]" role="alert">
              {loginMutation.error.message}
            </p>
          )}
        </form>

        <p className="mt-[23px] mb-0 border-t border-solid border-[#efeee9] pt-[18px] text-center text-[11px] text-[#777b72]">
          New to Gather & Grain?{" "}
          <Link className="font-semibold text-green underline decoration-[#c4d0b8] underline-offset-[3px] hover:text-green-dark" to="/register">
            Create an account
          </Link>
        </p>
      </section>
    </AuthLayout>
  );
}