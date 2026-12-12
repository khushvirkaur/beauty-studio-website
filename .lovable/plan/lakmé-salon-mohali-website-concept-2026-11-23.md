# Lakmé Salon Mohali Website Concept

## Goal
Replace the starter homepage with a polished, responsive, single-page portfolio concept for Lakmé Salon, Phase 7, Mohali. Keep the independent-demo disclaimer visible and never imply Lakmé commissioned or approved the site.

## What to build
- Create an editorial-style page with sticky navigation and anchored sections: hero, about, services, bridal inspiration, benefits, gallery, reviews, appointment enquiry, location, final call to action, and footer.
- Use the supplied charcoal, warm ivory, champagne-gold palette and Playfair Display/Inter typography, with semantic theme tokens and accessible contrast.
- Use premium beauty imagery that is clearly illustrative rather than presented as photos of this salon branch. Add meaningful alt text, responsive crops, and a gallery lightbox.
- Present the business name, address, phone, rating, review count, and listed hours from the brief. Do not add invented offers, prices, staff details, qualifications, awards, or testimonials. Treat supplied hours and service categories as needing confirmation before public launch; only link to reviews if a verified review destination is available.
- Provide a WhatsApp booking form that validates required fields and opens a prefilled message to the supplied phone number. Provide a separate enquiry form with validation and an honest on-page acknowledgement; do not claim to send or store submissions or confirm appointments.
- Add working phone, directions, WhatsApp, official-site, and official-menu links where applicable. Include a mobile menu, floating WhatsApp action, accessible controls, and restrained motion that respects reduced-motion settings.
- Add page-specific SEO and social metadata, plus structured local business data only for information supplied and suitable to publish.

## Implementation and validation
- Build on the existing TanStack Start homepage and design tokens; keep this as one long page because the brief describes one salon website with in-page sections.
- Organize the page into small reusable sections, and add or adjust focused tests for booking-message generation and form validation.
- Verify the desktop and mobile page, section navigation, lightbox, forms, phone/WhatsApp/directions links, accessibility basics, and browser/build diagnostics.

## Technical details
- Keep all state local to the page; no backend or persistence is requested. The enquiry form must explicitly state that it has not sent an appointment request.
- Load the selected fonts through the document head, not a remote CSS import. Use project UI components for interactive controls and semantic color tokens throughout.