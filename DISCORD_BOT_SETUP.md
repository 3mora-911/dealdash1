# DealDash Restaurant Ordering Bot (discord.js v14)

This project provides an advanced `/order` flow with:

- Category + item + quantity selection via **String Select Menus**
- Dynamic cart updates via **Buttons**
- Tip editing via **Modal**
- Per-user order sessions using a `Map`
- Checkout confirmation with disabled components

## Project Structure

```txt
index.js
commands/order.js
utils/menuData.js
utils/orderCalculator.js
```

## 1) Install dependencies

```bash
npm install
```

Already included dependencies:

- `discord.js` (v14)
- `dotenv`

## 2) Create a Discord application + bot

1. Open the Discord Developer Portal:  
   https://discord.com/developers/applications
2. Click **New Application** and name it.
3. Go to **Bot** tab and click **Add Bot**.
4. Under Bot tab:
   - Enable **Message Content Intent**
   - Keep **Server Members Intent** and **Presence Intent** disabled unless you need them.
5. Click **Reset Token** (if needed) and copy your bot token.

## 3) Configure environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set values in `.env`:

```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_application_client_id
GUILD_ID=your_test_server_id
```

Where:

- `DISCORD_TOKEN` = bot token from Bot tab
- `CLIENT_ID` = Application ID from **General Information**
- `GUILD_ID` = test server ID (recommended for instant command updates)

## 4) Invite bot to your server

In Developer Portal:

1. Go to **OAuth2** -> **URL Generator**
2. Select scopes:
   - `bot`
   - `applications.commands`
3. Select bot permissions:
   - Send Messages
   - Embed Links
   - Read Message History
   - Use External Emojis (optional)
4. Open generated URL and invite the bot.

## 5) Deploy slash commands

This bot auto-deploys commands on startup from `index.js`.

- If `GUILD_ID` is set: deploys as **guild commands** (instant updates).
- If `GUILD_ID` is omitted: deploys as **global commands** (can take up to ~1 hour).

## 6) Run the bot

```bash
npm run start
```

You should see logs similar to:

- `Logged in as <botname>`
- `Deployed 1 guild command(s) to <guildId>.`

## 7) Use the command

In Discord, run:

```txt
/order
```

You will get a professional cart embed and interactive ordering controls:

- category/item/quantity selection
- add/remove/clear cart
- tip modal
- delivery/pickup/premium toggles
- checkout confirmation

## Notes

- Interactions are user-locked: only the command invoker can control the order.
- Checkout and cancel disable components to finalize the session.
