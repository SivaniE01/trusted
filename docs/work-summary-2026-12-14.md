# TrustedtrAiner work summary

**Date:** 14 December 2026

## Summary

The website now has **logins**, an **admin portal** and **online course buying** with Stripe in test mode.

A test card payment worked on Stripe's page. A full payment on the local site, confirmed by Stripe itself, is still to be checked.

The work is committed and pushed on the `feature/accounts` branch (commit `df75974`).

## How buying a course works

```text
Browse the website (no login needed)
        ↓
Open a course and click "Enrol now"
        ↓
Sign in, or sign up and confirm the email
        ↓
The course is in the cart
        ↓
Accept the terms and pay on Stripe's page
        ↓
The course appears under "My account"
```

## What was built

| Area | What it does |
| --- | --- |
| Accounts | Sign up with email confirmation, sign in, password reset. Student, editor and admin roles. |
| Admin portal | Enquiries, assessment answers, website content editing, users, orders and CSV export. |
| Course pages | Each course has its own page. |
| Cart and payment | Add a course, accept the terms, pay on Stripe's page in pounds. |
| After payment | Order marked paid, confirmation email, course shown under My account. |

The old enquiry form was removed. AI Leadership and team training now use a "Contact us" email link.

## Fixes and improvements

- Renamed the course button from "Add to cart" to **Enrol now**.
- Redesigned the **My account** page with course artwork, a cart reminder and clearer orders.
- Fixed a cart error caused by a local server that needed restarting after a database change.
- Cleared developer warnings on the course, admin and sign-up pages.
- Fixed the phone layout of the sign-in pages and one unreliable browser test.

## How it was checked

- Code checks, 73 unit tests and the production build passed.
- 11 browser tests passed. They were last run before the account page redesign.
- The buying journey passed 29 browser checks using simulated Stripe messages.
- A £249 test card payment went through on Stripe's test page. A test script then sent the payment confirmation to the site, which marked the order paid.

## What is left to do

- [ ] Finish a test payment on the local site with the Stripe listener running. One order is still unpaid.
- [ ] Replace the Stripe test secret key, because it was shared in a chat.
- [ ] Decide the refund and cancellation policy, and whether prices include VAT.
- [ ] Decide what a buyer gets after paying, such as a start date or joining link.
- [ ] Write the details text for each course in the admin portal.
- [ ] Go live: hosting, online database, domain, live email and live Stripe keys.
- [ ] Make one real purchase and refund after going live.

## How to test a payment on your computer

1. In one terminal, start the website:
   ```powershell
   cd D:\sivani\trusted
   npm run dev
   ```
2. In a second terminal, start the Stripe listener and keep it open:
   ```powershell
   cd D:\sivani\stripe
   .\stripe.exe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,charge.refunded --forward-to localhost:3000/api/stripe/webhook
   ```
3. Buy a course with card `4242 4242 4242 4242`, expiry `12/34`, CVC `123`.
4. Check that the course appears under **My account**.
