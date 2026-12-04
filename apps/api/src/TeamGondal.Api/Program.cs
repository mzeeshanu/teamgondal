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

// SQLite or Postgres, chosen by configuration (see DatabaseProvider). The rest of the app only sees AppDbContext.
var database = builder.Services.AddAppDatabase(builder.Configuration);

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

using (var scope = app.Services.CreateScope())
{
    await database.PrepareAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>(), app.Logger);
}

app.Run();

public partial class Program { }
