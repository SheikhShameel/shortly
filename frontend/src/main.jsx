import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Analytics from "./pages/Analytics";
import Dashboard from "./pages/Dashboard";
import Landing from "./pages/Landing";
import Settings from "./pages/Settings";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />

        <Route path="/app" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route
          path="*"
          element={
            <main className="grid min-h-screen place-items-center px-6">
              <div className="surface max-w-lg p-10 text-center">
                <p className="font-display text-6xl font-bold text-[#5596ff]">
                  404
                </p>

                <h1 className="font-display mt-4 text-2xl font-bold">
                  Page not found
                </h1>

                <p className="mt-3 text-[#93a4bd]">
                  The page you requested does not exist.
                </p>

                <a href="/" className="btn-primary mt-7">
                  Return home
                </a>
              </div>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);