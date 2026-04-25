import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import "./index.css";
import "./index_1.css";
import "./index_2.css";
// import "./merged_index.css"

// ✅ Import AuthProvider
import { AuthProvider } from "./src/context/AuthContext.tsx";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    {/* ✅ Wrap App with AuthProvider */}
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
