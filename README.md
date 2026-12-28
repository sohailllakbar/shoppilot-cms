# ShopPilot CMS

An online store system. A new shop opens with a finished design, pages and sample products for its trade: clothes, jewellery, skin care, hair care, shoes and bags, perfume, home and gifts, electronics, or anything else. One installation can run one shop or many. Every shop has its own products, customers, orders and website, and cannot see the others.

It has three apps:

| App | Folder | What it is | On your computer |
| --- | --- | --- | --- |
| Store | `apps/storefront` | The website shoppers visit (React, Vite, its own small web server) | http://localhost:3000 |
| Admin | `apps/admin` | Where the shop owner works (Next.js) | http://localhost:3001 |
| API | `apps/api` | Data, prices, orders and rules (Express, MongoDB) | http://localhost:4000 |

`packages/shared` holds what the store and the admin must do the same way, for example how a price or the big picture on the home page is shown.

## Which guide do I need?

| I want to | Read |
| --- | --- |
| try it on my computer | [the next part](#start-it-on-your-computer) |
| put it on the internet | [docs/GOING_LIVE.md](docs/GOING_LIVE.md) |
| check everything before opening | [docs/PRODUCTION_CHECKLIST.md](docs/PRODUCTION_CHECKLIST.md) |
| run my shop (for the shop owner) | [docs/OWNER_GUIDE.md](docs/OWNER_GUIDE.md) |
| show it to a client | [docs/CLIENT_WALKTHROUGH.md](docs/CLIENT_WALKTHROUGH.md) |
| know if it holds on a busy day | [docs/BUSY_DAYS.md](docs/BUSY_DAYS.md) |
| compare it with others | [docs/COMPARISON.md](docs/COMPARISON.md) |
| call the API | [API_MATRIX.md](API_MATRIX.md) and the file in `postman/` |
| know what is done and what is left | [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md) |
| change the code | [AGENTS.md](AGENTS.md) |

`MODULE_STATUS.md`, `PAGE_BUILDER_STATUS.md`, `STOREFRONT_STATUS.md`, `THREADS.md`, `docs/PROJECT_CONTROL.md` and `docs/STOREFRONT_WHITE_LABEL_PLAN.md` are notes from the time it was built. They are not kept up to date.

## Start it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer, and a MongoDB database.

1. Install the packages, in the project folder:

   ```powershell
   corepack enable
   pnpm install
   ```

2. Get a database. Either a free one at [MongoDB Atlas](https://www.mongodb.com/atlas) (add your own IP address under Network Access), or one on your computer with Docker:

   ```powershell
   docker run -d --name shoppilot-mongo -p 27017:27017 mongo:8 --replSet rs0
   docker exec shoppilot-mongo mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"
   ```

   The database must be a "replica set", as both of these are. Without that, orders cannot be saved.

3. Make the settings files, and fill in `MONGODB_URI` and `JWT_SECRET` in the first one. Each file explains its settings.

   ```powershell
   Copy-Item apps/api/.env.example apps/api/.env
   Copy-Item apps/admin/.env.example apps/admin/.env
   Copy-Item apps/storefront/.env.example apps/storefront/.env
   ```

4. Make your own admin. It asks for an email and a password:

   ```powershell
   pnpm --filter @shoppilot/api run create-admin
   ```

5. Start all three apps:

   ```powershell
   pnpm dev
   ```

6. Open http://localhost:3001, sign in and press **Open a new shop** under **Client stores**. You choose what it sells, a look and a name, and get a finished shop with sample products. With the address `noor`, it opens at http://noor.localhost:3000.
   To open it at http://localhost:3000 as well, put its id in `DEFAULT_STORE_ID` in `apps/api/.env` and start again. The id is the last part of the address of the store's page in the admin.

## A demo shop to show

This makes a full shop with products, a sale, a designed home page, reviews, customers and two months of orders. It prints the addresses and a password, which you see only once:

```powershell
pnpm --filter @shoppilot/api run demo-shop --name "Name of the client"
```

Without more words it is a clothes shop. For another trade, add `--type`:

```powershell
pnpm --filter @shoppilot/api run demo-shop --type jewellery --slug demo-jewellery
```

| `--type` | Sells |
| --- | --- |
| `clothes` | Clothes and boutique wear |
| `jewellery` | Rings, necklaces, earrings |
| `skincare` | Creams, serums, make-up |
| `haircare` | Shampoo, oil, brushes |
| `shoes` | Shoes and bags |
| `perfume` | Perfume and attar |
| `home` | Things for the home, and gifts |
| `electronics` | Headphones, watches, chargers |
| `other` | Anything else, without fashion words |

- Run it again before every meeting: you get a fresh shop, with new dates and a new password.
- Take it away with `pnpm --filter @shoppilot/api run demo-shop:remove`. Add `--slug other-name` to both commands to have more than one shop at the same time.
- A demo has made-up orders and reviews, so never turn one into a real shop. For a real client, use **Open a new shop** in the admin.
- It works in the database of `apps/api/.env`. It only changes shops that it made itself; for the name of a real shop it stops and changes nothing.
- Nothing is sent to the made-up customers, and search engines are asked to leave the demo out.
- The photos come from [Unsplash](https://unsplash.com/license) and are there to show the design. A real shop needs photos of its own products.

## Check your work

```powershell
pnpm typecheck
pnpm lint
pnpm --filter @shoppilot/api run test
pnpm build
```

These need a database:

- `pnpm --filter @shoppilot/api run verify` makes temporary stores, shops in them, tries to break in, and deletes them again. Your own stores are left alone.
- `pnpm --filter @shoppilot/api run fresh-start` follows the going-live guide from an empty database. It refuses to run when there is something in it.
- `pnpm --filter @shoppilot/api run busy-day` lets up to 1,000 pretend shoppers into a big shop at once (needs `pnpm build` first, and a database on the same computer). What it found is in [docs/BUSY_DAYS.md](docs/BUSY_DAYS.md).

GitHub runs all of this for every pull request.
