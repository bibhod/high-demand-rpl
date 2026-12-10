# High Demand RPL website

A complete, mobile-first website for High Demand RPL. It is plain HTML, CSS and JavaScript, so you can upload it to almost any web host. No database or special server is needed.

## Start here

| I want to… | Do this |
|---|---|
| Change phone, email, ABN, opening hours, postcode or payment plan text | Open **settings.js** in Notepad, change the text in quotes, save. That's it: every page updates. |
| Hide or show the postcode 2560 | In **settings.js** set `showPostcode` to `false` (hide) or `true` (show, the current setting) |
| Download all the files | See "Download all the files" in **PUBLISHING-GUIDE.md** |
| Put the website online and connect my domain | Read **PUBLISHING-GUIDE.md** |
| Choose where Skills Check form answers go | See "The Skills Check form" in **PUBLISHING-GUIDE.md** |
| Change the privacy policy, terms or refund policy | Edit privacy-policy.html, terms.html or refund-policy.html. They were written for an RPL support service; we suggest having a lawyer look over them. |
| Add team or founder photos | Open **about.html** and replace the grey photo boxes (see "Adding photos" below) |

## Phones, tablets and browsers

The site is built mobile-first and was tested in the engines behind Safari (iPhone SE, iPhone 14, iPhone 14 Pro Max, iPhone turned sideways, iPad Mini, iPad Pro), Chrome (Android phones, including small 320 px screens) and Microsoft Edge (phone and desktop). On every page: no sideways scrolling, the menu, search, FAQ and Skills Check form all work, buttons and links are finger-sized (at least 44 px) on touch screens, form boxes don't make iPhones zoom in, and the Call Now bar stays clear of the iPhone home bar. Firefox and Samsung Internet use the same web standards and work too.

## The pages

| Page | File |
|---|---|
| Home | index.html |
| How RPL Works | how-rpl-works.html |
| Industries and Qualifications (with filter and search) | industries.html |
| Pricing and Refunds | pricing.html |
| FAQ | faq.html |
| About Us | about.html |
| Contact / Free Skills Check (4-step form and map) | contact.html |
| Privacy Policy | privacy-policy.html |
| Terms of Service | terms.html |
| Refund Policy | refund-policy.html |
| Page not found | 404.html |
| Qualification pages (RPL guides for 6 popular qualifications) | rpl-carpentry-cpc30326.html, rpl-building-construction-cpc40120.html, rpl-commercial-cookery-sit30821.html, rpl-individual-support-chc33021.html, rpl-light-vehicle-mechanic-aur30620.html, rpl-plumbing-cpc32420.html |
| Industry pages | rpl-construction.html, rpl-automotive.html, rpl-community-services.html |
| Guides | is-rpl-legit.html, rpl-evidence.html, nsw-trade-pathways-rpl.html, rpl-trade-licences-nsw.html |

When you add a page, also add it to **sitemap.xml** and add a redirect for its .html address in **netlify.toml** (copy one of the others). Each page has a `<link rel="canonical">` with its clean address (no .html).

## Logo files (folder: assets/logo)

These come from your own logo, cleaned up: the white background is removed and the colours are matched exactly to the website navy (#0B2545) and orange (#FF7A00).

| File | Use it for |
|---|---|
| logo-full.png | Main logo on white or light backgrounds (large, 1600 px wide) |
| logo-white.png | Dark backgrounds (navy, photos) |
| logo-web.png / logo-web-white.png | Smaller copies used in the website header and footer |
| logo-icon.png | Icon only: social media profile pictures |
| logo-icon-mono.png | Icon in one colour (navy) |
| logo-one-colour-navy.png / logo-one-colour-white.png | One-colour full logo: stamps, embroidery, printing in one ink |
| icon-192.png, icon-512.png, apple-touch-icon.png | Phone home-screen icons |
| favicon-32.png, ../../favicon.ico | Browser tab icon |
| og-image.png | The picture shown when someone shares your website link |

The home page photo (assets/img/hero-person) is cut from your poster and colour-graded to match the website.

## Adding photos

1. Put your photo in the folder **assets/images** (create it if needed). Use a JPG under about 300 KB.
2. In **about.html**, find a block that starts with `<div class="photo-placeholder"` and replace the whole block with:
   `<img src="assets/images/your-photo.jpg" alt="Jane Smith, RPL Guide" width="400" height="500" style="border-radius:18px">`
3. Always write a short description in `alt="…"`, it helps people using screen readers and helps Google.

## Things still to supply

- Payment plan details, if you want them shown (settings.js, `paymentPlans`; it now gives general wording)
- Team names, roles and photos: the "Meet the Team" section was removed from about.html until these are ready
- Partner RTO names and RTO codes, to show on the About page
- Your domain name (settings.js `websiteUrl`, plus robots.txt and sitemap.xml)

## Social media

Your Facebook, Instagram and TikTok links are in **settings.js** under `social`. They show as
icons in the footer of every page. Leave a link as "" to hide that icon.

The folder **social-kit** has ready-to-paste text for all three apps (bios, About text, first
post captions) and pictures sized for each one. Open **social-kit/SOCIAL-MEDIA-KIT.md** and
follow the steps. The social-kit folder is hidden from Google, and you do not need to upload it.

## Built-in features

- Sticky header with logo, menu and "Free Skills Check" button; sticky "Call Now" bar on phones
- Fast: no heavy frameworks, small files, map loads only when needed
- Accessible: skip link, keyboard-friendly menu, form and FAQ, strong colour contrast, clear focus outlines
- SEO-ready: page titles, meta descriptions, one main heading per page, alt text, local business schema for Campbelltown NSW, FAQ schema, sitemap.xml and robots.txt

## Files you don't need to upload

These are helpers for building and checking the site. Your website works without them:
`README.md`, `PUBLISHING-GUIDE.md`, `CREDITS.md` and the `social-kit` folder. (On your computer there are also a few builder files, `main.py`, `MECHANICS.md` and `mechanics.json`. They are not on GitHub and are not needed for the website.)
