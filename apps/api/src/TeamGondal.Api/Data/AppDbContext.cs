using Microsoft.EntityFrameworkCore;
using TeamGondal.Api.Modules.Content;
using TeamGondal.Api.Modules.Racing;

namespace TeamGondal.Api.Data;

/// <summary>
/// One database, one context. Each module keeps its own entities and their configuration
/// (IEntityTypeConfiguration classes in its folder), picked up from this assembly.
/// Code asks for AppDbContext; which database sits behind it (SQLite or Postgres) is chosen at
/// startup by <see cref="DatabaseProvider"/>. Each provider has a small subclass that owns its migrations.
/// </summary>
public abstract class AppDbContext(DbContextOptions options) : DbContext(options)
{
    // Racing
    public DbSet<Driver> Drivers => Set<Driver>();
    public DbSet<RaceEvent> Events => Set<RaceEvent>();

    // Content
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<CrewMember> CrewMembers => Set<CrewMember>();
    public DbSet<CommunityServer> CommunityServers => Set<CommunityServer>();
    public DbSet<Video> Videos => Set<Video>();
    public DbSet<HeroClip> HeroClips => Set<HeroClip>();
    public DbSet<Game> Games => Set<Game>();
    public DbSet<TickerItem> TickerItems => Set<TickerItem>();
    public DbSet<ModSource> ModSources => Set<ModSource>();
    public DbSet<ContentSetting> ContentSettings => Set<ContentSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
