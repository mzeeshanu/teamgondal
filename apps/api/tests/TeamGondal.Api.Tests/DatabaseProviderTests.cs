using Microsoft.Extensions.Configuration;
using TeamGondal.Api.Data;

namespace TeamGondal.Api.Tests;

public class DatabaseProviderTests
{
    private static IConfiguration Config(params (string Key, string Value)[] values) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(values.Select(v => new KeyValuePair<string, string?>(v.Key, v.Value)))
            .Build();

    private const string Url = "postgresql://postgres:pw@db.internal:5432/railway";

    [Fact]
    public void Nothing_configured_means_sqlite_in_app_data()
    {
        var provider = Assert.IsType<SqliteProvider>(DatabaseProvider.FromConfiguration(Config()));
        Assert.EndsWith(Path.Combine("App_Data", "teamgondal.db"), provider.Path);
    }

    [Fact]
    public void A_database_url_alone_means_postgres()
    {
        var provider = DatabaseProvider.FromConfiguration(Config(("DATABASE_URL", Url)));
        Assert.IsType<PostgresProvider>(provider);
        Assert.Equal("db.internal:5432/railway", provider.Describe());
    }

    [Fact]
    public void The_provider_setting_wins_over_a_database_url()
    {
        var provider = DatabaseProvider.FromConfiguration(Config(
            ("DATABASE_URL", Url), ("DATABASE_PROVIDER", "SQLite"), ("SQLITE_PATH", "/data/tg.db")));
        Assert.Equal(Path.GetFullPath("/data/tg.db"), Assert.IsType<SqliteProvider>(provider).Path);
    }

    [Fact]
    public void Postgres_without_a_connection_is_a_clear_error()
    {
        var ex = Assert.Throws<InvalidOperationException>(() =>
            DatabaseProvider.FromConfiguration(Config(("DATABASE_PROVIDER", "postgres"))));
        Assert.Contains("DATABASE_URL", ex.Message);
    }

    [Fact]
    public void An_unknown_provider_is_a_clear_error()
    {
        var ex = Assert.Throws<InvalidOperationException>(() =>
            DatabaseProvider.FromConfiguration(Config(("DATABASE_PROVIDER", "mysql"))));
        Assert.Contains("sqlite or postgres", ex.Message);
    }
}
