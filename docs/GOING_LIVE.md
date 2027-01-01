# Going live

From nothing to a shop on the internet. Do the steps in order. GitHub follows the same steps with an empty database on every pull request, so they are known to work.

You need about five accounts. Some of them cost money, so the owner of the shop decides which:

| For | Example | Needed? |
| --- | --- | --- |
| The database | MongoDB Atlas | Yes |
| Three running apps | Any host that runs Node.js 20.19 or newer | Yes |
| Photos | Cloudinary | Yes |
| A web address | Any domain company | Yes |
| Sending emails | Any SMTP service, or your email company | Very useful: order emails, forgotten passwords |

## 1. The database

1. Make a cluster and a database user with a long password. Do not use the same database as on your own computer.
2. Under **Network Access**, allow the addresses of your host. If the API cannot reach the database, this is nearly always why.
3. Switch on backups. Orders and customers are only stored here.
4. Choose the same region for the database and the API, for example both in Mumbai. Every order asks the database many small questions, so a long way between them makes the checkout slow.
5. Copy the connection address. It becomes `MONGODB_URI`.

## 2. Choose the addresses

You need three, for example:

| App | Address |
| --- | --- |
| Store | `www.example.com` |
| Admin | `admin.example.com` |
| API | `api.example.com` |

**One shop.** The store opens on `example.com` and `www.example.com`. Put the id of the shop in `DEFAULT_STORE_ID` (step 6).

**Many shops.** Every shop gets `its-short-name.example.com`. Send all of them (`*.example.com`) to the store app.

**A shop with its own name**, such as `noor.pk`: see [below](#a-shop-with-its-own-name). It only works with many shops.

Watch out: when an address has a name in front, that name decides which shop opens. `noor.example.com` opens the shop with the short name `noor`, and nothing else. This is also true for the free address of a hosting company, such as `noor.some-host.com`: there, call your app the same as the shop's short name. Endings like `.com.pk` and `.co.uk` are understood.

## 3. The settings

Each app has a file `.env.example` that explains every setting. Type the names and values into the settings page of your host.

| App | Must be set |
| --- | --- |
| `apps/api` | `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `CORS_ORIGIN`, `ADMIN_URL`, `TRUST_PROXY`, the three `CLOUDINARY_` ones, the `SMTP_` ones for emails |
| `apps/admin` | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STOREFRONT_URL` |
| `apps/storefront` | `VITE_API_URL` |

- The settings of the admin and the store are built in. After a change, **build again**.
- With many shops, write `https://{slug}.example.com` in `STOREFRONT_URL` and `NEXT_PUBLIC_STOREFRONT_URL`, exactly with `{slug}`. Then every email and every "See your store" button leads to the right shop. In `CORS_ORIGIN`, `https://*.example.com` stands for all of them.
- `ANTHROPIC_API_KEY` is not needed. With it, owners can let an assistant write product texts and the second language of their shop. Every use costs you money, so set a limit in the account it belongs to.
- Never use the `JWT_SECRET` of your own computer. Whoever knows it can sign in as anybody.
- Sounds for new orders on the phone need nothing else, only `https` for the admin. Changing `JWT_SECRET` signs everybody out, and their phones ask for the news again when they open the admin. The codes from code apps stop working too: everybody with a second step signs in once with a spare code, and sets it up again. A shop that takes cards has to type the keys of its card company again.

## 4. Build and start

| App | Build | Start | It works when |
| --- | --- | --- | --- |
| API | `pnpm install --frozen-lockfile` and `pnpm --filter @shoppilot/api run build` | `pnpm --filter @shoppilot/api run start` | `/health` says the database is `connected` |
| Admin | `pnpm install --frozen-lockfile` and `pnpm --filter @shoppilot/admin run build` | `pnpm --filter @shoppilot/admin run start` | `/login` opens |
| Store | `pnpm install --frozen-lockfile` and `pnpm --filter @shoppilot/storefront run build` | `pnpm --filter @shoppilot/storefront run start` | `/robots.txt` opens |

All three listen on the port in `PORT`, which most hosts set by themselves. Without it they use 4000, 3001 and 3000. On one computer, `pnpm build` and `pnpm start` do all three at once.

Host the store as a **running Node app**, not as "static files". Its server draws the pages, which makes the shop fast and gives every product its own title and photo when somebody shares it.

## 5. Make your admin

On your own computer, with the live `MONGODB_URI` in `apps/api/.env` for this one moment, or in the console of your host:

```powershell
pnpm --filter @shoppilot/api run create-admin
```

It asks for your email and a password of at least 12 characters. The same command gives you a new password if you forget it.

This is the platform admin, who can open every shop. Do not share it. The first versions of this project had an admin with a password that is in the public code. This command switches that admin off, and in production the password does not work any more.

## 6. Make the shop

1. Sign in to the admin and open **Client stores**.
2. Press **Open a new shop**. Choose what it sells, and then a look.
3. Type the name, the web address (for example `noor`; it cannot be changed later), the country, and the name and email of the owner. The plan is under **More choices**: **Free** stops at 25 products and 2 people, **Starter** at 200 and 5, **Pro** has no limit.
4. Press **Open the shop**. A few seconds later it is there, with sample products and a finished home page. The password of the owner is made for you. The owner gets it by email when `SMTP_` is set. If not, copy it now: you see it only once.
5. One shop only: press **Plan and people**, copy the last part of the address in your browser, and put it in `DEFAULT_STORE_ID`. Start the API again.

Nobody can order the samples. The shop takes orders when the owner has taken them away and switched ordering on.

The rest is the owner's work. Give them [the owner's guide](OWNER_GUIDE.md). Their dashboard shows what is still missing.

