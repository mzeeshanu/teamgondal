using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace TeamGondal.Api.Modules.Racing;

public class DriverConfiguration : IEntityTypeConfiguration<Driver>
{
    public void Configure(EntityTypeBuilder<Driver> e)
    {
        e.ToTable("Drivers");
        e.Property(d => d.DisplayName).HasMaxLength(64);
        e.Property(d => d.DiscordId).HasMaxLength(32);
        e.Property(d => d.Country).HasMaxLength(64);
        e.HasIndex(d => d.DiscordId).IsUnique();
    }
}

public class RaceEventConfiguration : IEntityTypeConfiguration<RaceEvent>
{
    public void Configure(EntityTypeBuilder<RaceEvent> e)
    {
        e.ToTable("Events");
        e.Property(x => x.Title).HasMaxLength(120);
        e.Property(x => x.Game).HasMaxLength(64);
        e.Property(x => x.Track).HasMaxLength(120);
        e.Property(x => x.CarClass).HasMaxLength(64);
        e.Property(x => x.ServerInfo).HasMaxLength(256);
        e.HasIndex(x => x.StartsAt);
    }
}
