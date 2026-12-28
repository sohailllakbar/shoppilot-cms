# Showing ShopPilot to a client

Ten minutes, calm and about their business. The client should leave with one thought: "I can run this shop myself."

## Before the meeting

1. Make a fresh demo of **their** trade with **their** name on it. The [README](../README.md#a-demo-shop-to-show) lists all trades:

   ```powershell
   pnpm --filter @shoppilot/api run demo-shop --type jewellery --name "Name of the client"
   ```

2. Open the shop on your phone and tap through it once.
3. Sign in to its admin on your computer. The command shows you how.

Show the demo, not the shop of another client.

## The shop, on a phone (5 minutes)

Most of their customers will come on a phone, so show that first.

1. **Home page.** Scroll slowly. "This is your shop. You can change every photo and every word yourself."
2. **A category.** Tap a colour dot, a heart and one filter. "Your customers find the right one in a few taps."
3. **A product.** Make the photo big. Show what is special for their trade: ring sizes for a jeweller, ingredients for creams, the size finder for clothes, what is in the box for electronics.
4. **Better together.** Some products have a set below the button. Put both in the bag. "Your customers buy more, and they see what they save."
5. **The bag and checkout.** Say that it is a gift, and write a card. Order with cash on delivery. "No account needed. Name, phone, address, done."
6. **The order page.** "Your customer sees where the order is, and gets an email."

## The admin (5 minutes)

1. **Dashboard.** Your order is there. "This is what you see every morning."
2. **The order.** Confirm it. Show the packing slip with the card to cut out, and the invoice.
3. **Add a product.** Take a photo on your phone and write a name and a price. Show it in the shop a moment later. This one always works best.
4. **Your website → Look and colours.** Choose another look, and watch the whole shop change. Do not save it.
5. **Your website → Home page.** Move one part up.

Pick one more that fits their day:

- They sell on WhatsApp and Instagram: **Orders → New order**. "Write down what somebody asked for in a chat. The price, delivery and stock are right by themselves."
- They send parcels every day: **Orders → Courier**. "One file for the courier, all numbers at once, and you see how much cash they still owe you."
- They do not know if they make money: **What you earn**. "Not what you sold. What is left."

## If there is time

- Questions that find the right product: **Your website → Find the right one**. Press **Use the ready-made questions**, save, and answer them on the phone. For creams and hair care this is the best moment of the whole visit.
- Buy 2, get 1 free: **Products → Offers**.
- People who left at the checkout: **Orders → Bags left behind**.
- A sale with an end date: **Products → Sales**.
- A gift card, sent on WhatsApp: **Products → Gift cards and credit**.
- The shop in Urdu or Arabic: **Settings → Languages**.
- A sound on the phone for every order: the bell at the top. This needs the shop on the internet, with `https`.
- A message at the top of every page: **Your website → Announcement bar**.
- Helpers with fewer rights: **Settings → Your team**.

## Do not show

- Code, a terminal, or lists of API addresses. If the client is technical, do that at the end.
- Things that are not ready. Do not promise a date for them either.

## Questions you will get

| They ask | You say |
| --- | --- |
| Can it look like my brand? | Yes. Logo, colours and one of six looks, and every photo is yours. |
| Can I pay by card in it? | Today: cash on delivery and bank transfer. An online payment company can be connected as extra work. |
| Can I put my products in myself? | Yes, one by one, or many at once from a table. |
| I have a shop somewhere else already. Must I type everything again? | No. **Products → Move in from another shop** reads the export file of the two largest shop platforms: products, sizes, photos and prices. Old links lead to the new pages. |
| Can I use my own address, such as noor.pk? | Yes. They buy it, and **Settings → Web address** shows what to do. |
| What if hundreds of people come at once? | It was tested with 1,000 pretend shoppers in one moment. Nothing was sold twice. The [numbers](BUSY_DAYS.md) are written down. |
| Can I leave again and take my data with me? | Yes. **Settings → Your data as files** gives them orders, customers and products for Excel. |
| Is my data mixed with other shops? | No. Every shop has its own products, orders and customers. |
| What does it cost each month? | The server, the database and photo storage. Say the real numbers for their size. |

## They say yes

1. In the admin, open **Client stores** and press **Open a new shop**. It takes about two minutes while the client watches.
2. Send the owner their sign-in and [the owner's guide](OWNER_GUIDE.md).
3. Ask for what only they have: logo, real product photos, prices, phone number, delivery prices and return days.

Never turn the demo into the real shop. It has made-up orders and reviews.

## A short text for Fiverr or Upwork

> I build online shops that you can run yourself. Whether you sell clothes, jewellery, skin care, perfume, shoes, electronics or something else, you get a shop made for your trade: a designed home page, product pages that answer what your customers ask, a quick checkout with cash on delivery, and a simple admin for products, orders and offers. It works beautifully on a phone, and you need no technical skills.
