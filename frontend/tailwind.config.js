export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 20px 60px rgba(192,38,211,0.08)",
        pinkGlow: "0 35px 80px rgba(192,38,211,0.12)",
      },
      colors: {
        background: "#FFF4FA",
        backgroundSecondary: "#FCE7F3",
        card: "#FFEAF5",
        primaryStart: "#C026D3",
        primaryEnd: "#EC4899",
        textPrimary: "#4A044E",
        textSecondary: "#9D174D",
      },
      borderRadius: {
        xl: "1.875rem",
      },
    },
  },
  plugins: [],
};
