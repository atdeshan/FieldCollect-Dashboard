import { createContext, useContext, useEffect } from "react";

const ThemeContext = createContext({ chartColor: "#2563eb" });

const CHART_COLORS = {
  orgA: "#16a34a",
  orgB: "#2563eb",
  super: "#2563eb",
};

export function ThemeProvider({ orgKey, children }) {
  useEffect(() => {
    document.documentElement.setAttribute("data-org", orgKey || "orgB");
    return () => document.documentElement.removeAttribute("data-org");
  }, [orgKey]);

  return (
    <ThemeContext.Provider value={{ chartColor: CHART_COLORS[orgKey] || "#2563eb" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
