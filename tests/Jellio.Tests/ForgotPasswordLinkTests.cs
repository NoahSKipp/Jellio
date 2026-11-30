using Jellio.Services;
using Xunit;

namespace Jellio.Tests;

public class ForgotPasswordLinkTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void EmptyValuesAreTreatedAsUnset(string? value)
    {
        Assert.Null(ForgotPasswordLink.Sanitize(value));
    }

    [Theory]
    [InlineData("https://auth.example.com/if/flow/recovery/")]
    [InlineData("http://192.168.1.10:9000/recovery")]
    public void AbsoluteHttpAndHttpsUrlsAreServed(string value)
    {
        Assert.Equal(value, ForgotPasswordLink.Sanitize(value));
    }

    [Fact]
    public void SurroundingWhitespaceIsTrimmed()
    {
        Assert.Equal("https://auth.example.com/recover", ForgotPasswordLink.Sanitize("  https://auth.example.com/recover \n"));
    }

    [Theory]
    [InlineData(null, "code")]
    [InlineData("", "code")]
    [InlineData("code", "code")]
    [InlineData("email", "email")]
    [InlineData("EMAIL", "email")]
    [InlineData("  Email \t", "email")]
    [InlineData("emails", "code")]
    [InlineData("pin", "code")]
    [InlineData("   ", "code")]
    public void ModeIsNormalisedToCodeOrEmail(string? value, string expected)
    {
        Assert.Equal(expected, ForgotPasswordLink.NormalizeMode(value));
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("data:text/html,hi")]
    [InlineData("ftp://example.com/reset")]
    [InlineData("file:///etc/passwd")]
    [InlineData("//example.com/reset")]
    [InlineData("/relative/path")]
    [InlineData("auth.example.com")]
    [InlineData("not a url")]
    public void AnythingElseIsTreatedAsEmpty(string value)
    {
        Assert.Null(ForgotPasswordLink.Sanitize(value));
    }
}
