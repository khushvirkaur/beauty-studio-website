import { createFileRoute } from "@tanstack/react-router";
import { SalonConceptPage } from "@/components/salon-concept";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Beauty Studio Phase 7 Mohali | Hair, Skin & Bridal Beauty" },
      {
        name: "description",
        content:
          "Explore hair, skincare, makeup and beauty service categories at Beauty Studio, Phase 7, Sector 61, Mohali. Enquire about a visit.",
      },
      { property: "og:title", content: "Beauty Studio Phase 7 Mohali | Hair, Skin & Bridal Beauty" },
      {
        property: "og:description",
        content:
          "An independent portfolio website concept for Beauty Studio in Phase 7, Sector 61, Mohali.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <SalonConceptPage />;
}
