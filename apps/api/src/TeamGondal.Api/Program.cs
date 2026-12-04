using Microsoft.EntityFrameworkCore;
using TeamGondal.Api.Data;
using TeamGondal.Api.Modules.Content;
using TeamGondal.Api.Modules.Racing;

var builder = WebApplication.CreateBuilder(args);

// Railway injects PORT; fall back to 8080 for local Docker runs.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();

var connectionString = ConnectionStrings.Resolve(builder.Configuration);
builder.Services.AddDbContext<AppDbContext>(options =>
{
    if (connectionString is not null)
    {
        options.UseNpgsql(connectionString);
    }
});

// The web app origin(s), comma separated, for browser calls. Server side fetches need no CORS.
var allowedOrigins = (builder.Configuration["CORS_ORIGINS"] ?? "http://localhost:3000")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddHealthChecks();

var app = builder.Build();

app.UseExceptionHandler();
app.UseCors();

app.MapOpenApi();
app.MapHealthChecks("/health");
app.MapGet("/", () => Results.Ok(new { name = "Team Gondal API", status = "ok" })).ExcludeFromDescription();

// Modules
app.MapEventEndpoints();
app.MapDriverEndpoints();
app.MapContentEndpoints();

if (connectionString is null)
{
    app.Logger.LogWarning("No database configured. Set DATABASE_URL to enable data endpoints.");
}
else
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await DatabaseStartup.PrepareAsync(db, app.Logger);
}

app.Run();

public partial class Program { }
