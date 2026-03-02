import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#0d0d0d",
          secondary: "#111111",
          sidebar: "#161616",
          card: "#1a1a1a",
          modal: "#1e1e1e",
        },
        accent: {
          purple: "#b44fff",
          cyan: "#00e5ff",
          purpleDim: "#7a2ecc",
          cyanDim: "#0099b3",
          purpleGlow: "#b44fff40",
          cyanGlow: "#00e5ff40",
        },
        text: {
          primary: "#e0e0e0",
          muted: "#888888",
          dim: "#555555",
        },
        border: {
          subtle: "#2a2a2a",
          accent: "#b44fff55",
        },
      },
      fontFamily: {
        ui: ["Inter", "sans-serif"],
        retro: ['"Press Start 2P"', "monospace"],
      },
      boxShadow: {
        neon: "0 0 8px #b44fff, 0 0 20px #b44fff40",
        neonCyan: "0 0 8px #00e5ff, 0 0 20px #00e5ff40",
        card: "0 4px 24px rgba(0,0,0,0.6)",
        cardHover: "0 0 0 2px #b44fff, 0 8px 32px #b44fff30",
      },
      keyframes: {
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.2s ease",
        slideUp: "slideUp 0.25s ease",
      },
    },
  },
  plugins: [],
} satisfies Config;
