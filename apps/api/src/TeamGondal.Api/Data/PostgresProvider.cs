using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using TeamGondal.Api.Migrations.Postgres;
using TeamGondal.Api.Modules.Content;

namespace TeamGondal.Api.Data;

/// <summary>A Postgres server, for when the site outgrows one file (several api instances, heavy writes, search).</summary>
public sealed class PostgresProvider(string connectionString) : DatabaseProvider
{
    public const string Key = "postgres";

    public override string Name => Key;

    public override string Describe()
    {
        var b = new NpgsqlConnectionStringBuilder(connectionString);
        return $"{b.Host}:{b.Port}/{b.Database}";
    }

    public override void AddDbContext(IServiceCollection services) =>
        services.AddDbContext<AppDbContext, PostgresDbContext>(o => o.UseNpgsql(connectionString));

    /// <summary>
    /// Before migrations the schema was made with EnsureCreated; such a database gets the Initial
    /// migration marked as applied first, so its tables and rows are kept.
    /// </summary>
    protected override async Task BeforeMigrateAsync(AppDbContext db, ILogger logger, CancellationToken ct)
    {
        if (!await db.Database.GetService<IRelationalDatabaseCreator>().ExistsAsync(ct)) return;

        // The id is a compile-time constant from our own migration, not input, so building the SQL text is safe.
        var initial = typeof(Initial).GetCustomAttribute<MigrationAttribute>()!.Id;
        var baseline = $"""
            DO $$
            BEGIN
              IF to_regclass('"Events"') IS NOT NULL AND to_regclass('"__EFMigrationsHistory"') IS NULL THEN
                CREATE TABLE "__EFMigrationsHistory" ("MigrationId" varchar(150) PRIMARY KEY, "ProductVersion" varchar(32) NOT NULL);
                INSERT INTO "__EFMigrationsHistory" VALUES ('{initial}', '10.0.0');
                RAISE NOTICE 'Baselined database created before migrations';
              END IF;
            END $$;
            """;
        await db.Database.ExecuteSqlRawAsync(baseline, ct);
    }
}

/// <summary>AppDbContext on Postgres. Its migrations live in Migrations/Postgres.</summary>
public sealed class PostgresDbContext(DbContextOptions<PostgresDbContext> options) : AppDbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Link lists are JSON; Postgres stores them as jsonb.
        foreach (var property in modelBuilder.Model.GetEntityTypes()
                     .SelectMany(t => t.GetProperties())
                     .Where(p => p.ClrType == typeof(List<SocialLinkData>)))
        {
            property.SetColumnType("jsonb");
        }
    }
}

/// <summary>Lets <c>dotnet ef migrations add ... --context PostgresDbContext</c> build the model without a running database.</summary>
public sealed class PostgresDesignTimeFactory : IDesignTimeDbContextFactory<PostgresDbContext>
{
    public PostgresDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<PostgresDbContext>()
            .UseNpgsql("Host=localhost;Database=teamgondal;Username=postgres;Password=postgres")
            .Options);
}
