# ShopPilot CMS: master plan

Started 25 December 2026. This is the one list of work left before the first real store goes live.

**Goal:** a fashion store owner with no technical skills can set up, run and trust their store, and
shoppers get a page that feels made for their phone, tablet or computer.

## How the work is done

1. One task at a time, from top to bottom.
2. A task is finished only when its "Done when" line is true and was checked, not guessed.
3. Every finished task is committed. Every finished phase is pushed, opened as a pull request, and merged
   into `main` once its checks pass.
4. Tests that need a store use a temporary one, which is deleted afterwards. The real store's data,
   prices and words are not changed.
5. New packages, and anything that costs money, are asked about first.

Status: `[ ]` to do, `[~]` in progress, `[x]` done.

## Phase 1: Safe and saved

| | Task | Done when |
| --- | --- | --- |
| [x] | **1. Honest product page preview.** Show the store's own products in the Product Detail builder, not made-up ones. | The preview and the real product page agree on price, stock, sizes and photos, on phone, tablet and computer. |
| [x] | **2. Security updates.** Update the outside packages with known security problems (74 reports, 6 critical). | No critical or high report is left in the packages that run in production, or each one left has a written reason. |
| [x] | **3. Automatic checks on GitHub.** Types, lint, tests and builds run on every pull request. | A pull request shows green checks, and a deliberate mistake would turn them red. |
| [x] | **4. Publish the work.** Push the branch, open the pull request, merge. | `main` on GitHub holds all the work and the old pull request 2 is settled. |

## Phase 2: Proven, not assumed

| | Task | Done when |
| --- | --- | --- |
| [x] | **5. Every hero type, live.** Publish each one (Text Over Image, Split, Full Banner, Slider, Video) in a temporary store. | Each one shows correctly in the store on three screen sizes, and no stock photo appears as a fallback. |
| [x] | **6. A full shopping trip.** Guest and signed-in orders, coupon, tax, delivery by city, cancel, return, tracking. | Every total is right in the store, the admin and the invoice, and stock goes down and comes back correctly. |
| [x] | **7. One command to repeat that trip.** A script that runs task 6 against a temporary store and cleans up. | It passes twice in a row and leaves nothing behind. |
| [x] | **8. Security check.** Staff roles, one store reading another's data, file uploads, sign-in limits. | Each rule was tested by trying to break it, and every hole found is closed with a test. |

## Phase 3: Easier and faster

| | Task | Done when |
| --- | --- | --- |
| [x] | **9. Clear questions before deleting.** Replace the browser's plain pop-ups (59 places) with the admin's own window. | No plain pop-up is left. Each one says what happens and whether it can be undone. |
| [x] | **10. The busiest admin pages on a phone.** Announcement bar, Navigation, Coupons, Reviews, Dashboard. | Each main job can be done with a thumb on a 375 px screen. |
| [x] | **11. The old hero editor.** Split the 4,000-line page and remove parts the new builders replaced. | Saved heroes still open and look the same, and no unused editor is left. |
| [x] | **11b. Home page screen and menu.** One list of the home page (move, hide, change, delete, add), a two-level menu with plain names and no dead ends, and builders that are easy on a phone. | An owner finds every page by its name, and changes the hero with one thumb. |
| [x] | **12. Speed and accessibility.** Home, category, product, bag and checkout. | Main photo in under 2.5 s on a simulated phone, no layout jumps, everything works by keyboard and screen reader. |
| [x] | **13. Compare with the competitor again.** Same pages side by side, phone first. | Every point where they are better is fixed or written down with a reason. |

## Phase 4: Ready to hand over

| | Task | Done when |
| --- | --- | --- |
| [x] | **14. Guides.** Going-live steps, an owner's guide in simple words, up-to-date API list and Postman file. | A new person can start the project and a new store by following them. |
| [x] | **15. Final check.** All tests, production builds started for real, one last trip through the store. | Everything passes on `main`. |

# Plan 2: sell more, with less work

