using Microsoft.EntityFrameworkCore;
using TeamGondal.Api.Common;
using TeamGondal.Api.Data;

namespace TeamGondal.Api.Modules.Content;

public static class ContentEndpoints
{
    public static RouteGroupBuilder MapContentEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/content").WithTags("Content");

        // Everything at once: small, read on every page build, cached by the BFF.
        group.MapGet("/", async (AppDbContext db) => TypedResults.Ok(await Bundle(db)))
            .WithName("GetContent");

        // Admin: each collection is replaced as a whole, in the order given. Until accounts and roles
        // land these sit behind the admin key, like the other write endpoints.
        var admin = group.MapGroup("/").AddEndpointFilter<AdminKeyFilter>();

        admin.MapPut("/brands", (List<BrandDto> items, AppDbContext db) => Replace(db, db.Brands, items, Validate.Brand, (d, i) => new Brand
        {
            Key = d.Key, Name = d.Name, Short = d.Short, Tagline = d.Tagline, Bio = d.Bio, Description = d.Description, About = d.About,
            AvatarUrl = d.AvatarUrl, PosterClip = d.PosterClip, DiscordInvite = d.DiscordInvite, OwnSite = d.OwnSite, Links = d.Links, SortOrder = i,
        }));
        admin.MapPut("/crew", (List<CrewMemberDto> items, AppDbContext db) => Replace(db, db.CrewMembers, items, Validate.Crew, (d, i) => new CrewMember
        {
            Name = d.Name, Handle = d.Handle, Role = d.Role, Bio = d.Bio, AvatarUrl = d.AvatarUrl, Initials = d.Initials, Links = d.Links, SortOrder = i,
        }));
        admin.MapPut("/servers", (List<CommunityServerDto> items, AppDbContext db) => Replace(db, db.CommunityServers, items, d => Validate.Required(d.Invite, d.FallbackName),
            (d, i) => new CommunityServer { Invite = d.Invite, FallbackName = d.FallbackName, Blurb = d.Blurb, IsPrimary = d.IsPrimary, SortOrder = i }));
        admin.MapPut("/videos", (List<VideoDto> items, AppDbContext db) => Replace(db, db.Videos, items, d => Validate.Required(d.YouTubeId, d.Title, d.By),
            (d, i) => new Video { YouTubeId = d.YouTubeId, Title = d.Title, By = d.By, Views = d.Views, SortOrder = i }));
        admin.MapPut("/hero-clips", (List<HeroClipDto> items, AppDbContext db) => Replace(db, db.HeroClips, items, d => Validate.Required(d.Name, d.Credit, d.Title),
            (d, i) => new HeroClip { Name = d.Name, Credit = d.Credit, Title = d.Title, YouTubeId = d.YouTubeId, Hidden = d.Hidden, SortOrder = i }));
        // Which clips are switched off: exactly the names given, every other clip shows.
        admin.MapPut("/hero-clips/hidden", async (List<string> names, AppDbContext db) =>
        {
            var off = names.ToHashSet(StringComparer.Ordinal);
            var clips = await db.HeroClips.ToListAsync();
            var unknown = off.Except(clips.Select(c => c.Name)).ToList();
            if (unknown.Count > 0)
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["names"] = [$"No clip called {string.Join(", ", unknown)}."] });
            foreach (var c in clips) c.Hidden = off.Contains(c.Name);
            await db.SaveChangesAsync();
            return Results.NoContent();
        }).WithName("SetHiddenHeroClips");
        admin.MapPut("/games", (List<GameDto> items, AppDbContext db) => Replace(db, db.Games, items, d => Validate.Required(d.Name),
            (d, i) => new Game { Name = d.Name, Detail = d.Detail, SortOrder = i }));
        admin.MapPut("/ticker", (List<string> items, AppDbContext db) => Replace(db, db.TickerItems, items, d => Validate.Required(d),
            (d, i) => new TickerItem { Text = d, SortOrder = i }));
        admin.MapPut("/mods", (List<ModSourceDto> items, AppDbContext db) => Replace(db, db.ModSources, items, d => Validate.Required(d.Folder),
            (d, _) => new ModSource { Folder = d.Folder, By = d.By, Url = d.Url }));
        admin.MapPut("/settings", async (Dictionary<string, string> items, AppDbContext db) =>
        {
            db.ContentSettings.RemoveRange(db.ContentSettings);
            db.ContentSettings.AddRange(items.Select(kv => new ContentSetting { Key = kv.Key, Value = kv.Value }));
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        return group;
    }

    public static async Task<ContentBundle> Bundle(AppDbContext db) => new(
        Brands: await db.Brands.AsNoTracking().OrderBy(b => b.SortOrder)
            .Select(b => new BrandDto(b.Key, b.Name, b.Short, b.Tagline, b.Bio, b.Description, b.About, b.AvatarUrl, b.PosterClip, b.DiscordInvite, b.OwnSite, b.Links))
            .ToListAsync(),
        Crew: await db.CrewMembers.AsNoTracking().OrderBy(c => c.SortOrder)
            .Select(c => new CrewMemberDto(c.Name, c.Handle, c.Role, c.Bio, c.AvatarUrl, c.Initials, c.Links))
            .ToListAsync(),
        Servers: await db.CommunityServers.AsNoTracking().OrderBy(s => s.SortOrder)
            .Select(s => new CommunityServerDto(s.Invite, s.FallbackName, s.Blurb, s.IsPrimary))
            .ToListAsync(),
        Videos: await db.Videos.AsNoTracking().OrderBy(v => v.SortOrder)
            .Select(v => new VideoDto(v.YouTubeId, v.Title, v.By, v.Views))
            .ToListAsync(),
        HeroClips: await db.HeroClips.AsNoTracking().OrderBy(c => c.SortOrder)
            .Select(c => new HeroClipDto(c.Name, c.Credit, c.Title, c.YouTubeId, c.Hidden))
            .ToListAsync(),
        Games: await db.Games.AsNoTracking().OrderBy(g => g.SortOrder).Select(g => new GameDto(g.Name, g.Detail)).ToListAsync(),
        Ticker: await db.TickerItems.AsNoTracking().OrderBy(t => t.SortOrder).Select(t => t.Text).ToListAsync(),
        Mods: await db.ModSources.AsNoTracking().OrderBy(m => m.Folder).Select(m => new ModSourceDto(m.Folder, m.By, m.Url)).ToListAsync(),
        Settings: await db.ContentSettings.AsNoTracking().ToDictionaryAsync(s => s.Key, s => s.Value));

    private static async Task<IResult> Replace<TEntity, TDto>(
        AppDbContext db, DbSet<TEntity> set, List<TDto> items, Func<TDto, string?> validate, Func<TDto, int, TEntity> map)
        where TEntity : class
    {
        var errors = items.Select((d, i) => (i, error: validate(d))).Where(x => x.error is not null).ToList();
        if (errors.Count > 0)
        {
            return Results.ValidationProblem(errors.ToDictionary(x => $"[{x.i}]", x => new[] { x.error! }));
        }

        set.RemoveRange(set);
        set.AddRange(items.Select(map));
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static class Validate
    {
        public static string? Required(params string?[] values) =>
            values.Any(string.IsNullOrWhiteSpace) ? "A required field is empty." : null;

        public static string? Brand(BrandDto d) =>
            d.Key is not ("gondal" or "elite") ? "Key must be gondal or elite." : Required(d.Name, d.Short, d.AvatarUrl, d.DiscordInvite);

        public static string? Crew(CrewMemberDto d) => Required(d.Name, d.Handle, d.Initials);
    }
}
