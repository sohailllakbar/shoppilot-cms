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
| [ ] | **22. Small things found on the way.** Staff may mark a waiting customer as told, page titles say what the menu says, the red label is easy to read. | Each one is checked by hand. |
| [ ] | **23. Final check.** All tests, the guides, and one trip through the store with a sale on. | Everything passes on `main`. |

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

Card payments (needs a contract with a payment company), express delivery, A/B tests, an AI assistant for
editing pages, and other kinds of shops. ShopPilot stays a fashion store system.
