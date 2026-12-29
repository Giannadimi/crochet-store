# To do: Jasmine Crochet

Checked against the project on 29 December 2026. Tick things off with `[x]`.

**(You)** = only the shop owner can do it. **(Code)** = Claude can build it.

## 1. Must be done before selling

- [ ] **(You)** Take real photos of every product. There are none yet, so the shop shows drawings.
      Aim for 3 or more each: the whole piece, a close-up, and worn or in use.
- [ ] **(You)** Check every product in the admin: name, price, stock, sizes, yarn and making time. The
      shop still shows the 11 example products.
- [ ] **(You)** Ask an accountant about business registration, receipts or invoices (myDATA), VAT, and
      selling outside the EU. Checkout accepts the UK, Switzerland and Norway, where customs can apply.
- [ ] **(You + Code)** Add the legal pages: Terms, Privacy, and Returns and refunds. There are none.
      Decide the rules first: how many days, who pays the return postage, and what happens with
      made-to-order pieces. Have a lawyer or accountant check the text, including the EU right to
      withdraw from online orders.
- [ ] **(You + Code)** Show who runs the shop: business name, address, tax details and a contact email.
      Today the only contact is Instagram.
- [ ] **(You)** Buy a domain, for example `yourshop.gr`, and connect it in Vercel.
- [ ] **(You)** Set up Resend with that domain and add `RESEND_API_KEY` and `EMAIL_FROM`. Without this,
      customers get no order emails from the shop. A Gmail address can't be the sender.
- [ ] **(You)** Activate the Stripe account and put the live keys and live webhook in Vercel. This
      computer uses test keys.
- [ ] **(You)** Move the Vercel account to the Pro plan. The free Hobby plan is for non-commercial sites only.
- [ ] **(You)** Add the missing settings in Vercel: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and
      `RESEND_API_KEY`. When there is a domain, change `NEXT_PUBLIC_SITE_URL` to it.
- [ ] **(You)** Check that Vercel has every setting listed in `.env.example`, with the real site address.
- [ ] **(You + Code)** Place a full test order: pay, get the email, see it in the admin, mark it as
      shipped, open the tracking page. Then do one small real order and refund it.

## 2. Makes it look professional

- [ ] **(You)** Send the TikTok and Facebook links for "Follow us" in the footer.
- [x] **(Code)** A picture for shared links (Instagram, Viber, WhatsApp).
- [x] **(Code)** For Google: sitemap, robots file, page titles and descriptions in both languages, and shop
      and product details.
- [ ] **(You)** Once the domain is connected, add the shop to Google Search Console. Put the code it gives you in
      Vercel as `GOOGLE_SITE_VERIFICATION`, deploy again, then submit `https://YOUR_DOMAIN/sitemap.xml`.
- [x] **(Code)** Visitor statistics and page speed, without cookies.
- [ ] **(You)** Turn them on in Vercel: open the project, then **Analytics** and **Speed Insights**, and press Enable.
- [ ] **(You + Code)** Add a size guide with measurements in cm.
- [ ] **(You + Code)** Add an "About" page: who makes the pieces, with a photo.
- [x] **(Code)** A friendly error page in the shop.
- [ ] **(You)** Decide about languages: show the English/Greek switch again, or use only one language.

## 3. Makes it safer

- [x] **(Code)** Limit wrong passwords in the admin: 5 tries, then a 15-minute wait.
- [x] **(You + Code)** Run `supabase/migrations/0008_login_attempts.sql` in Supabase, so the limit is shared by
      all of the shop's servers.
- [ ] **(Code)** Add "Forgot password" by email. Today, if the only owner forgets it, the account has to be
      deleted in the database. Needs Resend first.
- [ ] **(Code)** Get an alert when something breaks, such as a payment that doesn't become an order.
- [ ] **(You)** Check which backups the Supabase plan includes.
- [ ] **(Code)** Run the type check and browser tests automatically on every change. The tests aren't in
      the project yet.

## 4. Later, to sell more

- [ ] **(Code)** Handle refunds in the admin: mark the order as refunded and put the stock back.
- [ ] **(Code)** "Email me when it's back" for sold-out pieces.
- [ ] **(You + Code)** Customer reviews, only from real orders.
- [ ] **(You + Code)** A newsletter for new pieces.
- [ ] **(Code)** Gift note or gift wrapping in the basket.
