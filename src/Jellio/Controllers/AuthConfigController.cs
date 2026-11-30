using Jellio.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellio.Controllers;

// The login screen runs before sign-in, so this is the only anonymous
// settings route and it carries nothing but the forgot password settings.
[ApiController]
[Route("Jellio/auth")]
[AllowAnonymous]
public class AuthConfigController : ControllerBase
{
    public record AuthConfig(string? ForgotPasswordUrl, string ForgotPasswordMode);

    [HttpGet("config")]
    public ActionResult<AuthConfig> Get()
    {
        var configuration = JellioPlugin.Instance?.Configuration;
        var url = ForgotPasswordLink.Sanitize(configuration?.ForgotPasswordUrl);
        var mode = ForgotPasswordLink.NormalizeMode(configuration?.ForgotPasswordMode);
        Response.Headers.CacheControl = "public, max-age=60";
        return new AuthConfig(url, mode);
    }
}
