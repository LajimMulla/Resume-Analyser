import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { ThemeProvider } from "./components/ThemeProvider"; // Import the provider!

createRoot(document.getElementById("root")!).render(
  // Wrap your App inside the ThemeProvider
  <ThemeProvider defaultTheme="dark" storageKey="skillsage-theme">
    <App />
  </ThemeProvider>
);