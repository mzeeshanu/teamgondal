using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using TeamGondal.Api.Common;
using TeamGondal.Api.Data;
using TeamGondal.Api.Modules.Content;

namespace TeamGondal.Api.Tests;

public class ContentTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task SeedAsync()
    {
        using var scope = factory.Services.CreateScope();
        await ContentSeed.ApplyAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    [Fact]
    public async Task Seeded_bundle_has_both_tabs_and_the_crew()
    {
        await SeedAsync();
        var bundle = await factory.CreateClient().GetFromJsonAsync<ContentBundle>("/api/content");

        Assert.NotNull(bundle);
        Assert.Equal(["gondal", "elite"], bundle.Brands.Select(b => b.Key));
        Assert.Equal("techyGondal", bundle.Crew[0].Name);
        Assert.Contains(bundle.Crew[0].Links, l => l.Platform == "youtube");
        Assert.Equal("Techy Gondal Convoy", bundle.Settings["featuredPlaylist.title"]);
    }

    [Fact]
    public async Task Seeding_twice_changes_nothing()
    {
        await SeedAsync();
        await SeedAsync();
        var bundle = await factory.CreateClient().GetFromJsonAsync<ContentBundle>("/api/content");
        Assert.Equal(2, bundle!.Brands.Count);
        Assert.Equal(bundle.HeroClips.Count, bundle.HeroClips.Select(c => c.Name).Distinct().Count()); // top-ups ran once
        Assert.True(bundle.HeroClips.Count > 5);
    }

    [Fact]
    public async Task Replacing_a_collection_needs_the_admin_key()
    {
        var response = await factory.CreateClient().PutAsJsonAsync("/api/content/ticker", new[] { "Spa" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Admin_replaces_a_collection_in_order()
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(AdminKeyFilter.HeaderName, ApiFactory.AdminKey);

        var put = await client.PutAsJsonAsync("/api/content/games", new[] { new GameDto("iRacing", "Ovals"), new GameDto("ACC", "GT3") });
        Assert.Equal(HttpStatusCode.NoContent, put.StatusCode);

        var bundle = await client.GetFromJsonAsync<ContentBundle>("/api/content");
        Assert.Equal(["iRacing", "ACC"], bundle!.Games.Select(g => g.Name));
    }

    [Fact]
    public async Task Invalid_items_are_refused()
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add(AdminKeyFilter.HeaderName, ApiFactory.AdminKey);
        var put = await client.PutAsJsonAsync("/api/content/games", new[] { new GameDto("", "No name") });
        Assert.Equal(HttpStatusCode.BadRequest, put.StatusCode);
    }

    [Fact]
    public async Task Admin_switches_clips_off_and_back_on()
    {
        await SeedAsync();
        var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PutAsJsonAsync("/api/content/hero-clips/hidden", new[] { "chase" })).StatusCode);
        client.DefaultRequestHeaders.Add(AdminKeyFilter.HeaderName, ApiFactory.AdminKey);

        var first = (await client.GetFromJsonAsync<ContentBundle>("/api/content"))!.HeroClips[0].Name;
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsJsonAsync("/api/content/hero-clips/hidden", new[] { first })).StatusCode);
        var clips = (await client.GetFromJsonAsync<ContentBundle>("/api/content"))!.HeroClips;
        Assert.Equal([first], clips.Where(c => c.Hidden).Select(c => c.Name));

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync("/api/content/hero-clips/hidden", new[] { "no-such-clip" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsJsonAsync("/api/content/hero-clips/hidden", Array.Empty<string>())).StatusCode);
        Assert.DoesNotContain((await client.GetFromJsonAsync<ContentBundle>("/api/content"))!.HeroClips, c => c.Hidden);
    }
}
