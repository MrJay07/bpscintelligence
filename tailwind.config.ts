import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"] },
      colors: {
        brand: { 50: "#eef4ff", 100: "#d9e6ff", 200: "#b6ceff", 400: "#5b8def", 500: "#3b6fe0", 600: "#2a56c4", 700: "#21449c", 900: "#132650" },
      },
    },
  },
  plugins: [],
};
export default config;
