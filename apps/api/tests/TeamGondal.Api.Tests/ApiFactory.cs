using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using TeamGondal.Api.Data;

namespace TeamGondal.Api.Tests;

/// <summary>The real app on a throwaway SQLite file, migrated and seeded the same way production is.</summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public const string AdminKey = "test-admin-key";

    public string DatabasePath { get; } = Path.Combine(Path.GetTempPath(), $"tg-tests-{Guid.NewGuid():N}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ADMIN_API_KEY", AdminKey);
        builder.UseSetting(DatabaseProvider.ProviderSetting, SqliteProvider.Key);
        builder.UseSetting(SqliteProvider.PathSetting, DatabasePath);
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        SqliteConnection.ClearAllPools();
        foreach (var suffix in new[] { "", "-wal", "-shm" })
        {
            try { File.Delete(DatabasePath + suffix); } catch (IOException) { }
        }
    }
}
