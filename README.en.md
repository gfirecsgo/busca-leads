# Radar de Negócios

[Português](README.md) | **English**

Find local businesses that still don't have a website, and send them a ready-made WhatsApp message.

The app's interface is in Brazilian Portuguese, and it is built for Brazil (phone numbers, WhatsApp, neighbourhoods). "Radar de Negócios" means "Business Radar".

<p align="center">
  <img src="docs/previa.png" alt="Radar de Negócios on a computer: three-step search, list of businesses, map with radius rings and a business card" width="100%">
</p>

## What the app does

- **Search by niche and neighbourhood, with a radius.** You pick the niche, the neighbourhood and the radius (500 m, 1, 2 or 5 km). Each search brings up to 20 businesses from Google Maps inside the circle.
- **Colours by website status.** Green means no website (or only Instagram, Facebook or WhatsApp). Orange means a weak website: it does not fit phone screens, has no padlock (https), has not been updated in years, or is a temporary page, and the reason is shown on the row. Red means the business already has a website that looks good. The colours also show on the radar pins.
- **Every contact.** Phone (mobile or landline), emails, WhatsApp, Instagram, Facebook, TikTok, LinkedIn and YouTube, read from the business's website and its contact page.
- **Tick and save.** A checkbox on each business, shortcuts to tick the ones without a website, and a "Save ticked" button that moves the chosen ones to "My list" (Minha lista).
- **Business card with the map in view.** Click a business, on the list or on the map, to open a card with contacts, score, status, message and diagnosis. The map stays on screen, and the arrows go to the next one.
- **Search summary.** How many are hot, how many have no website, how many have WhatsApp or email, and the average score.
- **Opportunity score, explained.** From 0 to 100, with the reason for every point: how much the business is missing online and whether you can reach it. Whatever could not be measured shows as "não verificado" (not checked) and lowers the confidence, not the score. You can sort by it.
- **Ready-made WhatsApp message.** The text changes with each case (no website, Instagram only, weak website…) and has variations, so not every message is the same. You can edit the template inside the app.
- **Daily message limit.** The default is 20 a day, and you can change it. Sending many messages to people who don't know you can get your WhatsApp number blocked.
- **Website preview for the client.** A link to a simple page for the business, clearly marked as a proposal, to send along with the message.
- **Diagnosis for the client.** A link with the current situation, the channels found and a short plan, built only from what the app measured. You choose which messages include it.
- **My list, with status and follow-up.** New, message sent, replied, closed, discarded and "does not want contact". Anyone who has not replied in 3 days shows up under "Follow up" (Retornar), with a polite second message.
- **Swept neighbourhoods.** Each search stays on the map with its circle, and the app warns you before you repeat the same area and spend your quota.
- **Results.** How many you contacted, how many replied and how many closed, by niche, by neighbourhood and by score band.
- **Spreadsheet and cloud.** The list can be downloaded as a spreadsheet for Excel and, if you want, kept in the cloud (Supabase), with email login.

It works on computers and phones. Without a Google key, the app runs in **demo mode**, with sample businesses.

## What has been tested for real

Tested with a real Google key, on the maintainer's computer, on the free tier and with low daily quotas:

- [x] Real Google Maps search with a radius: barbershops in a neighbourhood of Vitória-ES (20 results, 13 without their own website) and veterinary clinics in a neighbourhood of Viana-ES (2 km radius).
- [x] Reading contacts from those businesses' real websites. Some websites block reading, and the app shows "site não verificado" (website not checked).
- [x] Website preview published on Netlify with `SO_PREVIA=1`: only the previews open, the search stays closed, and the page does not show up in search engines.
- [x] Email login to the cloud list (Supabase), with access only for the owner's email.
- [x] Protection of the API routes: requests from other websites get a 403.
- [x] Windows shortcut that starts the app and opens the browser.
- [x] 115 automated tests passing (`npm test`), with lint, types and build on every pull request.

Tested only in demo mode, on a computer and at phone screen size: the business card, the search summary, the opportunity score, sorting by score, the diagnosis and the message that carries both links. The points are a first guess: they have not been compared with real replies and deals yet.

Not yet tested with real data: saving a contact to the cloud, opening the spreadsheet in Excel, the daily limit in use, the weak-website colours on real websites, and the follow-up after 3 days. If you test any of these, tell us in an issue.

