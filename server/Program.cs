using DotNetEnv;
using FastEndpoints;
using MySqlConnector;

Env.TraversePath().Load(); // load .env from parent folder

var password = Environment.GetEnvironmentVariable("MYSQL_ROOT_PASSWORD")
    ?? throw new InvalidOperationException("MYSQL_ROOT_PASSWORD is not set in .env");

var database = Environment.GetEnvironmentVariable("MYSQL_DATABASE") ?? "english_app";
var port = int.TryParse(Environment.GetEnvironmentVariable("MYSQL_PORT"), out var p) ? p : 3307;

var csb = new MySqlConnectionStringBuilder
{
    Server = "127.0.0.1",
    Port = (uint)port,
    UserID = "root",
    Password = password,
    Database = database
};

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseUrls("http://127.0.0.1:5080");

builder.Services.AddFastEndpoints();
builder.Services.AddSingleton(new MySqlDataSourceBuilder(csb.ConnectionString).Build());

var app = builder.Build();

app.UseFastEndpoints();

app.Run();

public partial class Program { }