Started on 26 December 2026. The same rules as above. The first plan made the store good; this one helps an
owner sell with it, and helps you show it to new clients.

## Phase 5: Sell more

| | Task | Done when |
| --- | --- | --- |
| [x] | **16. A sale on many products at once.** Choose a percentage, what it is for (everything, a category, a collection) and the days. | An owner starts "20% off until Sunday" in under a minute on a phone. The store, the bag and checkout have the same price, and the old prices come back by themselves. |
| [x] | **17. Ads that know what was sold.** Meta (Facebook, Instagram), TikTok and Google Analytics, by typing an id in Settings. | Looking at a product, adding it to the bag and ordering are each reported once. Without an id, nothing is loaded from those companies. |
| [x] | **18. The product list for Instagram, Facebook and Google.** Two addresses per shop with all live products, because Google and Meta want different words. | The list follows Google's and Meta's rules, and price and stock are the same as in the store. |
| [x] | **19. Offers that are true.** The admin warns when a message promises a bigger discount than the store has. | "Up to 40% off" gets a warning when the biggest discount is 20%. |

## Phase 6: A team, and new clients

| | Task | Done when |
| --- | --- | --- |
| [x] | **20. A team page for owners.** Add a helper, choose what they may do, give a new password, switch them off. | An owner does all of it without asking the platform admin, and never above the plan's limit. |
| [x] | **21. A demo shop with one command.** Products, collections, hero, reviews and orders, to show a new client. | One command makes a full shop and one removes it. No other shop is touched. |
| [x] | **22. Small things found on the way.** Staff may mark a waiting customer as told, page titles say what the menu says, the red label is easy to read. | Each one is checked by hand. |
| [x] | **23. Final check.** All tests, the guides, and one trip through the store with a sale on. | Everything passes on `main`. |

# Plan 3: beautiful stores for any trade

Started on 27 December 2026. The same rules as above. Plans 1 and 2 made the store work and sell. This one makes it
**look expensive**, and lets a client open a **finished shop for their own trade** in minutes: clothes, jewellery,
skin care, and more. [STORE_TYPES.md](STORE_TYPES.md) thinks each trade through; this list is the order of the work.

**What we want to win at.** A big platform gives an empty shop, a theme for every trade and a bill for each extra app.
We give a shop that is already right for the trade, with everything inside, in words an owner understands.
Where a big platform stays ahead (card payments in many countries, thousands of apps) we say so.

## Phase 7: A store that looks expensive

| | Task | Done when |
| --- | --- | --- |
| [x] | **24. Real fonts and one text style.** Today the store asks for a font it never loads, and shouts in very heavy capital letters. | Every page uses a font that is really loaded, from a few fixed sizes and weights. No layout jump while it loads. |
| [x] | **25. Product photos without cut corners.** Clean, straight small photos beside the big one, the chosen one clear, the others calm. | No dark or cut corner at any size, with 1, 2, 6 and 12 photos, on phone, tablet and computer. |
| [x] | **26. The right side of the product page.** Name, price, choices, button, promises and details, in a calm order with air between them. | Beside the benchmark store, ours reads at least as well. The button stays on the first screen. |
| [x] | **27. Checkout.** Two clear halves, three short parts, easy fields, the bag always in sight, and a reason to trust. | A guest orders on a phone in under a minute with no field unclear, and it looks like the shop, not like a form. |
| [x] | **28. Sign in and account.** A photo of the shop beside the form, the good reasons to have an account, a friendly account home. | Sign in, create account, forgot and new password, and the account pages are one family. |
| [x] | **29. Bag, thank you, order tracking, wishlist, contact.** The same style as the product page. | No page is left in the old style, checked side by side on three sizes. |
| [x] | **30. Product cards, lists, top and bottom of the page.** Quieter labels, better photos, calmer menu. | A list of products looks like a magazine page, and the main photo still shows in under 2.5 s on a simulated phone. |

