using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace TeamGondal.Api.Data;

/// <summary>
/// One file on disk; no database server to run or pay for. On Railway the file sits on a volume
/// mounted into the api service (SQLITE_PATH=/data/teamgondal.db), so the api runs as a single instance.
/// </summary>
public sealed class SqliteProvider(string path) : DatabaseProvider
{
    public const string Key = "sqlite";
    public const string PathSetting = "SQLITE_PATH";
    public const string DefaultPath = "App_Data/teamgondal.db";

    public string Path { get; } = System.IO.Path.GetFullPath(path);

    public override string Name => Key;

    public override string Describe() => Path;

    public static string PathFrom(IConfiguration config) =>
        config[PathSetting] is { Length: > 0 } p ? p : DefaultPath;

    public static string ConnectionString(string path) =>
        new SqliteConnectionStringBuilder { DataSource = path }.ToString();

    public override void AddDbContext(IServiceCollection services)
    {
        Directory.CreateDirectory(System.IO.Path.GetDirectoryName(Path)!);
        services.AddDbContext<AppDbContext, SqliteDbContext>(o => o.UseSqlite(ConnectionString(Path)));
    }

    protected override async Task BeforeMigrateAsync(AppDbContext db, ILogger logger, CancellationToken ct)
    {
        // Write-ahead logging lets reads carry on while a write is in progress. It is stored in the file, so once is enough.
        await db.Database.OpenConnectionAsync(ct);
        try { await db.Database.ExecuteSqlRawAsync("PRAGMA journal_mode=WAL;", ct); }
        finally { await db.Database.CloseConnectionAsync(); }
    }
}

/// <summary>AppDbContext on SQLite. Its migrations live in Migrations/Sqlite.</summary>
public sealed class SqliteDbContext(DbContextOptions<SqliteDbContext> options) : AppDbContext(options)
{
    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        // SQLite has no date-with-offset type and cannot sort or compare one stored as text.
        // Stored as a number instead, StartsAt can be filtered and ordered in the database.
        builder.Properties<DateTimeOffset>().HaveConversion<DateTimeOffsetToBinaryConverter>();
    }
}

/// <summary>Lets <c>dotnet ef migrations add ... --context SqliteDbContext</c> build the model without the app.</summary>
public sealed class SqliteDesignTimeFactory : IDesignTimeDbContextFactory<SqliteDbContext>
{
    public SqliteDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<SqliteDbContext>().UseSqlite("Data Source=design.db").Options);
}
