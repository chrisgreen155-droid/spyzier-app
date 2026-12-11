import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0b0f1a",
        card: "#141a2b",
        edge: "#232c44",
        ink: "#e7ecf5",
        muted: "#9aa6bf",
        brand: "#6d8bff",
        brand2: "#8a5bff",
        hot: "#ff5d73",
        warn: "#ffb020",
        good: "#35d07f",
      },
    },
  },
  plugins: [],
};

export default config;
