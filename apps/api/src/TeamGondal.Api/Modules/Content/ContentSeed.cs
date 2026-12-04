using Microsoft.EntityFrameworkCore;
using TeamGondal.Api.Data;

namespace TeamGondal.Api.Modules.Content;

/// <summary>
/// The content the site launched with (it used to live in the web app's code). Written once, into an
/// empty database; after that the database is the source and admins change it through the API.
/// Later additions are top-ups: each runs once (a ContentSetting remembers it), so an admin's edits after
/// that stay.
/// </summary>
public static class ContentSeed
{
    private const string GondalDiscord = "https://discord.gg/VJtXHF38TP";
    private const string EliteDiscord = "https://discord.gg/3R7Znhz9j";

    private static SocialLinkData L(string platform, string href, string label) => new(platform, href, label);

    public static async Task ApplyAsync(AppDbContext db, CancellationToken ct = default)
    {
        if (!await db.Brands.AnyAsync(ct))
        {
            await SeedAsync(db, ct);
        }
        await TopUpAsync(db, "seed.clips.2", AddMoreClips, ct);
    }

    private static async Task TopUpAsync(AppDbContext db, string key, Func<AppDbContext, CancellationToken, Task> add, CancellationToken ct)
    {
        if (await db.ContentSettings.AnyAsync(s => s.Key == key, ct))
        {
            return;
        }
        await add(db, ct);
        db.ContentSettings.Add(new ContentSetting { Key = key, Value = DateTime.UtcNow.ToString("O") });
        await db.SaveChangesAsync(ct);
    }

    /// <summary>More clips behind the game menu and the home hero, so a visit rarely sees one twice.</summary>
    private static async Task AddMoreClips(AppDbContext db, CancellationToken ct)
    {
        const string t = "techyGondal", e = "Elite Automotive Club";
        (string name, string credit, string title, string video)[] clips =
        [
            ("la-canyons", t, "A minute away from reality, LA Canyons", "kwgb3P7k8ao"),
            ("f2004-ring", t, "Ferrari F2004 on the Nordschleife", "JwtoZwoh0N0"),
            ("mclaren-ring", t, "1000HP McLaren in the Green Hell", "gXIvxLuAU6k"),
            ("m5-night", t, "BMW E39 M5 at night", "Okdjg-82sFo"),
            ("xbow-canyons", t, "LA Canyons cruise with friends", "l-OB01b7Rw4"),
            ("srp-mitsubishi", t, "Cruising SRP, two Mitsubishis", "Yryrk8_ymQM"),
            ("fdr-chase", t, "Civic vs Camaro, cop chase on FDR", "Ifyu2apjBfw"),
            ("brabus-srp", t, "BRABUS 900 vs Lexus LC500 on SRP", "3H4sBnnDb8g"),
            ("porsche-lambo", t, "Porsche or Lambo? SRP traffic", "dNjLI0Wfy6M"),
            ("union-island", t, "Union Island traffic run", "oaI1YQtym0c"),
            ("mountain-road", t, "The crew on a mountain road", "e-rWNEzdRwY"),
            ("santa-monica", t, "Sunset run in Santa Monica", "voai4K5TO_E"),
            ("shutoku-rain", t, "Rainy Shutoku, hypercars in traffic", "8tTgItG8cyA"),
            ("shutoku", t, "Ferrari vs Lamborghini on Shutoku", "iB0Jlwshm1E"),
            ("rally-delta", t, "Lancia Delta on Afon Biga", "tLGHz3WIzK0"),
            ("drone", t, "Drone mode", "BEoIZH8tmzg"),
            ("gt3-rain", t, "Rain on the Nordschleife, GT3 RS", "sMXBKZJvU9s"),
            ("dodge-shutoko", t, "Hellcat, RX-7 and Viper on Shutoko", "F66Y2RI7vQI"),
            ("huracans", t, "Double Huracans on the Nordschleife", "VnUk3cWBzLk"),
            ("supra", e, "Toyota Supra, California", "fhgia7TOmvc"),
            ("impreza", e, "Impreza WRX STi, until the sun comes up", "dZDxoPdjuuo"),
            ("too-much", e, "It's Too Much", "eenJEnMwFjM"),
            ("december", e, "My December", "_XOLJ1ejRT0"),
            ("victor", e, "Aston Martin Victor, morning run", "kChRoMXSoPw"),
            ("s15", e, "Nissan Silvia S15", "ruUxjuFjZsk"),
            ("restomod", e, "Porsche 911 restomod, California", "rfQ8e5OWhcU"),
            ("snow", e, "Lexus IS-F and RC-F in the snow", "t_clXfn3cSc"),
            ("integra", e, "Integra Type-R, getaway from Stockholm", "T6hbrsHB6i0"),
            ("r32-ny", e, "Skyline R32, New York FDR", "93K_w3YRNBY"),
            ("lfa", e, "Lexus LFA", "Mhr7jiPRqOI"),
            ("m2-sunrise", e, "BMW M2, ten seconds to sunrise", "ANsMp5EkImQ"),
        ];
        var have = await db.HeroClips.Select(c => c.Name).ToListAsync(ct);
        var order = have.Count == 0 ? 0 : await db.HeroClips.MaxAsync(c => c.SortOrder, ct) + 1;
        foreach (var c in clips.Where(c => !have.Contains(c.name)))
        {
            db.HeroClips.Add(new HeroClip { Name = c.name, Credit = c.credit, Title = c.title, YouTubeId = c.video, SortOrder = order++ });
        }
    }

