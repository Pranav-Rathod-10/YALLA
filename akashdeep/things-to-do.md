# Akashdeep: things to do

Updated 23 December 2026. These are the steps only you can do, because they need your sign-in, your
money or your decision. Do them from top to bottom and tick them off.

**This repository is public.** Never write a password, key or database link in this file or in chat.
Each step says where the value goes.

| # | What | Cost | Needed for |
| --- | --- | --- | --- |
| 1 | Secure the Yalla Google account | Free | Everything |
| 2 | Clerk (sign-in) | Free | People can log in |
| 3 | Supabase (database) | Free | Trips are saved |
| 4 | Upstash (short-term storage) | Free | The server can run |
| 5 | Render (the server) | Free | The app works online |
| 6 | Cloudflare (the website) | Free | A link you can share |
| 7 | Expo (Android app file) | Free | Android testing |
| 8 | Lawyer | Paid | Before a public launch |
| 9 | Decisions | - | Before a public launch |
| 10 | First drivers and riders | - | Launch |

If a page asks for a card or a paid plan, stop and ask me. Nothing in steps 1 to 7 should need one.
Use the Yalla Google account for all of them.

## 1. Secure the Yalla Google account

The password was shared in chat, so treat it as known to others.

- [ ] Open <https://myaccount.google.com/security> and change the password.
- [ ] Turn on **2-Step Verification**.
- [ ] If you used the same password anywhere else, change it there too.

## 2. Clerk: sign-in

- [ ] Sign in at <https://dashboard.clerk.com>. Open the Yalla application, or create one named `Yalla`.
- [ ] For sign-in options turn on **Email** and **Google**. Leave **Phone** off: SMS is a paid feature.
- [ ] Open **Sessions**, find **Customize session token**, paste this and save:

  ```json
  {
    "name": "{{user.full_name}}",
    "email": "{{user.primary_email_address}}",
    "phone": "{{user.primary_phone_number}}",
    "image": "{{user.image_url}}"
  }
  ```

- [ ] Open **API keys** and copy two values. Both are safe to send me in chat:
  - the **Publishable key** (starts with `pk_test_`)
  - the **Frontend API URL** (ends with `.clerk.accounts.dev`)

Never send the **Secret key** (starts with `sk_`). Yalla does not need it.

