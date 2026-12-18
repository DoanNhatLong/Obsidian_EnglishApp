using FastEndpoints;
using Microsoft.AspNetCore.Http;

namespace Server.Features.Hello;

public sealed class HelloEndpoint : EndpointWithoutRequest
{
    public override void Configure()
    {
        Get("/");               // route
        AllowAnonymous();       // public access
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        await SendStringAsync("Hello from the English app server.", 200, "text/plain", ct);
    }
}