    private static async Task SeedAsync(AppDbContext db, CancellationToken ct)
    {

        db.Brands.AddRange(
            new Brand
            {
                Key = "gondal",
                Name = "Team Gondal",
                Short = "Team Gondal",
                Tagline = "Sim racing community",
                Bio = "Race nights, convoys and a crew to chase lap times with. Started by techyGondal, built for every driver who wants a team to race for.",
                Description = "Team Gondal is a sim racing community from techyGondal. Race nights, leagues and a home for drivers.",
                About = "Team Gondal grew out of the [techyGondal](https://www.youtube.com/@TechyGondal) channel. What started as racing videos is becoming a team: a place for drivers to race together, improve and represent the yellow and black.\n\nOur logo, the Apex G, is a G drawn as a corner: the racing line every driver is chasing.",
                AvatarUrl = "/crew/techygondal.jpg",
                PosterClip = "chase",
                DiscordInvite = GondalDiscord,
                Links =
                [
                    L("youtube", "https://www.youtube.com/@TechyGondal", "YouTube"),
                    L("instagram", "https://www.instagram.com/techygondal", "Instagram"),
                    L("tiktok", "https://www.tiktok.com/@techygondal", "TikTok"),
                    L("web", "https://techygondal.com", "techygondal.com"),
                ],
                SortOrder = 0,
            },
            new Brand
            {
                Key = "elite",
                Name = "Elite Automotive Club",
                Short = "Elite",
                Tagline = "Friends of the team",
                Bio = "Cinematic Assetto Corsa runs, real world car meets and the Techy Gondal Convoy series.",
                Description = "Elite Automotive Club: their Assetto Corsa server, leaderboard, race setups and the mods to download, their drivers and videos, and how to join.",
                About = "Cinematic Assetto Corsa runs, real world car meets and the Techy Gondal Convoy series. They film the Team Gondal crew on the road and run their own Assetto Corsa server, with traffic, freeroam maps and race setups that change often.",
                AvatarUrl = "/crew/elite-automotive-club.jpg",
                PosterClip = "neon",
                DiscordInvite = EliteDiscord,
                Links =
                [
                    L("discord", EliteDiscord, "Discord"),
                    L("youtube", "https://www.youtube.com/@PsykoPak", "YouTube"),
                    L("instagram", "https://www.instagram.com/elite.auto.club", "Instagram"),
                ],
                SortOrder = 1,
            });

        var crew = new[]
        {
            new CrewMember
            {
                Name = "techyGondal", Handle = "@TechyGondal", Role = "Founder", Initials = "TG", AvatarUrl = "/crew/techygondal.jpg",
                Bio = "Software engineer by day, sim racer by night. Runs the channel, the rig and the team.",
                Links =
                [
                    L("youtube", "https://www.youtube.com/@TechyGondal", "YouTube"),
                    L("instagram", "https://www.instagram.com/techygondal", "Instagram"),
                    L("tiktok", "https://www.tiktok.com/@techygondal", "TikTok"),
                    L("web", "https://techygondal.com", "techygondal.com"),
                ],
            },
            new CrewMember
            {
                Name = "Yusiverse", Handle = "@Yusiverse.Official", Role = "Crew", Initials = "YU", AvatarUrl = "/crew/yusiverse.jpg",
                Bio = "Yusuf's world of gaming and sim racing. Father vs son races on No Hesi, SRP and the Nordschleife.",
                Links =
                [
                    L("youtube", "https://www.youtube.com/@Yusiverse.Official", "YouTube"),
                    L("instagram", "https://www.instagram.com/yusiverse.official", "Instagram"),
                ],
            },
            new CrewMember
            {
                Name = "Elite Automotive Club", Handle = "@PsykoPak", Role = "Crew", Initials = "EA", AvatarUrl = "/crew/elite-automotive-club.jpg",
                Bio = "Cinematic Assetto Corsa runs, real world car meets and the Techy Gondal Convoy series.",
                Links =
                [
                    L("youtube", "https://www.youtube.com/@PsykoPak", "YouTube"),
                    L("instagram", "https://www.instagram.com/elite.auto.club", "Instagram"),
                    L("discord", EliteDiscord, "Discord"),
                ],
            },
            new CrewMember
            {
                Name = "Saifullah Zubair", Handle = "@SimNStreet", Role = "Crew", Initials = "SZ", AvatarUrl = "/crew/simnstreet.jpg",
                Bio = "Sim racer and drifter from Pakistan. Sim And Street: drifting on a Moza R12, karting and street drives.",
                Links =
                [
                    L("youtube", "https://www.youtube.com/@SimNStreet", "YouTube"),
                    L("instagram", "https://www.instagram.com/saifullah_dev", "Instagram"),
                ],
            },
            new CrewMember
            {
                Name = "Wheelman", Handle = "@Wheelman_racing", Role = "Crew", Initials = "WM", AvatarUrl = "/crew/wheelman.jpg",
                Bio = "All about sim racing. Nürburgring hot laps in Assetto Corsa, ACC and Forza on a Logitech RS50.",
                Links = [L("youtube", "https://www.youtube.com/@Wheelman_racing", "YouTube")],
            },
        };
        for (var i = 0; i < crew.Length; i++) crew[i].SortOrder = i;
        db.CrewMembers.AddRange(crew);

        db.CommunityServers.AddRange(
            new CommunityServer { Invite = GondalDiscord, FallbackName = "Team Gondal", Blurb = "Race night calls, server details, setups and results. Our home base.", IsPrimary = true, SortOrder = 0 },
            new CommunityServer { Invite = EliteDiscord, FallbackName = "Elite Automotive Club", Blurb = "Car culture, meets and cruises from our friends at Elite Automotive Club.", IsPrimary = false, SortOrder = 1 });

        (string id, string title, string by, string? views)[] videos =
        [
            ("3GHDCo5bqnk", "INSANE high speed run in Dodge Chargers! Father vs Son", "techyGondal", "7.4K"),
            ("lDl1gABi2Bk", "Skeler - Code Red | Assetto Corsa", "Elite Automotive Club", "4.4K"),
            ("alp4DWTnvw8", "F1 traffic run on SRP! Night chase with Ali, Asim & Hassan", "techyGondal", null),
            ("ibGM4G9xGK4", "Honda NSX - French Alps | Assetto Corsa", "Elite Automotive Club", "2.4K"),
            ("-MeLXTewr0o", "I learned the Nordschleife in just 2 laps! McLaren W1 with my dad", "Yusiverse", null),
            ("mY6PdFoxcow", "Assetto Corsa Competizione: Nürburgring GP", "Wheelman", null),
        ];
        db.Videos.AddRange(videos.Select((v, i) => new Video { YouTubeId = v.id, Title = v.title, By = v.by, Views = v.views, SortOrder = i }));

        (string name, string credit, string title, string video)[] clips =
        [
            ("neon", "Elite Automotive Club", "Code Red", "lDl1gABi2Bk"),
            ("chase", "techyGondal", "Dodge Chargers high speed run", "3GHDCo5bqnk"),
            ("nsx", "Elite Automotive Club", "Honda NSX, French Alps", "ibGM4G9xGK4"),
            ("f1-tunnel", "techyGondal", "F1 traffic run on SRP", "alp4DWTnvw8"),
            ("tunnel", "Elite Automotive Club", "Code Red", "lDl1gABi2Bk"),
        ];
        db.HeroClips.AddRange(clips.Select((c, i) => new HeroClip { Name = c.name, Credit = c.credit, Title = c.title, YouTubeId = c.video, SortOrder = i }));

        (string name, string detail)[] games =
        [
            ("Assetto Corsa", "No Hesi, SRP and Shutoku traffic, Nordschleife, LA Canyons"),
            ("Assetto Corsa EVO", "Free roam and the new physics"),
            ("BeamNG", "Utah off-roading on BeamMP"),
            ("Dirt Rally 2.0", "Gravel, snow and too many trees"),
        ];
        db.Games.AddRange(games.Select((g, i) => new Game { Name = g.name, Detail = g.detail, SortOrder = i }));

        string[] ticker = ["No Hesi", "SRP traffic", "Shutoku", "Nordschleife", "LA Canyons", "Union Island", "Spa", "FDR New York", "Convoys", "Race nights", "Clean racing"];
        db.TickerItems.AddRange(ticker.Select((t, i) => new TickerItem { Text = t, SortOrder = i }));

        db.ModSources.AddRange(
            new ModSource { Folder = "legion_rental_kart_outdoor", By = "Legion", Url = "https://www.assettoworld.com/car/rental-kart-outdoor" },
            new ModSource { Folder = "monal", Url = "https://overtake.gg/downloads/monal.45286/" },
            new ModSource { Folder = "geosetto_slc_blockout", By = "TG (development build)", Url = "https://github.com/mzeeshanu/teamgondal/releases/download/slc/geosetto_slc_blockout.zip" });

        db.ContentSettings.AddRange(
            new ContentSetting { Key = "featuredPlaylist.id", Value = "PLcu7sRGnLO-AUVMDjdO-8PMfaepAtn1NB" },
            new ContentSetting { Key = "featuredPlaylist.title", Value = "Techy Gondal Convoy" },
            new ContentSetting { Key = "featuredPlaylist.blurb", Value = "The Team Gondal crew on the road together, filmed by Elite Automotive Club." },
            // Elite's ticker: their current tracks, then these.
            new ContentSetting { Key = "ticker.elite", Value = "Cinematic runs|Car meets|Techy Gondal Convoy" });

        await db.SaveChangesAsync(ct);
    }
}
