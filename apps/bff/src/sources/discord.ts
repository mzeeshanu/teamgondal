import { swr } from "../lib/cache";

export type DiscordServer = { name: string; icon: string | null };

async function read(invite: string): Promise<DiscordServer | null> {
  const code = invite.split("/").pop();
  if (!code) return null;
  try {
    const res = await fetch(`https://discord.com/api/v10/invites/${code}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { guild?: { id: string; name: string; icon: string | null } };
    if (!data.guild) return null;
    const { id, name, icon } = data.guild;
    return { name, icon: icon ? `https://cdn.discordapp.com/icons/${id}/${icon}.png?size=128` : null };
  } catch {
    return null;
  }
}

/**
 * Server name and icon for a public invite link, from Discord's unauthenticated invite endpoint.
 * Null when the invite is invalid, expired or Discord is unreachable.
 */
export const inviteServer = swr(3_600_000, read);
