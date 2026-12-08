# MECHANICS: the numbers and rules that shape the High Demand RPL website

This is a website, not a game, so this sheet lists the design and behaviour settings instead of movement or weapons. Values marked *estimated* are design choices made by the builder (not given in the request).

| Group | Setting | Value | Source |
|---|---|---|---|
| brand | navy colour | #0B2545 | person's request |
| brand | orange accent colour | #FF7A00 | person's request |
| brand | light grey colour | #F4F6F8 | person's request |
| brand | dark orange for small text on white (WCAG AA) | #B04F00 | estimated |
| brand | heading font | Poppins | person's request |
| brand | body font | Inter | person's request |
| site | pages | 11 pages | person's request (8 sections + 3 legal pages) plus a 404 page |
| layout | header height | 72 px | estimated |
| layout | header sticky | True | person's request |
| layout | desktop menu shown from width | 1120 px | estimated |
| layout | header phone shown from width | 1480 px | estimated |
| layout | mobile Call Now bar shown below width | 900 px | person's request (sticky Call Now on mobile) |
| layout | content max width | 1180 px | estimated |
| layout | button minimum height | 56 px | person's request (large buttons) |
| layout | card corner radius | 18 px | person's request (rounded cards) |
| form | skills check steps | 4 steps | person's request |
| form | experience options | Under 2 years | 3 to 4 years | 5 to 9 years | 10+ years | person's request |
| form | start options | As soon as possible | Within 1 month | Within 3 months | Just exploring | person's request |
| form | consent checkbox required | True | person's request |
| form | minimum phone digits | 8 digits | estimated |
| form | default form service | auto | person's request (button must work) |
| industries | industries listed | 9 industries | person's request |
| industries | qualifications listed | 82 qualifications | person's request |
| faq | FAQ questions | 23 questions | person's request |
| faq | home FAQ preview questions | 4 questions | estimated |
| contact | postcode shown | true | person's request (confirmed 2560) |
| content | hero headline | High Demand RPL: Your Skills Recognised | person's poster |

## Behaviour
- Contact details (phone, email, ABN, hours, postcode switch, payment plan text) come from settings.js and fill the header, footer, contact page, Call Now buttons and the Google business schema.
- Call buttons link to the contact page until a real phone number (8+ digits) is set; then they become tap-to-call links.
- Qualifications page: industry filter buttons, a level filter and a search box; a link like industries.html#automotive opens with that filter on.
- Skills Check: 4 steps with a progress bar; each step is checked before moving on; Check Eligibility buttons pre-select the industry.
- Form sending: answers emailed to the settings.js address through FormSubmit by default (Netlify Forms on netlify.app); if that fails, the visitor's email app opens with the answers. Netlify, Formspree or email-app-only can be chosen in settings.js.
