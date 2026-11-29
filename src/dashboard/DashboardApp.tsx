import { RouterProvider } from "@tanstack/react-router";
import { router } from "./routes";
import "./dashboard.css";

export default function DashboardApp() {
  return <RouterProvider router={router} />;
}
