using Microsoft.EntityFrameworkCore;
using TeamGondal.Api.Modules.Content;

namespace TeamGondal.Api.Data;

/// <summary>
/// The database behind <see cref="AppDbContext"/>. Pick one with DATABASE_PROVIDER ("sqlite" or "postgres").
/// Left unset, a Postgres connection (DATABASE_URL or ConnectionStrings:Default) means Postgres and
/// anything else means SQLite, so a fresh checkout runs with no database server at all.
/// <para>
/// Adding a provider: subclass this and <see cref="AppDbContext"/>, add its migrations with
/// <c>dotnet ef migrations add Name --context XDbContext --output-dir Migrations/X</c>, and list it in
/// <see cref="FromConfiguration"/>. Nothing else in the app knows which database it is on.
/// </para>
/// </summary>
public abstract class DatabaseProvider
{
    public const string ProviderSetting = "DATABASE_PROVIDER";

    /// <summary>"sqlite" or "postgres", as written in DATABASE_PROVIDER.</summary>
    public abstract string Name { get; }

    /// <summary>Where the data lives, safe to log (no passwords).</summary>
    public abstract string Describe();

    /// <summary>Registers AppDbContext, backed by this provider's own context type.</summary>
    public abstract void AddDbContext(IServiceCollection services);

    /// <summary>Brings the schema up to date, then seeds content into an empty database.</summary>
    public async Task PrepareAsync(AppDbContext db, ILogger logger, CancellationToken ct = default)
    {
        await BeforeMigrateAsync(db, logger, ct);
        await db.Database.MigrateAsync(ct);
        logger.LogInformation("Database ready: {Provider} at {Where}", Name, Describe());
        await ContentSeed.ApplyAsync(db, ct);
    }

    /// <summary>A hook for one-off fixes a provider needs before migrating.</summary>
    protected virtual Task BeforeMigrateAsync(AppDbContext db, ILogger logger, CancellationToken ct) => Task.CompletedTask;

    /// <summary>The factory: reads configuration and returns the provider to use.</summary>
    public static DatabaseProvider FromConfiguration(IConfiguration config)
    {
        var postgres = ConnectionStrings.Resolve(config);
        var name = config[ProviderSetting]?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(name))
        {
            name = postgres is null ? SqliteProvider.Key : PostgresProvider.Key;
        }

        return name switch
        {
            SqliteProvider.Key => new SqliteProvider(SqliteProvider.PathFrom(config)),
            PostgresProvider.Key => new PostgresProvider(postgres
                ?? throw new InvalidOperationException("DATABASE_PROVIDER is postgres but DATABASE_URL is not set.")),
            _ => throw new InvalidOperationException($"Unknown DATABASE_PROVIDER '{name}'. Use sqlite or postgres."),
        };
    }
}

public static class DatabaseServiceCollectionExtensions
{
    /// <summary>Chooses the database from configuration and registers it. Returns the choice for startup to prepare.</summary>
    public static DatabaseProvider AddAppDatabase(this IServiceCollection services, IConfiguration config)
    {
        var provider = DatabaseProvider.FromConfiguration(config);
        services.AddSingleton(provider);
        provider.AddDbContext(services);
        return provider;
    }
}
