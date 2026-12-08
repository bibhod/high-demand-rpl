# How to publish your website and connect your domain

This website is a set of ordinary files. You can put it online for free in about 10 minutes. We recommend **Netlify**, but any web host works. The Skills Check form sends answers to your email on any host.

## Download all the files

Your project is kept in two places, laid out the same way:

- **On this computer:** the folder `Downloads\RPL`. The website itself is the `app` folder inside it. Copy the whole `RPL` folder to a USB stick, Google Drive, OneDrive or Dropbox to keep a backup.
- **On GitHub:** https://github.com/bibhod/high-demand-rpl. To download everything as one file, open that page, click the green **Code** button, then **Download ZIP**. Right-click the ZIP and choose **Extract All**. The website is in the `app` folder (the one with index.html in it). The other folders are notes and files from building the site; you don't need to upload them to a web host.

Note: this GitHub repository is **public**, so anyone with the link can see the files. To make it private, open the repository on GitHub → **Settings** → scroll to **Danger Zone** → **Change visibility** → **Private**.

## Putting changes on GitHub later

If you edit website files on your computer and want GitHub to have the new version:

1. Open the repository page on GitHub and click the `app` folder.
2. Click **Add file → Upload files**.
3. From the `app` folder on your computer, drag in the files you changed (for example `settings.js` or `index.html`).
4. Click **Commit changes**.

Tip: in Netlify you can choose **Add new site → Import an existing project → GitHub**, pick `high-demand-rpl` and type `app` as the **Base directory** (leave the build command empty and set the publish directory to `app`). After that, every change you put on GitHub goes live by itself.

## Before you publish (5 minutes)

1. Open **settings.js** in Notepad.
2. Type in your real phone, email, ABN and opening hours.
3. The postcode 2560 is shown. To hide it, change `showPostcode: true` to `showPostcode: false`.
4. Once you know your domain, set `websiteUrl` (for example `"https://www.highdemandrpl.com.au"`).
5. Save the file.

## Option A: Netlify (recommended, free plan available)

1. Go to netlify.com and create a free account.
2. Click **Add new site → Deploy manually**.
3. Drag the whole website folder (the one with index.html in it) onto the page.
4. Wait a few seconds. Netlify gives you a free web address like `something.netlify.app`. Open it and check your site.
5. **Forms:** nothing to set up. See "The Skills Check form" below. (Optional: if you'd rather see answers inside Netlify, open your site → **Forms** → turn on form detection, set `formService: "netlify"` in settings.js and upload again.)

To update the site later: open your site in Netlify → **Deploys** → drag the folder onto the page again.

## Option B: Your existing web host (cPanel, VentraIP, Crazy Domains, GoDaddy etc.)

1. Log in to your hosting control panel and open **File Manager**.
2. Open the **public_html** folder.
3. Upload every file and folder from the website folder (keep the same folder structure).
4. Visit your domain to check.
5. **Forms:** nothing to set up. See "The Skills Check form" below.

## The Skills Check form

When a visitor presses **Send My Skills Check**, their answers are emailed to the address in **settings.js** (now info@highdemandrpl.com.au). This uses the free FormSubmit service and works on any web host.

1. **One-time step:** after the site is live, fill in the Skills Check yourself and press Send. FormSubmit will email info@highdemandrpl.com.au a message with an **Activate Form** button. Click it. From then on, every Skills Check arrives in your inbox as a neat table.
2. Until you activate it (or if the service is ever down), nothing is lost: the visitor's own email app opens with their answers filled in, ready to send to you.
3. Other options, if you ever want them (change `formService` in settings.js): `"netlify"` to keep answers in Netlify Forms, `"formspree"` to use a Formspree account, or `"email"` to always open the visitor's email app.

## Connecting your domain name

**If you use Netlify:**
1. In Netlify, open your site → **Domain management → Add a domain**.
2. Type your domain (for example `highdemandrpl.com.au`) and follow the steps.
3. Netlify shows you DNS records to add. Log in where you bought your domain (for example VentraIP, Crazy Domains, GoDaddy) and open **DNS settings**:
   - Add an **A record** for `@` pointing to the address Netlify gives you.
   - Add a **CNAME record** for `www` pointing to your `something.netlify.app` address.
4. Wait. It can take from a few minutes up to 48 hours.
5. Back in Netlify, turn on **HTTPS** (free security certificate). It's usually automatic.

**If you use your own web host:** the domain usually connects automatically when you bought both from the same company. If not, point your domain's nameservers to your host (your host's help pages list them).

## After you go live

1. Replace `https://www.example.com.au` with your real domain in **robots.txt** and **sitemap.xml**.
2. Add your site to **Google Search Console** (search.google.com/search-console) and submit `sitemap.xml`.
3. Create or update your free **Google Business Profile** with the same address, phone and website. Keep the details exactly the same as on your website, this helps you show up in local Campbelltown searches.
4. Test the Skills Check form yourself, click **Activate Form** in the email from FormSubmit, then send one more test and make sure it arrives.

## Australian .com.au domains

To register a `.com.au` domain you need an ABN. Any accredited Australian registrar can do this for you.
