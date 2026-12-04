using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.EntityFrameworkCore.Migrations;
using TeamGondal.Api.Migrations;
using TeamGondal.Api.Modules.Content;

namespace TeamGondal.Api.Data;

public static class DatabaseStartup
{
    /// <summary>
    /// Brings the database up to date and seeds content into an empty one. Before migrations the schema
    /// was made with EnsureCreated; such a database gets the Initial migration marked as applied first,
    /// so its tables and rows are kept.
    /// </summary>
    public static async Task PrepareAsync(AppDbContext db, ILogger logger, CancellationToken ct = default)
    {
        if (!db.Database.IsRelational())
        {
            await db.Database.EnsureCreatedAsync(ct);
        }
        else
        {
            var exists = await db.Database.GetService<IRelationalDatabaseCreator>().ExistsAsync(ct);
            var initial = typeof(Initial).GetCustomAttribute<MigrationAttribute>()!.Id;
            if (exists) await db.Database.ExecuteSqlRawAsync($"""
                DO $$
                BEGIN
                  IF to_regclass('"Events"') IS NOT NULL AND to_regclass('"__EFMigrationsHistory"') IS NULL THEN
                    CREATE TABLE "__EFMigrationsHistory" ("MigrationId" varchar(150) PRIMARY KEY, "ProductVersion" varchar(32) NOT NULL);
                    INSERT INTO "__EFMigrationsHistory" VALUES ('{initial}', '10.0.0');
                    RAISE NOTICE 'Baselined database created before migrations';
                  END IF;
                END $$;
                """, ct);
            await db.Database.MigrateAsync(ct);
            logger.LogInformation("Database migrated");
        }

        await ContentSeed.ApplyAsync(db, ct);
    }
}
