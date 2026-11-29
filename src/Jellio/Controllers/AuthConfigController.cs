using Jellio.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellio.Controllers;

// The login screen runs before sign-in, so this is the only anonymous
// settings route and it carries nothing but the forgot password address.
[ApiController]
[Route("Jellio/auth")]
[AllowAnonymous]
public class AuthConfigController : ControllerBase
{
    public record AuthConfig(string? ForgotPasswordUrl);

    [HttpGet("config")]
    public ActionResult<AuthConfig> Get()
    {
        var url = ForgotPasswordLink.Sanitize(JellioPlugin.Instance?.Configuration.ForgotPasswordUrl);
        Response.Headers.CacheControl = "public, max-age=60";
        return new AuthConfig(url);
    }
}
