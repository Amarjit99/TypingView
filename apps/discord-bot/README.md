# TypeQuest Discord Bot

Discord bot for the TypeQuest typing game platform. Provides leaderboards, profiles, guild stats, challenges, and tournament management.

## Commands

| Command | Description |
|---------|-------------|
| `/ping` | Check bot latency |
| `/profile [user]` | Show TypeQuest profile stats |
| `/leaderboard [category] [period]` | Show top 10 players |
| `/guild <name>` | Show guild stats and top members |
| `/daily` | Show today's daily challenges |
| `/link <code>` | Link Discord to TypeQuest account |
| `/challenge <user> [type] [wager]` | Challenge a user to a typing duel |
| `/tournament [status]` | Show active tournaments |

## Setup

1. Create a Discord application at https://discord.com/developers/applications
2. Create a bot user and copy the token
3. Copy `.env.example` to `.env` and fill in values
4. Install dependencies: `npm install`
5. Deploy slash commands: `npm run deploy-commands`
6. Start the bot: `npm start`

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DISCORD_TOKEN` | Discord bot token |
| `CLIENT_ID` | Discord application client ID |
| `GUILD_ID` | Guild ID for guild commands (optional) |
| `API_URL` | TypeQuest API URL |
| `API_KEY` | API key for bot endpoints |
| `LEADERBOARD_CHANNEL_ID` | Channel for daily leaderboard posts |
| `WEEKLY_DIGEST_CHANNEL_ID` | Channel for weekly digest posts |
