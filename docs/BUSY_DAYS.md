# Busy days

What happens when a sale starts, or a famous person shows your shop, and hundreds of people come at once? We tried it, and this page says what we found: what holds, how fast it is, and where it ends.

GitHub repeats the test for every pull request. You find the newest numbers there under **Checks → Database checks (busy-day) → Summary**. On your own computer:

```powershell
pnpm build
pnpm --filter @shoppilot/api run busy-day
```

It only works with a database on the same computer (`127.0.0.1`), so it can never fill a real shop with made-up orders.

## Nothing is sold twice

These four are more important than speed. If one of them ever fails, the check on GitHub turns red.

| Everybody presses the button in the same moment | Result |
| --- | --- |
| 300 people order the last 40 pieces | 40 orders, 0 pieces left. The other 260 read "Sorry, … is sold out" |
| 100 people order the last 10 of one size | 10 orders. The other sizes keep their pieces |
| 100 people use a code that is for the first 25 | 25 orders have the discount |
| 40 people pay with the same gift card of 5,000 | 4 can pay with it, together exactly 5,000 |

After each crowd the test also compares: as many orders in the list as people who read "thank you", the same number of pieces gone from the shelves, a number of its own for every order, and a notice for the owner about each.

## How long people wait

The shop in the test has 500 products and 5,000 old orders. The pretend shoppers open pages with all their files, look at lists and products, fill the bag, ask for the sum and order, while the owner looks at the orders and the numbers.

The table says how long **95 of 100** waited, on 29 December 2026.

| People at the same time | Opening the shop | The next page | Into the bag | Ordering | Answers every second |
| --- | --- | --- | --- | --- | --- |
| 100 | 0.05 s | 0.01 s | 0.03 s | 0.03 s | 175 |
| 300 | 0.15 s | 0.06 s | 0.15 s | 0.3 s | 550 |
| 600 | 0.5 s | 0.4 s | 0.6 s | 2.3 s | 980 |
| 1,000 | 2.8 s | 2.5 s | 3.0 s | 2.0 s | 1,370 |

Not one answer was wrong or missing, not even with 1,000 people. With 1,000 the shop becomes slow, and that is where the test stops.

The numbers move from day to day, because GitHub gives us a different computer each time. The checks only fail above 1 second for up to 300 people, and above 5 seconds for 600.

### What "at the same time" means

300 people at the same time is a lot. When a visit takes three minutes, it means 6,000 visits in one hour. And the pretend shoppers are in a hurry: they click every one to five seconds, while real people read and think much longer.

## What these numbers do not say

- **Everything shared one computer** with four processors: the API, the store, the database, and the shoppers themselves. On real servers each part has its own, which helps.
- **There was no distance.** In real life the way to the phone comes on top: usually 0.05 to 0.3 seconds, more on a weak mobile network. Photos come from Cloudinary and were not part of the test.
- **The database was next door.** An order asks the database many small questions, one after the other. A database on another continent makes each of them wait. This is the most common reason for a slow checkout.
- **Emails were off.** Your email company has limits of its own. The shop never waits for an email, so a slow one does not slow down an order.
- It ran for a minute or two, not for a whole day.

## Get ready for a big day

1. **Put the API and the database into the same region**, for example both in Mumbai or both in Frankfurt. Nothing else helps as much.
2. **Choose a database that is not a free one.** Free ones are shared with strangers and are slowed down when they are busy.
3. **Give the API and the store one full processor each.** Neither can use much more than one, so a bigger computer does not make them faster.
4. **Put a content network in front of the store** (many hosts have one built in). The files under `/assets/` never change under the same name, so it may keep them. It must not keep the pages themselves.
5. Send your message in parts. Two groups an hour apart are easier for the shop, and for whoever answers on WhatsApp.
6. Do not change products or designs in the hour of the rush. Every save makes the shop read everything again.

### More than one copy of the API

You can run several copies behind one address. Everything above about orders stays true, because the database decides who gets the last piece. Three things to know:

- What you save is seen at once on the copy that saved it, and within a minute on the others.
- The limits against too many requests count for each copy on its own.
- When many people want the same product, the copies get in each other's way and try again. It stays right, but it is slower than one copy.

The store's web server can run in as many copies as you like.

## What we changed because of this test

Before, the last of 300 people who wanted the same dress waited 18 seconds, and with 600 people the next page took over 3 seconds. Four things made the difference. Keep them in mind when you change this code:

| What | Where |
| --- | --- |
| People who want the same product, code or gift card stand in line, instead of all trying at once and starting again | `apps/api/src/utils/take-turns.ts` |
| A crowd that asks the same question gets one shared answer | `apps/api/src/middleware/public-cache.middleware.ts` |
| An order only makes the API forget the lists with the products that were bought. Asking for the sum makes it forget nothing. A new address that shoppers write to, but that changes nothing for others, belongs in `privateWrites` | the same file |
| The store draws a page once and uses it again for up to 30 seconds, as long as everything on it is still the same | `apps/storefront/server/drawnPages.ts` |

To see which functions take the time, add `work` at the end:

```powershell
pnpm --filter @shoppilot/api run busy-day 600 20 work
```
