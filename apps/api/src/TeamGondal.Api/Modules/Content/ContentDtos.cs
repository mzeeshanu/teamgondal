namespace TeamGondal.Api.Modules.Content;

// What the API sends and accepts for content. The BFF reads the whole bundle in one call.

public record BrandDto(
    string Key, string Name, string Short, string Tagline, string Bio, string Description, string About,
    string AvatarUrl, string? PosterClip, string DiscordInvite, string? OwnSite, List<SocialLinkData> Links);

public record CrewMemberDto(string Name, string Handle, string Role, string Bio, string? AvatarUrl, string Initials, List<SocialLinkData> Links);

public record CommunityServerDto(string Invite, string FallbackName, string Blurb, bool IsPrimary);

public record VideoDto(string YouTubeId, string Title, string By, string? Views);

public record HeroClipDto(string Name, string Credit, string Title, string YouTubeId, bool Hidden = false);

public record GameDto(string Name, string Detail);

public record ModSourceDto(string Folder, string? By, string? Url);

public record ContentBundle(
    List<BrandDto> Brands,
    List<CrewMemberDto> Crew,
    List<CommunityServerDto> Servers,
    List<VideoDto> Videos,
    List<HeroClipDto> HeroClips,
    List<GameDto> Games,
    List<string> Ticker,
    List<ModSourceDto> Mods,
    Dictionary<string, string> Settings);
