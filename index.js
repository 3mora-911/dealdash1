require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Collection,
  Events,
  REST,
  Routes,
} = require("discord.js");

const orderCommand = require("./commands/order");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId) {
  throw new Error(
    "Missing required environment variables: DISCORD_TOKEN and CLIENT_ID must be set.",
  );
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const commands = new Collection();
commands.set(orderCommand.data.name, orderCommand);

async function deploySlashCommands() {
  const rest = new REST({ version: "10" }).setToken(token);
  const commandPayload = commands.map((command) => command.data.toJSON());

  if (guildId) {
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
      body: commandPayload,
    });
    console.log(`Deployed ${commandPayload.length} guild command(s) to ${guildId}.`);
    return;
  }

  await rest.put(Routes.applicationCommands(clientId), { body: commandPayload });
  console.log(`Deployed ${commandPayload.length} global command(s).`);
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);

  try {
    await deploySlashCommands();
  } catch (error) {
    console.error("Failed to deploy slash commands:", error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      const command = commands.get(interaction.commandName);
      if (!command) {
        return;
      }

      await command.execute(interaction);
      return;
    }

    if (
      (interaction.isButton() ||
        interaction.isStringSelectMenu() ||
        interaction.isModalSubmit()) &&
      orderCommand.isOrderInteraction(interaction)
    ) {
      await orderCommand.handleInteraction(interaction);
    }
  } catch (error) {
    console.error("Interaction handling failed:", error);

    if (interaction.isRepliable()) {
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: "Something went wrong while processing that interaction.",
          ephemeral: true,
        });
        return;
      }

      if (!interaction.replied) {
        await interaction.followUp({
          content: "Something went wrong while processing that interaction.",
          ephemeral: true,
        });
      }
    }
  }
});

client.login(token);