> **Open project, work in progress.** Want to help? See the [Roadmap](#roadmap) and the [contributing guide](CONTRIBUTING.md) (in Portuguese).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
cp .env.example .env.local   # and paste your key into it
npm run dev
```

Open http://localhost:3000.

### Windows shortcut

To open the app with a double click, run `scripts\criar-atalho.ps1` once (right click > Run with PowerShell). It creates the **Radar de Negócios** shortcut on the Desktop. The shortcut starts the app if it is not running and opens the browser. The app runs in a minimised window on the taskbar (its title becomes "next-server"). To stop it, close that window.

## Getting the Google keys

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a project.
2. Link a billing account (Google asks for a card, but there is a free monthly quota). Also create a budget with an email alert.
3. In **APIs & Services > Library**, enable **Places API (New)** and **Maps JavaScript API**.
4. In **APIs & Services > Credentials**, create **two** API keys:
   - **Server key:** under "API restrictions", keep only **Places API (New)**. It goes in `GOOGLE_MAPS_API_KEY`.
   - **Map key:** under "API restrictions", keep only **Maps JavaScript API**, and under "Application restrictions" choose **Websites** with `http://localhost:3000/*` (and your website's address, if you publish it). It goes in `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY`.
   If you swap them, the search fails with a 403 error and the map shows `ApiTargetBlockedMapError`.
5. **To pay nothing**, in **Google Maps Platform > Quotas** set daily limits: `SearchTextRequest per day` (for example 20, which stays within the 1,000 free per month), the other daily Places API (New) quotas at 0, and `Map loads per day` for the Maps JavaScript API at 100. Google's budget only sends alerts; the quotas are what actually stop the spending.

To use it only on your own computer, run `npx next dev -p 3000 -H localhost`, so nobody on your network uses your quota. The API routes only answer the app's own page opened on `localhost`. To open it from another address (for example, from your phone on the same network), put that address in `HOSTS_DA_API` in `.env.local`.

## Cloud list (optional)

Without it, My list stays only in the browser. To keep it in the cloud and not lose it when you clear the browser:

1. Create a free project at [supabase.com](https://supabase.com).
2. In the **SQL Editor**, run the file [`supabase/lista.sql`](supabase/lista.sql), with your email on the last line. Only that email can read and write the list.
3. In **Project Settings > API**, copy the URL and the publishable key to `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.
4. In the app, click **Salvar a lista na nuvem** (save the list to the cloud) and sign in with the link that arrives by email. The list that was already in the browser is uploaded automatically.

Only the place ID and your own data go to the cloud: niche, status, dates, notes and the contacts read from the business's website. Name, phone and address come from Google and stay only in the browser, because the Google Maps Platform terms only allow storing the place ID. On a new device, each contact shows a link to open it on Google Maps.

## Opportunity score

The score is a fixed sum over what the search already brought, with no AI and no extra quota. Click the score to see the reasons: they always add up to the score.

| Need | Points | Contact and chance of closing | Points |
| --- | --- | --- | --- |
| No website of its own | +40 | Has WhatsApp or a mobile | +25 |
| Only social media or WhatsApp | +35 | Has only another phone | +8 |
| Temporary page | +28 | Has an email | +5 |
| Website does not fit phones | +14 | Has social media | +5 |
| Website without padlock | +8 | 50 reviews or more | +15 |
| Website not updated in years | +8 | 10 to 49 reviews | +10 |
| Website looks good | −15 | Niche weight (a guess, adjustable) | 0 to +4 |
| No social media on the website | +5 | | |
| No WhatsApp or email on the website | +5 | | |
| Google rating below 4 (with 5 reviews or more) | +6 | | |
| Fewer than 10 reviews (if the row above does not apply) | +4 | | |

**Quente** (hot) is 75 or more, **morno** (warm) is 45 to 74 and **frio** (cold) is below 45. With no contact channel at all, the score stops at 40. Confidence is high with 4 or 5 checked signals (website, reviews, phone, social media and email), medium with 3 and low with fewer. To tune it, change the table in `src/lib/oportunidade.ts`. The score is not saved anywhere: the app works it out on screen.

## Diagnosis for the client

Click a business, or its score, to see the reasons for the score (for you only) and the link to a page (`/d/...`) with the website situation, the channels found, what was not checked and a short plan. If the business is in the search on screen, it also says how many in that search have their own website. Tick **Incluir na mensagem do WhatsApp** (include in the WhatsApp message) to use the template with the diagnosis and the preview. Sending is still manual.

It works like the preview: everything is inside the link, nothing is stored on a server, and the page does not show up in search engines. The opportunity score is not in the link: it only helps you decide who to contact first. The Google rating and review count are not there either, because the terms do not allow storing or resharing them. As with the preview, the link is not signed: someone could build one with other data.

## Website preview for the client

The **Prévia** (preview) button builds a simple page with the business's name, niche and neighbourhood, its Google rating and its WhatsApp button. At the top, it says it is a proposal, not the official website, and has a button for the client to contact you. If your WhatsApp number is from another country, write it with + and the country code. Nothing is stored on a server: everything is inside the link itself (`/p/...`). The page does not show up in search engines and does not make up prices, reviews or services.

For the client to open it on their phone, publish the previews (see below) with `SO_PREVIA=1`. That way the public address only shows previews and diagnoses, and the search with your key stays on your computer. Then put that address in `NEXT_PUBLIC_PREVIA_URL` in `.env.local`, and the WhatsApp message will include the link.

## Publishing the previews

Use a host whose free plan allows commercial use, because the preview is used to sell websites. Netlify allows it; Vercel's free (Hobby) plan is for personal or non-commercial use only.

On Netlify, create the project from the repository and add `SO_PREVIA=1` in **Project configuration > Environment variables**. Do not put the Google key there.

## Publishing the whole app, behind your login

With `COM_LOGIN=1` instead of `SO_PREVIA=1`, the whole app opens, but only for the owner. Client links (`/p/...` and `/d/...`) stay public, and every API route checks on the server that the caller is in the Supabase `donos` table before spending a search. You need both SQL files in `supabase/`, your address in Supabase's redirect URLs and in the map key's allowed websites, and the variables from `.env.example` on the host. Republish after changing variables. Keep the Google daily quotas low: they are the real spending limit.

## How it works

- `src/app/api/buscar` finds the centre of the neighbourhood with OpenStreetMap (free, no Google quota), calls the Places API (New) text search restricted to a square around the radius, drops whatever falls outside the circle and classifies each business.
- `src/app/api/enriquecer` opens each business's website (and its contact page), extracts emails, WhatsApp and social networks, and looks for signs of a weak website (`src/lib/qualidade.ts`).
- `src/lib/mensagem.ts` builds the message. It can also be edited inside the app.
- `src/lib/oportunidade.ts` works out the score, and `src/lib/diagnostico.ts` builds and checks the diagnosis link.
- My list is saved in the browser (localStorage). Anyone who got a message and did not reply in 3 days shows up under "Retornar", with a second message ready (`src/lib/retorno.ts`), at most twice.
- "Bairros varridos" (swept neighbourhoods) keeps each search with its circle (`src/lib/varreduras.ts`). Before spending a Google search, `src/app/api/local` finds the centre for free and the app warns you if the area was already swept for the same niche. Only the circle, the niche and the counts are stored, because the Google terms do not allow storing place data.

Built with Next.js, Tailwind and `@vis.gl/react-google-maps`.

## Roadmap

Items marked 🌱 are good for first-time contributors.

**More reliable**
- [ ] Confirm with real use: saving to the cloud, the spreadsheet in Excel, the daily limit and the follow-up
- [ ] Tune the opportunity score points with real replies and deals
- [ ] Tune the website (none, weak, good) and phone classification with more real searches
- [ ] Test contact reading on real websites from many niches
- [ ] Limit the number of searches per hour, so whoever publishes the app does not pay strangers' Google bills
- [ ] 🌱 Tests for the API routes, with mocked Google responses
- [ ] Accessibility: keyboard navigation and screen reader support in the list and on the map

**New features**
- [ ] More than 20 results per search, with Google's next page
- [ ] Warn when a business was already contacted in another search
- [ ] More weak-website signs, such as a slow site or no WhatsApp button
- [ ] 🌱 "Copy message" button and message by email
- [ ] 🌱 More niches and a message of its own for each niche
- [ ] 🌱 Shortcut to open the app on macOS and Linux
- [ ] 🌱 English version of the app's interface

**Done**
- [x] Real search with a radius and classification of businesses without a website
- [x] Colours by website status (none, weak, good) and ticking what to save
- [x] Website preview published on Netlify
- [x] My list in the cloud (Supabase), with email login
- [x] Follow-up reminder and a "does not want contact" list
- [x] Map of swept neighbourhoods, with a warning before repeating a search
- [x] Spreadsheet for Excel, daily limit and message variations
- [x] Results dashboard by niche and neighbourhood
- [x] Explained opportunity score and diagnosis for the client
- [x] Windows shortcut
- [x] Security review: API only on your computer, website reading without access to the internal network, database rules

Have another idea? [Open an issue](../../issues/new/choose).

## Contributing

All help is welcome: code, text, ideas or testing. Read the [contributing guide](CONTRIBUTING.md) (in Portuguese), pick an item from the [Roadmap](#roadmap) and open a pull request. Every pull request goes through an automatic check (lint, types, tests and build). Issues and pull requests in English are welcome too.

## Support the project

If Radar de Negócios helped you and you want to help keep it going, support it on [Patreon](https://www.patreon.com/c/gfirecsgo). Contributing code, tests and ideas helps a lot too.

## License

[MIT](LICENSE): you can use, copy, modify and distribute it, including in commercial projects, as long as you keep the license notice.
