using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace TeamGondal.Api.Modules.Content;

internal static class LinksColumn
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    /// <summary>Stores a list of links as one jsonb column.</summary>
    public static void HasLinks<T>(this EntityTypeBuilder<T> e, System.Linq.Expressions.Expression<Func<T, List<SocialLinkData>>> links) where T : class =>
        e.Property(links)
            .HasColumnType("jsonb")
            .HasConversion(
                v => JsonSerializer.Serialize(v, Json),
                v => JsonSerializer.Deserialize<List<SocialLinkData>>(v, Json) ?? new List<SocialLinkData>(),
                new ValueComparer<List<SocialLinkData>>(
                    (a, b) => (a ?? new()).SequenceEqual(b ?? new()),
                    v => v.Aggregate(0, (h, l) => HashCode.Combine(h, l.GetHashCode())),
                    v => v.ToList()));
}

public class BrandConfiguration : IEntityTypeConfiguration<Brand>
{
    public void Configure(EntityTypeBuilder<Brand> e)
    {
        e.HasKey(b => b.Key);
        e.Property(b => b.Key).HasMaxLength(32);
        e.Property(b => b.Name).HasMaxLength(80);
        e.Property(b => b.Short).HasMaxLength(40);
        e.Property(b => b.Tagline).HasMaxLength(120);
        e.Property(b => b.Bio).HasMaxLength(600);
        e.Property(b => b.Description).HasMaxLength(300);
        e.Property(b => b.About).HasMaxLength(4000);
        e.Property(b => b.AvatarUrl).HasMaxLength(512);
        e.Property(b => b.PosterClip).HasMaxLength(64);
        e.Property(b => b.DiscordInvite).HasMaxLength(256);
        e.Property(b => b.OwnSite).HasMaxLength(256);
        e.HasLinks(b => b.Links);
    }
}

public class CrewMemberConfiguration : IEntityTypeConfiguration<CrewMember>
{
    public void Configure(EntityTypeBuilder<CrewMember> e)
    {
        e.Property(c => c.Name).HasMaxLength(80);
        e.Property(c => c.Handle).HasMaxLength(80);
        e.Property(c => c.Role).HasMaxLength(40);
        e.Property(c => c.Bio).HasMaxLength(600);
        e.Property(c => c.AvatarUrl).HasMaxLength(512);
        e.Property(c => c.Initials).HasMaxLength(4);
        e.HasLinks(c => c.Links);
    }
}

public class CommunityServerConfiguration : IEntityTypeConfiguration<CommunityServer>
{
    public void Configure(EntityTypeBuilder<CommunityServer> e)
    {
        e.Property(s => s.Invite).HasMaxLength(256);
        e.Property(s => s.FallbackName).HasMaxLength(80);
        e.Property(s => s.Blurb).HasMaxLength(300);
    }
}

public class VideoConfiguration : IEntityTypeConfiguration<Video>
{
    public void Configure(EntityTypeBuilder<Video> e)
    {
        e.Property(v => v.YouTubeId).HasMaxLength(32);
        e.Property(v => v.Title).HasMaxLength(200);
        e.Property(v => v.By).HasMaxLength(80);
        e.Property(v => v.Views).HasMaxLength(16);
    }
}

public class HeroClipConfiguration : IEntityTypeConfiguration<HeroClip>
{
    public void Configure(EntityTypeBuilder<HeroClip> e)
    {
        e.Property(c => c.Name).HasMaxLength(64);
        e.Property(c => c.Credit).HasMaxLength(80);
        e.Property(c => c.Title).HasMaxLength(200);
        e.Property(c => c.YouTubeId).HasMaxLength(32);
    }
}

public class GameConfiguration : IEntityTypeConfiguration<Game>
{
    public void Configure(EntityTypeBuilder<Game> e)
    {
        e.Property(g => g.Name).HasMaxLength(80);
        e.Property(g => g.Detail).HasMaxLength(200);
    }
}

public class TickerItemConfiguration : IEntityTypeConfiguration<TickerItem>
{
    public void Configure(EntityTypeBuilder<TickerItem> e) => e.Property(t => t.Text).HasMaxLength(60);
}

public class ModSourceConfiguration : IEntityTypeConfiguration<ModSource>
{
    public void Configure(EntityTypeBuilder<ModSource> e)
    {
        e.HasKey(m => m.Folder);
        e.Property(m => m.Folder).HasMaxLength(128);
        e.Property(m => m.By).HasMaxLength(80);
        e.Property(m => m.Url).HasMaxLength(512);
    }
}

public class ContentSettingConfiguration : IEntityTypeConfiguration<ContentSetting>
{
    public void Configure(EntityTypeBuilder<ContentSetting> e)
    {
        e.HasKey(s => s.Key);
        e.Property(s => s.Key).HasMaxLength(64);
        e.Property(s => s.Value).HasMaxLength(2000);
    }
}
