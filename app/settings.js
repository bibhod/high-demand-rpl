/* =====================================================================
   HIGH DEMAND RPL: SITE SETTINGS
   ---------------------------------------------------------------------
   This is the ONE place to change your contact details.
   Whatever you type here shows up in the header, footer, contact page,
   the mobile "Call Now" button and the Google business info (schema).

   How to edit:
   1. Open this file in any text editor (Notepad is fine).
   2. Change only the text between the quote marks "like this".
   3. Save the file and upload it again with the rest of the website.
   ===================================================================== */

window.SITE_SETTINGS = {

  // Business name (shown in the footer and in Google info)
  businessName: "High Demand RPL",

  // PHONE: how it should look on the page, e.g. "0400 123 456" or "(02) 4600 0000"
  phone: "0431 577 425",

  // EMAIL: e.g. "hello@highdemandrpl.com.au"
  email: "info@highdemandrpl.com.au",

  // ABN: e.g. "12 345 678 901"
  abn: "65 647 919 533",

  // OPENING HOURS: one line each. Add or remove lines as you like.
  openingHours: [
    "Monday to Friday: 9am to 5pm",
    "Saturday: 9am to 1pm",
    "Sunday: Closed"
  ],

  // ADDRESS
  street: "25 Dumaresq Street",
  suburb: "Campbelltown",
  state: "NSW",
  postcode: "2560",
  // Show the postcode after the suburb (true = show, false = hide)
  showPostcode: true,

  // PAYMENT PLANS: shown on the Pricing page
  paymentPlans: "[CONFIRM payment plan options]",

  // WEBSITE ADDRESS: put your real domain here once you have one
  // (used for Google info). Example: "https://www.highdemandrpl.com.au"
  websiteUrl: "https://www.example.com.au",

  // TESTIMONIALS: shown on the home page, after "Why Choose High Demand RPL".
  // The section stays hidden while this list is empty.
  // Only add REAL testimonials from real clients, with their written OK to use them.
  // Don't promise results (e.g. "guaranteed"): the RTO's assessor decides the outcome.
  // Copy the example between the [ ] brackets once per person, with a comma between them:
  //   {
  //     quote: "I'd been a chef for 12 years with no paperwork. They made it simple.",
  //     name: "Raj",                                        // first name is enough
  //     trade: "Chef",
  //     qualification: "Certificate III in Commercial Cookery",
  //     suburb: "Campbelltown",
  //     rating: 5                                           // optional: 1 to 5 stars
  //   },
  testimonials: [
  ],
  // Optional: your Google reviews page, e.g. "https://g.page/r/xxxx/review". Leave "" to hide the link.
  googleReviewsUrl: "",

  // SKILLS CHECK FORM: where should form answers go?
  //   "auto"      = RECOMMENDED. Works on any web host. Answers are emailed to
  //                 the email address above (using the free FormSubmit service).
  //                 The very first time someone sends the form, FormSubmit emails
  //                 you an "Activate Form" button. Click it once and you're done.
  //                 On a netlify.app address it uses Netlify Forms instead.
  //   "netlify"   = Netlify Forms only (use this if your own domain is on Netlify)
  //   "formspree" = Formspree, also paste your Formspree link below
  //   "email"     = opens the visitor's email app with their answers
  // If sending ever fails, the visitor's email app opens with their answers
  // ready to send, so no enquiry is lost.
  formService: "auto",
  formspreeLink: ""   // e.g. "https://formspree.io/f/abcdwxyz"
};