## 7. Before you tell anybody

Go through [the checklist](PRODUCTION_CHECKLIST.md). The most important point: buy something yourself, on a real phone, and follow it to "delivered".

Do you expect a lot of people on one day, for example because of an advert or a sale? Read [Busy days](BUSY_DAYS.md) first.

## A shop with its own name

An owner can bring a name such as `noor.pk`, under **Settings → Web address**. They see there what to write at the company where they bought it. ShopPilot looks every ten minutes, and moves the shop when three things are true: the lines are right, the name belongs to this shop, and `https://noor.pk` opens.

You need this once:

1. Write `https://{slug}.example.com` in `STOREFRONT_URL` and `NEXT_PUBLIC_STOREFRONT_URL` (step 3). Without `{slug}`, the page tells owners that it is not possible yet.
2. Somebody has to make the certificate for each new name. There are two ways:
   - **By hand, at a hosting company.** Add `noor.pk` and `www.noor.pk` to the store app there. In **Client stores**, the page of a shop tells you when a name is waiting for this. Many companies allow only some names for free, so look at the price first.
   - **By itself, on your own server.** [Caddy](https://caddyserver.com/docs/automatic-https#on-demand-tls) is free and makes a certificate at the first visit. It asks ShopPilot first, so nobody can make it work for strange names:

```
{
	on_demand_tls {
		ask https://api.example.com/api/own-address/certificate
	}
}

https:// {
	tls {
		on_demand
	}
	reverse_proxy localhost:3000
}
```

Good to know:

- The old address leads to the new one, with every link in it.
- When the name does not answer for three hours, shoppers go to the old address again, and the owner gets a notice. It comes back by itself too.
- Whoever proves a name gets it. If somebody buys a name that a shop here had before, the old shop goes back to its old address.
- People who are signed in at the old address sign in again at the new one. A bag without an account starts empty.

## A copy of a shop

On the page of a shop, **Take a copy** gives you the whole shop in one file: products, pages, design, settings, orders, customers and the people who run it. Take one before you delete a shop, and before a big change.

**Client stores → Open a copy** makes a shop from such a file:

- **Everything** brings a shop back, or moves it to another server. It can have its old address again when the old shop is gone.
- **Only the shop, for another client** leaves out the orders, the customers, the people, the logo, the phone and the bank accounts. Add the new owner on its page, and read its pages once: a text can still name the old shop.

Good to know:

- The file holds personal data. Keep it like the keys of the shop.
- Passwords are in it only in a locked form, and only a server with the same `JWT_SECRET` can use them. On another server, people choose new ones.
- The keys of a card company are never in it, so that a second shop cannot take money for the account of the first one. The owner types them again.
- Photos stay in your photo storage. The file holds their addresses, so keep that storage.
- It does not replace the backups of the database (step 1). Those run by themselves, for all shops.

## Updates

1. Read what changed, and let the checks on GitHub turn green.
2. **Update the API first, then the store and the admin.** A new store may ask the API for things an old API does not know.
3. Open the shop, a product and the admin once.

If something is wrong, start the version from before again. The three apps can go back on their own; the data stays.

## When something is wrong

| You see | Look here |
| --- | --- |
| The API does not start: "Missing required environment variable" | That setting is empty (step 3) |
| `/health` is not `connected`, or "Database not reachable" | Network Access of the database (step 1), or a wrong `MONGODB_URI` |
| The store is empty, or says it is not available | The name in front of the address is not the short name of an active shop (step 2), or `DEFAULT_STORE_ID` is missing |
| The admin says it cannot reach the API | `NEXT_PUBLIC_API_URL` was wrong or empty **while building**, or the admin's address is missing in `CORS_ORIGIN` |
| Orders fail, everything else works | The database is not a replica set (Atlas always is one) |
| Photos cannot be uploaded | The three `CLOUDINARY_` settings |
| No emails | The `SMTP_` settings. The dashboard also says so |
| The checkout is slow, everything else is quick | The database is far away from the API (step 1) |
| "Too many requests" for everybody at once | `TRUST_PROXY` is not set, so all visitors count as one |
