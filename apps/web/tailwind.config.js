/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  corePlugins: {
    preflight: false,
  },
  theme: {
    screens: {
      sm: "681px",
      md: "901px",
      lg: "1200px",
    },
    extend: {
      colors: {
        ink: "#20251f",
        muted: "#74796f",
        line: "#e8e7df",
        green: {
          DEFAULT: "#315d42",
          dark: "#244633",
        },
        lime: "#d4e59a",
        paper: "#fbfaf7",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        mono: [
          "source-code-pro",
          "Menlo",
          "Monaco",
          "Consolas",
          "Courier New",
          "monospace",
        ],
        serif: ["Georgia", "Times New Roman", "serif"],
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.5s infinite",
      },
    },
  },
};
