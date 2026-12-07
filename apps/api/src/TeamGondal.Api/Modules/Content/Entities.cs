namespace TeamGondal.Api.Modules.Content;

// Editorial content: who we are, the crew, videos, games, Discord servers and page copy.
// Plain data. How it looks is the web app's business; nothing here holds markup or styling,
// except About text, which allows paragraphs and [links](https://...).

/// <summary>A link to a profile or channel somewhere else.</summary>
public record SocialLinkData(string Platform, string Href, string Label);

/// <summary>One of the site's tabs: Team Gondal itself, or a friend club with its own tab.</summary>
public class Brand
{
    /// <summary>"gondal" or "elite"; also the tab key in the web app.</summary>
    public required string Key { get; set; }
    public required string Name { get; set; }
    public required string Short { get; set; }
    public required string Tagline { get; set; }
    /// <summary>One or two sentences: the hero text.</summary>
    public required string Bio { get; set; }
    /// <summary>Search and link-preview description.</summary>
    public required string Description { get; set; }
    /// <summary>Longer About text: paragraphs separated by a blank line, links as [text](url).</summary>
    public required string About { get; set; }
    public required string AvatarUrl { get; set; }
    /// <summary>Hero clip name used as the poster behind section titles.</summary>
    public string? PosterClip { get; set; }
    public required string DiscordInvite { get; set; }
    /// <summary>Their own website, once they have one.</summary>
    public string? OwnSite { get; set; }
    public List<SocialLinkData> Links { get; set; } = [];
    public int SortOrder { get; set; }
}

public class CrewMember
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public required string Handle { get; set; }
    public required string Role { get; set; }
    public required string Bio { get; set; }
    public string? AvatarUrl { get; set; }
    public required string Initials { get; set; }
    public List<SocialLinkData> Links { get; set; } = [];
    public int SortOrder { get; set; }
}

/// <summary>A Discord server to showcase. Its live name and icon are read from the invite.</summary>
public class CommunityServer
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Invite { get; set; }
    public required string FallbackName { get; set; }
    public required string Blurb { get; set; }
    public bool IsPrimary { get; set; }
    public int SortOrder { get; set; }
}

public class Video
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string YouTubeId { get; set; }
    public required string Title { get; set; }
    /// <summary>Who made it, by name (matches a crew member or brand name).</summary>
    public required string By { get; set; }
    public string? Views { get; set; }
    public int SortOrder { get; set; }
}

/// <summary>A short muted clip behind a hero title. The video files ship with the web app under /clips.</summary>
public class HeroClip
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    /// <summary>Who filmed it, by name.</summary>
    public required string Credit { get; set; }
    public required string Title { get; set; }
    public required string YouTubeId { get; set; }
    /// <summary>Switched off in the admin console: kept, but not shown behind any tab.</summary>
    public bool Hidden { get; set; }
    public int SortOrder { get; set; }
}

public class Game
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public required string Detail { get; set; }
    public int SortOrder { get; set; }
}

public class TickerItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Text { get; set; }
    public int SortOrder { get; set; }
}

/// <summary>Where to get a mod a race needs, by its content folder. Only free mods or the creator's own page.</summary>
public class ModSource
{
    public required string Folder { get; set; }
    public string? By { get; set; }
    public string? Url { get; set; }
}

/// <summary>Single values: the featured playlist and the like.</summary>
public class ContentSetting
{
    public required string Key { get; set; }
    public required string Value { get; set; }
}