This free test mode allows [100 users](https://clerk.com/docs/guides/development/managing-environments).
More than that needs your own web address; see step 9.

## 3. Supabase: database

- [ ] Sign in at <https://supabase.com/dashboard> and create a project:
  - Name `yalla`, plan **Free**, region **Singapore** (the server will be there too).
  - Let it generate the database password and save it in your password manager.
  - If it offers a **Data API**, turn it **off**. Yalla does not use it, and it could open the tables
    to the internet.
- [ ] Press **Connect**, choose **Session pooler**, and copy the link. Replace `[YOUR-PASSWORD]` with
  the database password. If the password has symbols such as `@` or `#`, reset it to one with only
  letters and numbers.
- [ ] Keep the link for step 5. **Do not send it to me.**

A free project is [paused when it is hardly used for a week](https://supabase.com/docs/guides/platform/free-project-pausing).
They email first, and you can wake it from the dashboard.

## 4. Upstash: short-term storage

- [ ] Sign in at <https://console.upstash.com> and create a **Redis** database: name `yalla`, **Free**
  plan, region **Singapore**.
- [ ] Copy the link that starts with `rediss://` (two s). Keep it for step 5. **Do not send it to me.**

## 5. Render: the server

- [ ] Sign in at <https://dashboard.render.com>. Choose **New**, then **Web Service**, then
  **Public Git Repository**, and paste `https://github.com/Pranav-Rathod-10/YALLA`.
- [ ] Fill in:

  | Field | Value |
  | --- | --- |
  | Name | `yalla-api` |
  | Branch | `dev` |
  | Region | Singapore |
  | Root Directory | `services/api` |
  | Language | Docker |
  | Instance type | **Free** |
  | Advanced: Docker Command | `sh start.sh` |
  | Advanced: Health Check Path | `/health` |

- [ ] Add these environment variables:

  | Name | Value |
  | --- | --- |
  | `YALLA_ENV` | `prod` |
  | `YALLA_JWT_SECRET` | press **Generate** |
  | `YALLA_DATABASE_URL` | the Supabase link from step 3 |
  | `YALLA_REDIS_URL` | the Upstash link from step 4 |
  | `YALLA_CLERK_ISSUER` | the Clerk Frontend API URL from step 2 |

- [ ] Press **Create Web Service** and wait until it says **Live**.
- [ ] Open the address it gives you with `/health` at the end. You should see `{"status":"ok"}`.
- [ ] Send me the address (it ends with `.onrender.com`). It is not a secret.

If it fails, copy the last lines of the **Logs** tab to me, but first remove any line with a password.

Two limits of the free plan:

- The server [sleeps after 15 minutes without visitors](https://render.com/docs/free) and takes about
  a minute to wake. Open the app once before you show it to someone.
- New code does not go live by itself here. Press **Manual Deploy** after a change.

## 6. Cloudflare: the website

I suggest Cloudflare instead of Vercel, which was the earlier plan: Vercel's free plan is for
[personal, non-commercial use](https://convika.com/compare/vercel-hobby-commercial-use/).

- [ ] Create a free account at <https://dash.cloudflare.com/sign-up>.
- [ ] On this Mac, open Terminal, run this and approve it in the browser:

  ```bash
  npx wrangler login
  ```

- [ ] Tell me "Cloudflare is ready". I will put the website online and send you its address.
- [ ] Then in Render, under **Environment**, add the lines I send you, so the server accepts the website.

## 7. Expo: Android app file

- [ ] Create a free account at <https://expo.dev/signup>.
- [ ] In Terminal, run this and sign in:

  ```bash
  npx eas-cli login
  ```

- [ ] Tell me "Expo is ready". I will start the build and send you a link that installs on Android.

The phone app still signs in with a phone code, and no SMS is sent. **I have to add Clerk to the phone
app first**, for which I need step 2. Until then only the website can be used online.

The app stores can wait. Both need a paid developer account, and Google asks new personal accounts for
[12 testers over 14 days](https://support.google.com/googleplay/android-developer/answer/14151465).

## 8. Lawyer: before a public launch

Testing with friends can start first. Before inviting the public, show a transport lawyer
[section 6 of the growth plan](../docs/growth/pitch-and-growth-plan.md) and ask:

- [ ] Does Yalla need the Maharashtra aggregator licence, or only a registration, for own-car rides?
- [ ] Drivers can now set **any** price. The 2026 rules say one rider pays at most 25% of the cost, all
  riders together at most 50%, with no profit. Must the app block higher prices, or is it enough to
  tell drivers?
- [ ] If there is an accident, what is Yalla responsible for? Does the car's insurance cover paying riders?
- [ ] Do we need a registered company first?
- [ ] Can they write or check our terms and privacy policy?

If the answer is slow, we can launch with shared cabs only. One setting switches own cars off.

## 9. Decisions I need from you

- [ ] **Web address.** To pass 100 users we need our own, such as `yalla-something.in`. It is paid every
  year. Check the renewal price, not only the first year. Buy it only when testing goes well.
- [ ] **Support contact.** Which email or phone number may we show in the app?
- [ ] **ID check for drivers.** The rules ask for one. By hand for the first 50 drivers, or a paid service?
- [ ] **14 rides a week.** A driver can post at most 14 own-car rides in 7 days, as the rules say. Keep it?

## 10. First drivers and riders

The full plan and speeches are in the [growth plan](../docs/growth/pitch-and-growth-plan.md). To begin:

- [ ] Choose one road and time. My suggestion: Pune to Mumbai, Friday and Sunday evening.
- [ ] List 20 people you know who drive it. Call them; do not only message.
- [ ] Ask each to post one real trip. Get drivers first, then riders.
- [ ] Ask 5 friends to try the website and tell you where they got stuck. Send me what they say.

## What I do, so you can skip it

- Put the website online and connect it to the server, after steps 2, 5 and 6.
- Clerk sign-in in the phone app, after step 2.
- Terms page, support contact and blocking people, once you answer step 9.
- Test the whole thing online, on Android too, before you share the link.

**Start with steps 1 and 2.** They unblock the most.