Added the same day, after a walk through nine very good stores, from the home page to checkout
([what we saw](STORE_TYPES.md#what-the-best-stores-do-page-by-page)):

| | Task | Done when |
| --- | --- | --- |
| [x] | **53. The home page.** One text style, categories without a hole, more air, promises in one quiet line. | On three sizes, no section looks as if it came from another shop. |
| [x] | **54. Gentle movement.** Photos and titles come up softly while scrolling; a photo grows a little under the mouse. | It never delays reading, stops for people who want less motion, and needs no extra package. |
| [x] | **55. The list of products.** A photo as heading, category buttons, colour dots that change the photo, a heart that is always there. (The fact that counts, such as the metal or the size, comes with task 32.) | A shopper on a phone gets from one category to the next with one tap. |
| [x] | **56. A wishlist without an account.** Kept on the device, and moved into the account at sign-in. | The heart works for everybody at the first tap, and nothing is lost at sign-in. |
| [x] | **57. New blocks for the home page.** A running line of promises, "shop by need", before and after with a slider, a story with photo and text side by side. | An owner adds each one in the admin and sees it before saving. |

## Phase 8: A finished shop for every trade

| | Task | Done when |
| --- | --- | --- |
| [x] | **31. The look of a store.** One choice sets fonts, colours, corners and photo shape. An owner sees it before saving. | Changing the look changes every page at once, and going back is one tap. Old stores look the same until the owner chooses. |
| [x] | **32. The kind of store.** Clothes, jewellery, skin care, shoes and bags, perfume, home and gifts, or anything else. It sets the words, choices and questions. | The product form asks a jeweller about metal and stones, and a skin care shop about ingredients. Nobody sees questions that are not theirs. |
| [x] | **33. Product page parts for each trade.** Metal choice, ring sizes, engraving, ingredients, how to use, skin type, before and after, "goes well with". | Each part shows only when it is filled in, and works by thumb and by keyboard. |
| [x] | **34. Clothes, finished.** Home page, menu, categories, size charts, pages and sample products. | A new clothes shop is ready to show one minute after it is made. |
| [x] | **35. Jewellery, finished.** The same, thought through for jewellery. | The same, and it does not look like the clothes shop in other colours. |
| [x] | **36. Skin care, finished.** The same, thought through for creams and serums. | The same. |
| [x] | **37. Shoes and bags, perfume, home and gifts, anything else.** | Each one opens as a good shop. "Anything else" asks what is sold and has no fashion words. |
| [x] | **58. Hair care and electronics, finished.** Hair type and routine; specifications, what is in the box and warranty. | The same as for the other trades. |
| [x] | **38. "Open a new shop" in four steps.** What do you sell, which look, name and contact, done. | The platform owner makes a client's shop in under two minutes. Sample products leave with one button and never touch real ones. |
| [x] | **39. A demo for every trade.** `demo-shop --type jewellery`. | One command for each kind, tested on an empty database on GitHub. |

## Phase 9: An admin that is easy to love

Seen on 27 December with a test shop of 22 products and 43 orders.

| | Task | Done when |
| --- | --- | --- |
| [x] | **40. Dashboard: today's work first.** The setup list pushes new orders off the screen, and one of its sentences is broken. | New orders are the first thing an owner sees, on a phone too. |
| [x] | **41. Stock.** The page says 0 with 22 products, and asks for a "record" for each one by hand. | Every product and size is there by itself. The number is changed in the list. |
| [x] | **42. Products.** No photos in the list, one change at a time. | Photos in the list; price, stock and "show in store" change right there; several at once. |
| [x] | **43. Orders.** Twelve number boxes come before the first order. | The orders come first, and the next step for each is one tap. |
| [x] | **44. Customers.** It says 0, although 11 people bought. Guests are missing. | Everybody who bought is there, with what they bought and a WhatsApp button. |
| [x] | **45. Collections, messages, newsletter, notifications.** Technical words and up to ten filters. | One main job for each page. An owner without technical skills needs no help. |
| [x] | **46. One design for all admin pages.** Same heading, same lists, readable on a phone, and a light version. | No page with its own style is left. |

## Phase 10: More than a big platform gives for free

| | Task | Done when |
| --- | --- | --- |
| [x] | **47. Bought together and sets.** "Complete the look", "Your routine", a set with its own price. | The bag, checkout, stock and invoice are right with a set in it. |
| [x] | **48. Gifts and personal words.** Gift wrap, a card, engraving. | What the shopper wrote is on the order, the packing slip and the email. |
| [x] | **49. Better offers.** Buy two get one, a free gift from an amount, a price for the first order. | Every total is the same in the bag, at checkout, in the admin and on the invoice. |
| [x] | **50. Bags left behind.** Who put something in the bag and did not order, with a ready WhatsApp message. | An owner writes to them in two taps. Only people who left their number, and never twice for one bag. |
| [x] | **51. Find the right one.** A few questions that lead to a size, a ring size or a skin care routine. | It suggests only products that are in stock, and an owner can change the questions. |
| [x] | **52. Final check.** All tests, a trip through each kind of shop on three sizes, the guides, an honest comparison with the big platforms. | Everything passes on `main`. |

# Plan 4: a shop you run every day

Started 28 December 2026. Plan 3 made shops that open beautifully. This plan is about the days after that: orders
that come by WhatsApp, parcels that come back, a phone that rings when somebody buys, and a shop that can grow.

**What was seen first.** The owner's own main shop still has the test content of the first weeks: a watch that is
called "Canvas Everyday Sneakers", the row "New Arrivals" three times, words that speak to a designer and not to a
shopper. The nine ready-made shops look like real brands, but only a *new* shop can have them. That comes first.

## Phase 11: Your own shop, as good as the samples

| | Task | Done when |
| --- | --- | --- |
| [x] | **59. A ready-made design for a shop that is already there.** Choose one of the nine, see it with your own name, and press one button: look, colours, hero, home page, menu and pages. | Products, orders and customers are untouched, and one button brings the old design back exactly as it was. |
| [x] | **60. The shop checks itself.** The same row twice, words from a template, products without a photo, the same photo on many products, links that lead nowhere. | The owner reads in plain words what to change, with a button that leads there. It never cries wolf in a good shop. |
| [x] | **61. Everything with real data.** The three real shops and the admin, on three sizes. Only looking, nothing is changed. | Every fault that is ours is fixed. |

**What the look at the real shops showed.** 168 pages of the three shops, on a phone, a tablet and a computer: no
fault of ours. What is wrong there is content, and the shop now says it by itself (task 60). An older check cried
wolf over a price that was only rounded; that is fixed. The admin was looked at with a stand-in shop, because only
the owner signs in to the real one.

## Phase 12: Orders from everywhere

| | Task | Done when |
| --- | --- | --- |
| [x] | **62. An order by hand.** For WhatsApp, the phone and the counter: find products, choose sizes, the customer is filled in from last time. | An order takes less than a minute on a phone, with the same prices, offers, delivery and stock as in the store. |
| [x] | **63. The courier's day.** A file for the courier with all parcels of today, many tracking numbers at once, links that know the courier, and the money the courier has paid. | Twenty parcels are sent, and their money is ticked off, without opening one order. |
| [x] | **64. Parcels that come back.** Its own step for a refused parcel, and a quiet sign at a new order of somebody who refused before. | Stock and money are right, and the owner can ask for a part in advance. |
| [x] | **65. "I have paid."** Bank and mobile wallets, each with its own details; the shopper writes the number of the transfer, and the owner checks it. | Nobody has to send a picture by WhatsApp and wait. |
| [x] | **66. Messages of the day.** Ask for a review some days after the parcel, tell them when the cream is nearly empty, say thank you. | One list, one tap each, never twice, and nobody who said no. |

## Phase 13: On the owner's phone, and safe

| | Task | Done when |
| --- | --- | --- |
| [x] | **67. The admin as an app.** On the home screen with its own picture, and a sound when an order comes in. | It works on Android and iPhone without an app store and without a paid service. |
| [x] | **68. A second step at sign-in.** A code from the phone, and a list of the devices that are signed in. | A stolen password is not enough. A lost phone does not lock anybody out. |
| [x] | **69. Everything can be taken along.** Products, customers and orders in files, and a copy of a whole shop for the platform owner. | A copy can be opened again as a shop and is the same. |

## Phase 14: Room to grow

| | Task | Done when |
| --- | --- | --- |
| [x] | **70. A web address of its own.** `noor.pk` instead of a part of ours, for each client. | The owner sees what to write where, and when it works. Old links lead to the new address. |
| [x] | **71. Move in from another platform.** The product files of the two largest ones, with photos, sizes and descriptions. | A shop of a few hundred products is here within an hour, and nothing is lost without a word. |
| [x] | **72. A second language.** English and Urdu or Arabic, with the page turned around. | Every word a shopper sees is there in both, and the page looks made for it. |
| [x] | **73. A journal.** Articles with photos and the products they talk about. | An article is written like a page, and is found by search engines. |
| [x] | **74. What you really earn.** What a product costs you, what delivery and returns take away. | The profit of a month and of each product, with the same numbers as the orders. |
| [x] | **75. Gift cards and credit.** To give away, or instead of money back. | A balance is never wrong, also when two orders use it at once. |

## Phase 15: Proven

| | Task | Done when |
| --- | --- | --- |
| [x] | **76. A busy day.** Hundreds of shoppers at once, measured on GitHub's computers. | Pages stay quick, nothing is sold twice, and the limits are written down honestly. |
| [x] | **77. Final check.** All tests, a trip through each kind of shop on three sizes, the guides, the comparison. | Everything passes on `main`. |

# Plan 5: sell to anyone, and bring them back

Started 29 December 2026. A ready-made shop now looks at least as good as the benchmark store. What is missing is what
a shop can **do**: a client in London or New York, a shopper who pays by card, a customer who bought once and never
comes back.

**What was seen first.** A shop can stand in 21 countries, but the checkout asks nobody for a postcode or a state, so a
shop in England or the USA cannot send a parcel. There is a list of newsletter addresses, but nobody can write a
newsletter. "Analytics" knows orders, not visitors. And a new shop can only be opened by the platform owner.

## Phase 16: A shop in any country

| | Task | Done when |
| --- | --- | --- |
| [ ] | **78. Addresses that fit the country.** Postcode, ZIP code, state, emirate: each country's own words and rules, at the checkout, in the order by hand and in the account, where addresses are kept. | A parcel can be sent in all 21 countries. A shop in Pakistan asks for nothing new. |
| [ ] | **79. Send to other countries.** The shop chooses where it sends and what it costs there. | A shopper sees the price for their country before paying, and a country the shop does not send to cannot be chosen. |
| [ ] | **80. A shop in London and one in New York.** Opened and used from the first click to the invoice: words, tax, ways to pay, dates, sizes. | Nothing on any page or email sounds like another country. |

## Phase 17: Paying by card

| | Task | Done when |
| --- | --- | --- |
| [ ] | **81. The card door.** One place for all payment companies: keys kept locked, the order waits for the money, the company's message is checked before it is believed. | An order is paid once and never twice, also when the message comes late, twice, or from a stranger. |
| [ ] | **82. The first company, for most countries.** The shopper pays on the company's own page; card numbers never touch us. | It follows the company's own guide, and every step passes against a stand-in. The first real payment is the owner's. |
| [ ] | **83. A company for Pakistan.** The same for one that takes local cards and wallets. | The same. |
| [ ] | **84. Money back to the card.** From a return or an order, in full or in part. What nobody paid lets the stock go again. | The order, the stock and "What you earn" agree after each step. |

## Phase 18: Customers who come back

| | Task | Done when |
| --- | --- | --- |
| [ ] | **85. Write a newsletter.** Photos, words and products from the shop, seen as an email before it goes out. | It goes only to people who said yes, once each, and everybody can leave with one tap. |
| [ ] | **86. Emails that send themselves.** Welcome, a bag left behind, "how was it?", "we miss you", a birthday. Each with its own switch and words. | They are off until the owner turns them on, never at night, never two on one day, and never to somebody who said no. |
| [ ] | **87. Points, and bring a friend.** Points for each order become credit; a friend's first order gives both something. | Points follow the order when it is returned, and nobody can be their own friend. |
| [ ] | **88. Questions on a product.** A shopper asks, the shop answers, and the next shopper reads it. | Nothing shows before the shop has answered. |

## Phase 19: More ways to sell

| | Task | Done when |
| --- | --- | --- |
| [ ] | **89. Pre-orders, and made for you.** A product that is not there yet, with a day and a part to pay first. | The day is said before buying and on every message, and the promised number is never passed. |
| [ ] | **90. Sewn to your measurements.** For clothes: a form with pictures, kept for the next time. | The tailor gets a page that can be printed, with every number on it. |
| [ ] | **91. The counter.** Selling in a real shop: scan or tap, take the money, print the receipt, count the cash in the evening. | A sale takes less than 20 seconds, with the same stock and prices as the store. |
| [ ] | **92. Three more trades.** Food and sweets, furniture, children and toys, thought through like the first nine. | Each one opens as a good shop, with its own questions and its own look. |

## Phase 20: Be found, and know why

| | Task | Done when |
| --- | --- | --- |
| [ ] | **93. A search that understands.** Typing mistakes, other spellings (kurti, kurtee), the owner's own words for the same thing. | It finds what a person would find, and stays quick with 5,000 products. |
| [ ] | **94. Visitors, not only orders.** Where they come from, what they look at, where they stop, and what they searched for and did not find. | No cookies, no outside service, nobody can be recognised, and the store does not get slower. |
| [ ] | **95. A page for one advert.** Built from the same parts as the home page, for one sale or one product. | An owner makes one in ten minutes, and sees what it brought. |

## Phase 21: Your own business

| | Task | Done when |
| --- | --- | --- |
| [ ] | **96. ShopPilot's own website.** What it does, the shops of all trades to walk through, and what it costs. | A client understands it in one minute on a phone. |
| [ ] | **97. A client opens a shop alone.** Email, trade, look, name, done, with some days for free. Off until the platform owner turns it on. | It takes two minutes, and nobody can open a hundred shops or take somebody else's name. |
| [ ] | **98. Your clients and their month.** Who has paid, who is late, a friendly reminder, and a shop that rests instead of vanishing. | No shop stops without a warning, and the client's data is always theirs. |
| [ ] | **99. All shops at a glance.** Which shop has a problem: no orders, emails that fail, a certificate that ends. | The platform owner knows before the client calls. |

## Phase 22: Proven

| | Task | Done when |
| --- | --- | --- |
| [ ] | **100. Final check.** All tests, a trip through every trade and three countries on three sizes, a busy day, the guides, the comparison. | Everything passes on `main`. |

**Waits for a yes.** Version 4 of `zod`, the package that checks every message: it has to be downloaded.

## Only the store owner can do these

They need a decision, a real fact or a password, so they are never guessed. They do not stop the work above.

- Choose the free delivery amount: the banner and the checkout say different numbers today.
- Choose the number of days for returns (0 means no returns).
- Real store name, email, WhatsApp number and, if wanted, bank details.
- Real product photos, and measurements for the size charts.
- Email sending account (SMTP), web address, hosting and database plan. These can cost money.
- Run `pnpm --filter @shoppilot/api run create-admin` once on the real database: it makes your own platform
  admin and switches off the old one, whose password was public.
- Change the admin password before going live.
- Say yes to deleting the old test records in the real store.

## Left out on purpose

Express delivery, A/B tests, an AI assistant for editing pages, files to download (their storage costs money every
month). Card payments were on this list until Plan 5; the contract with the payment company stays the owner's. Until Plan 3, other kinds of shops were left out too; the owner decided on 27 December 2026 to open
ShopPilot to other trades.
