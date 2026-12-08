import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { Stamp } from "./components/ui";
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
              <div className="sheet relative max-w-lg p-10 text-center">
                <span className="tape" style={{ top: -12, left: "50%", marginLeft: -52, transform: "rotate(-3deg)" }} />
                <Stamp tone="red">Not found</Stamp>
                <h1 className="display mt-6 text-[4rem]">This parcel never arrived</h1>
                <p className="mt-3 text-[15px] muted">The page you asked for does not exist or has moved.</p>
                <Link to="/" className="btn btn-primary btn-lg mt-7">Return home</Link>
              </div>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);