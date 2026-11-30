using System;

namespace Jellio.Services;

// The login screen opens this address instead of Jellyfin's reset code, so
// only an absolute http or https URL is ever served.
public static class ForgotPasswordLink
{
    public static string? Sanitize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            return null;
        }

        if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
        {
            return null;
        }

        return uri.AbsoluteUri;
    }

    // Only "email" switches the flow; anything else keeps the reset code form.
    public static string NormalizeMode(string? value)
    {
        return string.Equals(value?.Trim(), "email", StringComparison.OrdinalIgnoreCase) ? "email" : "code";
    }
}
