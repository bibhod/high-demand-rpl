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
  phone: "[Phone: to be supplied]",

  // EMAIL: e.g. "hello@highdemandrpl.com.au"
  email: "[Email: to be supplied]",

  // ABN: e.g. "12 345 678 901"
  abn: "[ABN: to be supplied]",

  // OPENING HOURS: one line each. Add or remove lines as you like.
  openingHours: [
    "Monday to Friday: [hours: to be supplied]",
    "Saturday: [hours: to be supplied]",
    "Sunday and public holidays: [closed / hours: to be supplied]"
  ],

  // ADDRESS
  street: "25 Dumaresq Street",
  suburb: "Campbelltown",
  state: "NSW",
  postcode: "2560",
  // Postcode is hidden until you confirm it. Change false to true to show it.
  showPostcode: false,

  // PAYMENT PLANS: shown on the Pricing page
  paymentPlans: "[CONFIRM payment plan options]",

  // WEBSITE ADDRESS: put your real domain here once you have one
  // (used for Google info). Example: "https://www.highdemandrpl.com.au"
  websiteUrl: "https://www.example.com.au",

  // SKILLS CHECK FORM: where should form answers go?
  //   "netlify"   = Netlify Forms (works by itself if you publish on Netlify)
  //   "formspree" = Formspree, also paste your Formspree link below
  //   "email"     = opens the visitor's email app with their answers
  formService: "netlify",
  formspreeLink: ""   // e.g. "https://formspree.io/f/abcdwxyz"
};
