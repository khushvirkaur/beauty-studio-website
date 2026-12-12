import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/components/admin-dashboard";

export const Route = createFileRoute("/admin555555")({
  head: () => ({
    meta: [
      { title: "Admin Panel | Beauty Studio Phase 7 Mohali" },
      {
        name: "description",
        content: "Beauty Studio administration dashboard for website viewers and appointments.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SecretAdminRoutePage,
});

function SecretAdminRoutePage() {
  return <AdminDashboard />;
}
