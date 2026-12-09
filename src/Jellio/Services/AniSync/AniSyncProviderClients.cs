using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;

namespace Jellio.Services.AniSync;

public record AniSyncVerifyResult(
    bool Success,
    string? Username,
    string? ExternalUserId,
    string? ErrorMessage);

public record AniSyncTokenExchangeResult(
    bool Success,
    string? AccessToken,
    string? RefreshToken,
    DateTime? ExpiresAtUtc,
    string? ErrorMessage);

public record AniSyncSimklPinStartResult(
    bool Success,
    string? UserCode,
    string? VerificationUrl,
    int ExpiresIn,
    int Interval,
    string? ErrorMessage);

public record AniSyncSimklPinPollResult(
    bool Approved,
    bool Pending,
    string? AccessToken,
    string? ErrorMessage);

public record AniSyncSyncTarget(
    string Title,
    string? OriginalTitle,
    int? ProductionYear,
    int? SeasonNumber,
    int? EpisodeNumber,
    bool IsMovie,
    bool IsCompleted,
    Dictionary<string, string> ProviderIds,
    bool IsManga = false,
    int? SeasonYear = null,
    IReadOnlyCollection<int>? OtherSeasonMediaIds = null,
    DateTime? SeasonPremiereDate = null,
    IReadOnlyList<AniSyncSeasonSegment>? CachedSegments = null);

public record AniSyncSyncOutcome(
    bool Success,
    bool Skipped,
    string? ResolvedMediaId,
    string Message,
    string? NewAccessToken = null,
    string? NewRefreshToken = null,
    DateTime? NewExpiresAtUtc = null,
    bool DropLink = false,
    IReadOnlyList<AniSyncSeasonSegment>? Segments = null);

public class AniSyncProviderClients(
    IHttpClientFactory httpClientFactory,
    ILogger<AniSyncProviderClients> logger)
{
    private const string ShikimoriUserAgent = "Jellio-AniSync/1.0 (https://github.com/NoahSKipp/Jellio)";

    public async Task<AniSyncVerifyResult> VerifyAsync(
        string service,
        string accessToken,
        string? clientId,
        CancellationToken ct)
    {
        return service switch
        {
            AniSyncServices.AniList => await VerifyAniListAsync(accessToken, ct).ConfigureAwait(false),
            AniSyncServices.MyAnimeList => await VerifyMalAsync(accessToken, clientId, ct).ConfigureAwait(false),
            AniSyncServices.Shikimori => await VerifyShikimoriAsync(accessToken, ct).ConfigureAwait(false),
            AniSyncServices.Simkl => await VerifySimklAsync(accessToken, clientId, ct).ConfigureAwait(false),
            _ => new AniSyncVerifyResult(false, null, null, "Unsupported service."),
        };
    }

    public async Task<AniSyncTokenExchangeResult> ExchangeCodeAsync(
        string service,
        string code,
        string? redirectUri,
        string? clientId,
        string? clientSecret,
        string? pkceVerifier,
        CancellationToken ct)
    {
        try
        {
            var client = httpClientFactory.CreateClient();
            if (service == AniSyncServices.MyAnimeList)
            {
                if (string.IsNullOrWhiteSpace(clientId))
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, "MyAnimeList requires a Client ID to exchange an auth code.");
                }

                var form = new Dictionary<string, string>
                {
                    ["client_id"] = clientId.Trim(),
                    ["code"] = code.Trim(),
                    ["grant_type"] = "authorization_code",
                };
                if (!string.IsNullOrWhiteSpace(pkceVerifier))
                {
                    form["code_verifier"] = pkceVerifier.Trim();
                }

                if (!string.IsNullOrWhiteSpace(clientSecret))
                {
                    form["client_secret"] = clientSecret.Trim();
                }

                if (!string.IsNullOrWhiteSpace(redirectUri))
                {
                    form["redirect_uri"] = redirectUri.Trim();
                }

                using var resp = await client.PostAsync("https://myanimelist.net/v1/oauth2/token", new FormUrlEncodedContent(form), ct).ConfigureAwait(false);
                var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                if (!resp.IsSuccessStatusCode)
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, $"MyAnimeList rejected authorization code ({(int)resp.StatusCode}).");
                }

                return ParseOAuthTokenJson(body);
            }

            if (service == AniSyncServices.Shikimori)
            {
                if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret))
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, "Shikimori requires both Client ID and Client Secret to exchange an auth code.");
                }

                var form = new Dictionary<string, string>
                {
                    ["grant_type"] = "authorization_code",
                    ["client_id"] = clientId.Trim(),
                    ["client_secret"] = clientSecret.Trim(),
                    ["code"] = code.Trim(),
                    ["redirect_uri"] = string.IsNullOrWhiteSpace(redirectUri) ? "urn:ietf:wg:oauth:2.0:oob" : redirectUri.Trim(),
                };

                using var req = new HttpRequestMessage(HttpMethod.Post, "https://shikimori.one/oauth/token")
                {
                    Content = new FormUrlEncodedContent(form),
                };
                req.Headers.TryAddWithoutValidation("User-Agent", ShikimoriUserAgent);
                using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
                var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                if (!resp.IsSuccessStatusCode)
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, $"Shikimori rejected authorization code ({(int)resp.StatusCode}).");
                }

                return ParseOAuthTokenJson(body);
            }

            if (service == AniSyncServices.Simkl)
            {
                if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret))
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, "Simkl requires Client ID and Client Secret to exchange an auth code.");
                }

                var payload = new JsonObject
                {
                    ["code"] = code.Trim(),
                    ["client_id"] = clientId.Trim(),
                    ["client_secret"] = clientSecret.Trim(),
                    ["redirect_uri"] = redirectUri ?? string.Empty,
                    ["grant_type"] = "authorization_code",
                };
                using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.simkl.com/oauth/token")
                {
                    Content = new StringContent(payload.ToJsonString(), Encoding.UTF8, "application/json"),
                };
                using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
                var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                if (!resp.IsSuccessStatusCode)
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, $"Simkl rejected authorization code ({(int)resp.StatusCode}).");
                }

                return ParseOAuthTokenJson(body);
            }

            if (service == AniSyncServices.AniList)
            {
                if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret))
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, "AniList requires Client ID and Client Secret to exchange an auth code, or paste an Access Token directly.");
                }

                var payload = new JsonObject
                {
                    ["grant_type"] = "authorization_code",
                    ["client_id"] = clientId.Trim(),
                    ["client_secret"] = clientSecret.Trim(),
                    ["redirect_uri"] = redirectUri ?? "https://anilist.co/api/v2/oauth/pin",
                    ["code"] = code.Trim(),
                };
                using var req = new HttpRequestMessage(HttpMethod.Post, "https://anilist.co/api/v2/oauth/token")
                {
                    Content = new StringContent(payload.ToJsonString(), Encoding.UTF8, "application/json"),
                };
                req.Headers.TryAddWithoutValidation("Accept", "application/json");
                using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
                var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                if (!resp.IsSuccessStatusCode)
                {
                    return new AniSyncTokenExchangeResult(false, null, null, null, $"AniList rejected authorization code ({(int)resp.StatusCode}).");
                }

                return ParseOAuthTokenJson(body);
            }

            return new AniSyncTokenExchangeResult(false, null, null, null, "Unsupported service.");
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio Ani-Sync: auth code exchange failed for {Service}", service);
            return new AniSyncTokenExchangeResult(false, null, null, null, "Could not reach authentication server.");
        }
    }

    public async Task<AniSyncTokenExchangeResult> TryRefreshTokenAsync(
        string service,
        string refreshToken,
        string? clientId,
        string? clientSecret,
        CancellationToken ct)
    {
        try
        {
            var client = httpClientFactory.CreateClient();
            if (service == AniSyncServices.MyAnimeList && !string.IsNullOrWhiteSpace(clientId))
            {
                var form = new Dictionary<string, string>
                {
                    ["grant_type"] = "refresh_token",
                    ["refresh_token"] = refreshToken,
                    ["client_id"] = clientId,
                };
                if (!string.IsNullOrWhiteSpace(clientSecret))
                {
                    form["client_secret"] = clientSecret;
                }

                using var resp = await client.PostAsync("https://myanimelist.net/v1/oauth2/token", new FormUrlEncodedContent(form), ct).ConfigureAwait(false);
                var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                return resp.IsSuccessStatusCode
                    ? ParseOAuthTokenJson(body)
                    : new AniSyncTokenExchangeResult(false, null, null, null, $"MAL refresh failed ({(int)resp.StatusCode}).");
            }

            if (service == AniSyncServices.Shikimori && !string.IsNullOrWhiteSpace(clientId) && !string.IsNullOrWhiteSpace(clientSecret))
            {
                var form = new Dictionary<string, string>
                {
                    ["grant_type"] = "refresh_token",
                    ["client_id"] = clientId,
                    ["client_secret"] = clientSecret,
                    ["refresh_token"] = refreshToken,
                };
                using var req = new HttpRequestMessage(HttpMethod.Post, "https://shikimori.one/oauth/token")
                {
                    Content = new FormUrlEncodedContent(form),
                };
                req.Headers.TryAddWithoutValidation("User-Agent", ShikimoriUserAgent);
                using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
                var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                return resp.IsSuccessStatusCode
                    ? ParseOAuthTokenJson(body)
                    : new AniSyncTokenExchangeResult(false, null, null, null, $"Shikimori refresh failed ({(int)resp.StatusCode}).");
            }

            return new AniSyncTokenExchangeResult(false, null, null, null, "Refresh not supported without client credentials.");
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Jellio Ani-Sync: token refresh threw for {Service}", service);
            return new AniSyncTokenExchangeResult(false, null, null, null, "Token refresh error.");
        }
    }

    public async Task<AniSyncSimklPinStartResult> StartSimklPinAsync(string clientId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(clientId))
        {
            return new AniSyncSimklPinStartResult(false, null, null, 0, 5, "Simkl Client ID is required.");
        }

        try
        {
            var client = httpClientFactory.CreateClient();
            using var resp = await client.GetAsync(
                $"https://api.simkl.com/oauth/pin?client_id={Uri.EscapeDataString(clientId.Trim())}",
                ct).ConfigureAwait(false);
            var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            if (!resp.IsSuccessStatusCode)
            {
                return new AniSyncSimklPinStartResult(false, null, null, 0, 5, $"Simkl PIN request failed ({(int)resp.StatusCode}).");
            }

            var node = JsonNode.Parse(body);
            var userCode = node?["user_code"]?.GetValue<string>();
            var verificationUrl = node?["verification_url"]?.GetValue<string>() ?? "https://simkl.com/pin";
            var expiresIn = ReadInt(node?["expires_in"]) ?? 900;
            var interval = ReadInt(node?["interval"]) ?? 5;
            if (string.IsNullOrWhiteSpace(userCode))
            {
                return new AniSyncSimklPinStartResult(false, null, null, 0, 5, "Simkl returned an empty PIN code.");
            }

            return new AniSyncSimklPinStartResult(true, userCode, verificationUrl, expiresIn, interval, null);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio Ani-Sync: StartSimklPinAsync failed");
            return new AniSyncSimklPinStartResult(false, null, null, 0, 5, "Could not reach Simkl.");
        }
    }

    public async Task<AniSyncSimklPinPollResult> PollSimklPinAsync(string userCode, string clientId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(userCode))
        {
            return new AniSyncSimklPinPollResult(false, false, null, "Simkl Client ID and code are required.");
        }

        try
        {
            var client = httpClientFactory.CreateClient();
            using var resp = await client.GetAsync(
                $"https://api.simkl.com/oauth/pin/{Uri.EscapeDataString(userCode.Trim())}?client_id={Uri.EscapeDataString(clientId.Trim())}",
                ct).ConfigureAwait(false);
            var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            if (!resp.IsSuccessStatusCode)
            {
                return new AniSyncSimklPinPollResult(false, false, null, $"Simkl PIN poll failed ({(int)resp.StatusCode}).");
            }

            var node = JsonNode.Parse(body);
            var result = node?["result"]?.GetValue<string>();
            var token = node?["access_token"]?.GetValue<string>();
            if (string.Equals(result, "OK", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrWhiteSpace(token))
            {
                return new AniSyncSimklPinPollResult(true, false, token, null);
            }

            if (string.Equals(result, "KO", StringComparison.OrdinalIgnoreCase))
            {
                var msg = node?["message"]?.GetValue<string>() ?? "Waiting for user authorization at simkl.com/pin.";
                var expired = msg.Contains("expired", StringComparison.OrdinalIgnoreCase);
                return new AniSyncSimklPinPollResult(false, !expired, null, msg);
            }

            return new AniSyncSimklPinPollResult(false, true, null, "Waiting for authorization.");
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Jellio Ani-Sync: PollSimklPinAsync failed");
            return new AniSyncSimklPinPollResult(false, true, null, "Temporary error polling Simkl.");
        }
    }

    public async Task<AniSyncSyncOutcome> SyncProgressAsync(
        AniSyncDecryptedCredentials creds,
        string? effectiveClientId,
        string? cachedRemoteMediaId,
        AniSyncSyncTarget target,
        CancellationToken ct)
    {
        var token = creds.AccessToken;
        if (string.IsNullOrWhiteSpace(token))
        {
            return new AniSyncSyncOutcome(false, false, null, "No saved access token.");
        }

        string? newAccess = null;
        string? newRefresh = null;
        DateTime? newExpires = null;

        // Refresh proactively if we know the token is expired and have a refresh token.
        if (creds.TokenExpiresAtUtc is { } exp && exp <= DateTime.UtcNow.AddMinutes(2) && !string.IsNullOrWhiteSpace(creds.RefreshToken))
        {
            var refreshed = await TryRefreshTokenAsync(creds.Service, creds.RefreshToken, effectiveClientId ?? creds.ClientId, creds.ClientSecret, ct).ConfigureAwait(false);
            if (refreshed.Success && !string.IsNullOrWhiteSpace(refreshed.AccessToken))
            {
                token = refreshed.AccessToken;
                newAccess = refreshed.AccessToken;
                newRefresh = refreshed.RefreshToken ?? creds.RefreshToken;
                newExpires = refreshed.ExpiresAtUtc;
                creds = creds with { AccessToken = token, RefreshToken = newRefresh, TokenExpiresAtUtc = newExpires };
            }
        }

        var outcome = creds.Service switch
        {
            AniSyncServices.AniList => await SyncAniListAsync(token, cachedRemoteMediaId, target, ct).ConfigureAwait(false),
            AniSyncServices.MyAnimeList => await SyncMalAsync(token, cachedRemoteMediaId, target, ct).ConfigureAwait(false),
            AniSyncServices.Shikimori => await SyncShikimoriAsync(creds, cachedRemoteMediaId, target, ct).ConfigureAwait(false),
            AniSyncServices.Simkl => await SyncSimklAsync(token, effectiveClientId ?? creds.ClientId, target, ct).ConfigureAwait(false),
            _ => new AniSyncSyncOutcome(false, true, null, "Unsupported service."),
        };

        if (newAccess != null && outcome.NewAccessToken == null)
        {
            return outcome with
            {
                NewAccessToken = newAccess,
                NewRefreshToken = newRefresh,
                NewExpiresAtUtc = newExpires,
            };
        }

        return outcome;
    }

    // ---- AniList ----

    private readonly record struct AniListQueryResult(JsonNode? Data, HttpStatusCode? StatusCode);

    private async Task<AniSyncVerifyResult> VerifyAniListAsync(string token, CancellationToken ct)
    {
        try
        {
            var res = await QueryAniListAsync(token, "query { Viewer { id name } }", new JsonObject(), ct).ConfigureAwait(false);
            if (res.Data == null)
            {
                if (res.StatusCode == HttpStatusCode.TooManyRequests)
                {
                    return new AniSyncVerifyResult(false, null, null, "AniList rate-limited the request (HTTP 429). Please wait a moment and try again.");
                }

                var statusSuffix = res.StatusCode.HasValue ? $" (HTTP {(int)res.StatusCode.Value})" : string.Empty;
                return new AniSyncVerifyResult(false, null, null, $"AniList rejected that token or could not be reached{statusSuffix}.");
            }

            var name = res.Data["Viewer"]?["name"]?.GetValue<string>();
            var id = ReadInt(res.Data["Viewer"]?["id"])?.ToString(CultureInfo.InvariantCulture);
            if (string.IsNullOrWhiteSpace(name))
            {
                return new AniSyncVerifyResult(false, null, null, "Could not read AniList account profile.");
            }

            return new AniSyncVerifyResult(true, name, id, null);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio Ani-Sync: AniList verification failed");
            return new AniSyncVerifyResult(false, null, null, "Could not reach AniList.");
        }
    }

    private async Task<AniSyncSyncOutcome> SyncAniListAsync(
        string token,
        string? cachedMediaId,
        AniSyncSyncTarget target,
        CancellationToken ct,
        bool freshSearch = false)
    {
        int mediaId = 0;
        var isExplicit = false;
        var fromCachedId = false;
        var validate = !target.IsManga && !target.IsMovie;
        int? localEpisode = null;
        IReadOnlyList<AniSyncSeasonSegment>? outSegments = null;
        if (target.ProviderIds.TryGetValue("AniList", out var explicitId) && int.TryParse(explicitId, out var parsedExplicit) && parsedExplicit > 0)
        {
            mediaId = parsedExplicit;
            isExplicit = true;
        }
        else if (validate
            && target.CachedSegments is { Count: > 0 }
            && target.EpisodeNumber is > 0
            && AniListSeasonMapper.Locate(target.CachedSegments, target.EpisodeNumber.Value) is { } cachedLoc)
        {
            mediaId = cachedLoc.MediaId;
            localEpisode = cachedLoc.LocalEpisode;
            outSegments = target.CachedSegments;
        }
        else if (!string.IsNullOrEmpty(cachedMediaId) && int.TryParse(cachedMediaId, out var parsedCached) && parsedCached > 0)
        {
            mediaId = parsedCached;
            fromCachedId = true;
        }
        else
        {
            var mediaType = target.IsManga ? "MANGA" : "ANIME";
            var searchCandidates = new List<string>();
            var primaryQuery = BuildAnimeSearchQuery(target);
            if (!string.IsNullOrWhiteSpace(primaryQuery))
            {
                searchCandidates.Add(primaryQuery);
            }

            if (!string.IsNullOrWhiteSpace(target.Title) &&
                !searchCandidates.Contains(target.Title, StringComparer.OrdinalIgnoreCase))
            {
                searchCandidates.Add(target.Title);
            }

            if (!string.IsNullOrWhiteSpace(target.OriginalTitle) &&
                !searchCandidates.Contains(target.OriginalTitle, StringComparer.OrdinalIgnoreCase))
            {
                searchCandidates.Add(target.OriginalTitle);
            }

            JsonArray? list = null;
            foreach (var candidate in searchCandidates)
            {
                var searchRes = await QueryAniListAsync(
                    token,
                    $"query ($search: String) {{ Page(perPage: 10) {{ media(search: $search, type: {mediaType}) {{ id format episodes chapters startDate {{ year month day }} endDate {{ year month day }} title {{ romaji english }} }} }} }}",
                    new JsonObject { ["search"] = candidate },
                    ct).ConfigureAwait(false);

                if (searchRes.Data == null)
                {
                    if (searchRes.StatusCode == HttpStatusCode.TooManyRequests)
                    {
                        return new AniSyncSyncOutcome(false, false, null, "AniList rate limit reached (HTTP 429). Try again shortly.");
                    }

                    var statusSuffix = searchRes.StatusCode.HasValue ? $" (HTTP {(int)searchRes.StatusCode.Value})" : string.Empty;
                    return new AniSyncSyncOutcome(false, false, null, $"AniList search failed{statusSuffix}.");
                }

                var candidateList = searchRes.Data["Page"]?["media"]?.AsArray();
                if (candidateList != null && candidateList.Count > 0)
                {
                    list = candidateList;
                    break;
                }
            }

            if (list == null || list.Count == 0)
            {
                return new AniSyncSyncOutcome(false, true, null, $"Could not find '{target.Title}' on AniList.");
            }

            var best = ChooseAniListMatch(list, target);
            if (best == null)
            {
                return new AniSyncSyncOutcome(false, true, null, $"Could not find a separate AniList entry for '{target.Title}' season {target.SeasonNumber}.");
            }

            mediaId = ReadInt(best["id"]) ?? 0;
        }

        if (mediaId <= 0)
        {
            return new AniSyncSyncOutcome(false, true, null, $"Could not resolve AniList ID for '{target.Title}'.");
        }

        var mediaIdStr = mediaId.ToString(CultureInfo.InvariantCulture);
        var fetched = await FetchAniListEntryAsync(token, mediaId, ct).ConfigureAwait(false);
        if (fetched.Error != null)
        {
            return fetched.Error;
        }

        var media = fetched.Media!;

        // A cached or searched entry must fit the season's dates and the episode; otherwise follow the sequel chain.
        if (validate && !isExplicit && outSegments == null)
        {
            var parsed = AniListMedia.FromJson(media);
            if (parsed != null && !AniListSeasonMapper.Fits(parsed, target.SeasonPremiereDate, target.EpisodeNumber))
            {
                var graph = new Dictionary<int, AniListMedia> { [mediaId] = parsed };
                var chainError = await LoadAniListChainAsync(token, graph, mediaId, "SEQUEL", ct).ConfigureAwait(false);
                if (chainError != null)
                {
                    return chainError;
                }

                var resolution = AniListSeasonMapper.Resolve(graph, mediaId, target.SeasonPremiereDate, target.EpisodeNumber);
                if (resolution.Verdict != AniListSeasonMapper.Verdict.Mapped)
                {
                    chainError = await LoadAniListChainAsync(token, graph, mediaId, "PREQUEL", ct).ConfigureAwait(false);
                    if (chainError != null)
                    {
                        return chainError;
                    }

                    resolution = AniListSeasonMapper.Resolve(graph, mediaId, target.SeasonPremiereDate, target.EpisodeNumber);
                }

                if (resolution.Verdict == AniListSeasonMapper.Verdict.Mapped)
                {
                    outSegments = resolution.Segments;
                    localEpisode = resolution.LocalEpisode;
                    if (resolution.MediaId != mediaId)
                    {
                        mediaId = resolution.MediaId;
                        mediaIdStr = mediaId.ToString(CultureInfo.InvariantCulture);
                        fetched = await FetchAniListEntryAsync(token, mediaId, ct).ConfigureAwait(false);
                        if (fetched.Error != null)
                        {
                            return fetched.Error;
                        }

                        media = fetched.Media!;
                    }
                }
                else if (resolution.Verdict == AniListSeasonMapper.Verdict.Rejected)
                {
                    if (fromCachedId && !freshSearch)
                    {
                        // A stale cached link: forget it and search again once, without that entry.
                        logger.LogInformation(
                            "Jellio Ani-Sync: cached AniList entry #{MediaId} '{AniTitle}' does not fit '{Title}' season {Season} episode {Episode}, searching again",
                            mediaId,
                            parsed.Title,
                            target.Title,
                            target.SeasonNumber,
                            target.EpisodeNumber);
                        var excluded = (target.OtherSeasonMediaIds ?? Enumerable.Empty<int>()).Append(mediaId).Distinct().ToList();
                        var retry = await SyncAniListAsync(
                            token,
                            null,
                            target with { CachedSegments = null, OtherSeasonMediaIds = excluded },
                            ct,
                            freshSearch: true).ConfigureAwait(false);
                        return retry.Success || !retry.Skipped ? retry : retry with { DropLink = true };
                    }

                    logger.LogInformation(
                        "Jellio Ani-Sync: AniList entry #{MediaId} '{AniTitle}' does not fit '{Title}' season {Season} episode {Episode} (premiere {Premiere:yyyy-MM-dd}), link dropped",
                        mediaId,
                        parsed.Title,
                        target.Title,
                        target.SeasonNumber,
                        target.EpisodeNumber,
                        target.SeasonPremiereDate);
                    return new AniSyncSyncOutcome(
                        false,
                        true,
                        null,
                        $"Could not find an AniList entry that fits '{target.Title}' season {target.SeasonNumber} episode {target.EpisodeNumber} (matched '{parsed.Title}' #{mediaId}, started {parsed.Start?.Year}).",
                        DropLink: true);
                }
            }
        }

        AniSyncSyncOutcome Out(AniSyncSyncOutcome o) =>
            outSegments == null ? o : o with { Segments = outSegments };

        var existingProgress = ReadInt(media["mediaListEntry"]?["progress"]) ?? 0;
        var existingStatus = media["mediaListEntry"]?["status"]?.GetValue<string>();
        var totalUnits = target.IsManga ? ReadInt(media["chapters"]) : ReadInt(media["episodes"]);
        var desiredProgress = (!target.IsManga && target.IsMovie)
            ? (totalUnits ?? 1)
            : Math.Max(1, localEpisode ?? target.EpisodeNumber ?? 1);
        var unitLabel = target.IsManga ? "chapter" : "episode";

        // Name the matched entry in the log when it is not an obvious one.
        var aniTitle = AniListMedia.FromJson(media)?.Title;
        var note = string.Empty;
        if (!target.IsManga && !target.IsMovie && (outSegments != null || target.SeasonNumber is > 1))
        {
            var mapped = localEpisode is { } local && local != target.EpisodeNumber
                ? $", S{target.SeasonNumber ?? 1:D2}E{target.EpisodeNumber ?? 1:D2} is episode {local}"
                : string.Empty;
            note = $" [{aniTitle ?? "?"} #{mediaIdStr}{mapped}]";
        }

        if (desiredProgress <= existingProgress && (existingStatus == "CURRENT" || existingStatus == "COMPLETED"))
        {
            logger.LogDebug(
                "Jellio Ani-Sync: AniList #{MediaId} '{AniTitle}' is already at {Unit} {Existing}, wanted {Desired} for '{Title}' S{Season}E{Episode}",
                mediaId,
                aniTitle,
                unitLabel,
                existingProgress,
                desiredProgress,
                target.Title,
                target.SeasonNumber,
                target.EpisodeNumber);
            return Out(new AniSyncSyncOutcome(true, true, mediaIdStr, $"Already at {unitLabel} {existingProgress} on AniList{note}."));
        }

        var nextStatus = (target.IsCompleted || (!target.IsManga && target.IsMovie) || (totalUnits is > 0 && desiredProgress >= totalUnits.Value))
            ? "COMPLETED"
            : "CURRENT";

        var savedRes = await QueryAniListAsync(
            token,
            "mutation ($mediaId: Int, $status: MediaListStatus, $progress: Int) { SaveMediaListEntry(mediaId: $mediaId, status: $status, progress: $progress) { status progress } }",
            new JsonObject
            {
                ["mediaId"] = mediaId,
                ["status"] = nextStatus,
                ["progress"] = Math.Max(existingProgress, desiredProgress),
            },
            ct).ConfigureAwait(false);

        if (savedRes.Data == null)
        {
            if (savedRes.StatusCode == HttpStatusCode.TooManyRequests)
            {
                return Out(new AniSyncSyncOutcome(false, false, mediaIdStr, "AniList rate limit reached (HTTP 429) while saving progress."));
            }

            var statusSuffix = savedRes.StatusCode.HasValue ? $" (HTTP {(int)savedRes.StatusCode.Value})" : string.Empty;
            return Out(new AniSyncSyncOutcome(false, false, mediaIdStr, $"AniList rejected progress update{statusSuffix}."));
        }

        if (savedRes.Data["SaveMediaListEntry"] == null)
        {
            return Out(new AniSyncSyncOutcome(false, false, mediaIdStr, "AniList rejected progress update."));
        }

        return Out(new AniSyncSyncOutcome(true, false, mediaIdStr, $"Synced {unitLabel} {Math.Max(existingProgress, desiredProgress)} ({nextStatus.ToLowerInvariant()}) on AniList{note}."));
    }

    private readonly record struct AniListEntryResult(JsonNode? Media, AniSyncSyncOutcome? Error);

    private const string AniListEntryQuery =
        "query ($id: Int) { Media(id: $id) { id format episodes chapters startDate { year month day } endDate { year month day } title { romaji english } "
        + "relations { edges { relationType node { id format startDate { year month day } episodes title { romaji english } } } } "
        + "mediaListEntry { status progress } } }";

    private async Task<AniListEntryResult> FetchAniListEntryAsync(string token, int mediaId, CancellationToken ct)
    {
        var mediaIdStr = mediaId.ToString(CultureInfo.InvariantCulture);
        var entryRes = await QueryAniListAsync(token, AniListEntryQuery, new JsonObject { ["id"] = mediaId }, ct).ConfigureAwait(false);
        if (entryRes.Data == null)
        {
            if (entryRes.StatusCode == HttpStatusCode.TooManyRequests)
            {
                return new AniListEntryResult(null, new AniSyncSyncOutcome(false, false, mediaIdStr, "AniList rate limit reached (HTTP 429) while loading media entry."));
            }

            var statusSuffix = entryRes.StatusCode.HasValue ? $" (HTTP {(int)entryRes.StatusCode.Value})" : string.Empty;
            return new AniListEntryResult(null, new AniSyncSyncOutcome(false, false, mediaIdStr, $"Failed to query AniList media entry{statusSuffix}."));
        }

        var media = entryRes.Data["Media"];
        return media == null
            ? new AniListEntryResult(null, new AniSyncSyncOutcome(false, false, mediaIdStr, "Failed to query AniList media entry."))
            : new AniListEntryResult(media, null);
    }

    // Loads the sequel or prequel entries after startId into the graph, a capped number of hops.
    private async Task<AniSyncSyncOutcome?> LoadAniListChainAsync(
        string token,
        Dictionary<int, AniListMedia> graph,
        int startId,
        string relationType,
        CancellationToken ct)
    {
        var current = graph[startId];
        for (var hop = 0; hop < AniListSeasonMapper.MaxHops; hop++)
        {
            var nextId = AniListSeasonMapper.NextId(current, relationType, graph, new HashSet<int>(graph.Keys));
            if (nextId is not { } id)
            {
                break;
            }

            var fetched = await FetchAniListEntryAsync(token, id, ct).ConfigureAwait(false);
            if (fetched.Error != null)
            {
                return fetched.Error with { ResolvedMediaId = null };
            }

            var node = AniListMedia.FromJson(fetched.Media);
            if (node == null)
            {
                break;
            }

            graph[node.Id] = node;
            current = node;
        }

        return null;
    }

    private async Task<AniListQueryResult> QueryAniListAsync(string token, string query, JsonObject variables, CancellationToken ct)
    {
        var client = httpClientFactory.CreateClient();
        var payload = new JsonObject { ["query"] = query, ["variables"] = variables }.ToJsonString();

        for (int attempt = 0; attempt < 3; attempt++)
        {
            using var req = new HttpRequestMessage(HttpMethod.Post, "https://graphql.anilist.co");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            req.Headers.TryAddWithoutValidation("Accept", "application/json");
            req.Content = new StringContent(payload, Encoding.UTF8, "application/json");

            using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
            if (resp.StatusCode == HttpStatusCode.TooManyRequests && attempt < 2)
            {
                var delaySeconds = 2 * (attempt + 1);
                if (resp.Headers.RetryAfter?.Delta is { } delta)
                {
                    delaySeconds = (int)Math.Ceiling(delta.TotalSeconds);
                }
                else if (resp.Headers.TryGetValues("Retry-After", out var values) &&
                         int.TryParse(values.FirstOrDefault(), out var headerSeconds))
                {
                    delaySeconds = headerSeconds;
                }

                var clampedDelay = TimeSpan.FromSeconds(Math.Clamp(delaySeconds, 1, 15));
                logger.LogWarning("Jellio Ani-Sync: AniList rate limited (HTTP 429), retrying in {DelaySeconds}s", clampedDelay.TotalSeconds);
                await Task.Delay(clampedDelay, ct).ConfigureAwait(false);
                continue;
            }

            if (!resp.IsSuccessStatusCode)
            {
                logger.LogWarning("Jellio Ani-Sync: AniList GraphQL returned HTTP {StatusCode}", (int)resp.StatusCode);
                return new AniListQueryResult(null, resp.StatusCode);
            }

            var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            return new AniListQueryResult(JsonNode.Parse(body)?["data"], resp.StatusCode);
        }

        return new AniListQueryResult(null, HttpStatusCode.TooManyRequests);
    }

    // ---- MyAnimeList ----

    private async Task<AniSyncVerifyResult> VerifyMalAsync(string token, string? clientId, CancellationToken ct)
    {
        try
        {
            var client = httpClientFactory.CreateClient();
            using var req = new HttpRequestMessage(HttpMethod.Get, "https://api.myanimelist.net/v2/users/@me");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            if (!string.IsNullOrWhiteSpace(clientId))
            {
                req.Headers.TryAddWithoutValidation("X-MAL-CLIENT-ID", clientId.Trim());
            }

            using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
            if (!resp.IsSuccessStatusCode)
            {
                return new AniSyncVerifyResult(false, null, null, $"MyAnimeList rejected that token ({(int)resp.StatusCode}).");
            }

            var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            var node = JsonNode.Parse(body);
            var name = node?["name"]?.GetValue<string>();
            var id = ReadInt(node?["id"])?.ToString(CultureInfo.InvariantCulture);
            return string.IsNullOrWhiteSpace(name)
                ? new AniSyncVerifyResult(false, null, null, "Could not read MyAnimeList user profile.")
                : new AniSyncVerifyResult(true, name, id, null);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio Ani-Sync: MAL verification failed");
            return new AniSyncVerifyResult(false, null, null, "Could not reach MyAnimeList.");
        }
    }

    private async Task<AniSyncSyncOutcome> SyncMalAsync(
        string token,
        string? cachedMediaId,
        AniSyncSyncTarget target,
        CancellationToken ct)
    {
        var client = httpClientFactory.CreateClient();
        int malId = 0;
        int? totalUnits = null;
        int existingProgress = 0;
        string? existingStatus = null;

        var mediaSegment = target.IsManga ? "manga" : "anime";
        var totalField = target.IsManga ? "num_chapters" : "num_episodes";
        var progressField = target.IsManga ? "num_chapters_read" : "num_watched_episodes";
        var activeStatus = target.IsManga ? "reading" : "watching";
        var unitLabel = target.IsManga ? "chapter" : "episode";

        if (TryGetMalId(target.ProviderIds, out var explicitMal))
        {
            malId = explicitMal;
        }
        else if (!string.IsNullOrEmpty(cachedMediaId) && int.TryParse(cachedMediaId, out var parsedCached) && parsedCached > 0)
        {
            malId = parsedCached;
        }
        else
        {
            var searchQuery = BuildAnimeSearchQuery(target);
            using var searchReq = new HttpRequestMessage(
                HttpMethod.Get,
                $"https://api.myanimelist.net/v2/{mediaSegment}?q={Uri.EscapeDataString(searchQuery)}&limit=5&fields={totalField},my_list_status");
            searchReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            using var searchResp = await client.SendAsync(searchReq, ct).ConfigureAwait(false);
            if (!searchResp.IsSuccessStatusCode)
            {
                return new AniSyncSyncOutcome(false, false, null, $"MyAnimeList search failed ({(int)searchResp.StatusCode}).");
            }

            var searchJson = JsonNode.Parse(await searchResp.Content.ReadAsStringAsync(ct).ConfigureAwait(false));
            JsonNode? firstNode = null;
            foreach (var entry in searchJson?["data"]?.AsArray() ?? new JsonArray())
            {
                var node = entry?["node"];
                var nodeId = ReadInt(node?["id"]) ?? 0;
                if (nodeId > 0 && target.OtherSeasonMediaIds?.Contains(nodeId) != true)
                {
                    firstNode = node;
                    break;
                }
            }

            malId = ReadInt(firstNode?["id"]) ?? 0;
            totalUnits = ReadInt(firstNode?[totalField]);
            existingProgress = ReadInt(firstNode?["my_list_status"]?[progressField]) ?? 0;
            existingStatus = firstNode?["my_list_status"]?["status"]?.GetValue<string>();
        }

        if (malId <= 0)
        {
            return new AniSyncSyncOutcome(false, true, null, $"Could not find '{target.Title}' on MyAnimeList.");
        }

        var malIdStr = malId.ToString(CultureInfo.InvariantCulture);

        if (totalUnits == null)
        {
            using var detailReq = new HttpRequestMessage(
                HttpMethod.Get,
                $"https://api.myanimelist.net/v2/{mediaSegment}/{malId}?fields={totalField},my_list_status");
            detailReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            using var detailResp = await client.SendAsync(detailReq, ct).ConfigureAwait(false);
            if (detailResp.IsSuccessStatusCode)
            {
                var detailJson = JsonNode.Parse(await detailResp.Content.ReadAsStringAsync(ct).ConfigureAwait(false));
                totalUnits = ReadInt(detailJson?[totalField]);
                existingProgress = ReadInt(detailJson?["my_list_status"]?[progressField]) ?? existingProgress;
                existingStatus = detailJson?["my_list_status"]?["status"]?.GetValue<string>() ?? existingStatus;
            }
        }

        var desired = (!target.IsManga && target.IsMovie) ? (totalUnits ?? 1) : Math.Max(1, target.EpisodeNumber ?? 1);
        if (desired <= existingProgress && (existingStatus == activeStatus || existingStatus == "completed"))
        {
            return new AniSyncSyncOutcome(true, true, malIdStr, $"Already at {unitLabel} {existingProgress} on MyAnimeList.");
        }

        var finalCount = Math.Max(existingProgress, desired);
        var nextStatus = (target.IsCompleted || (!target.IsManga && target.IsMovie) || (totalUnits is > 0 && finalCount >= totalUnits.Value))
            ? "completed"
            : activeStatus;

        using var updateReq = new HttpRequestMessage(
            HttpMethod.Patch,
            $"https://api.myanimelist.net/v2/{mediaSegment}/{malId}/my_list_status")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["status"] = nextStatus,
                [progressField] = finalCount.ToString(CultureInfo.InvariantCulture),
            }),
        };
        updateReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var updateResp = await client.SendAsync(updateReq, ct).ConfigureAwait(false);
        if (!updateResp.IsSuccessStatusCode)
        {
            return new AniSyncSyncOutcome(false, false, malIdStr, $"MyAnimeList rejected update ({(int)updateResp.StatusCode}).");
        }

        return new AniSyncSyncOutcome(true, false, malIdStr, $"Synced {unitLabel} {finalCount} ({nextStatus}) on MyAnimeList.");
    }

    // ---- Shikimori ----

    private async Task<AniSyncVerifyResult> VerifyShikimoriAsync(string token, CancellationToken ct)
    {
        try
        {
            var client = httpClientFactory.CreateClient();
            using var req = new HttpRequestMessage(HttpMethod.Get, "https://shikimori.one/api/users/whoami");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            req.Headers.TryAddWithoutValidation("User-Agent", ShikimoriUserAgent);
            using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
            if (!resp.IsSuccessStatusCode)
            {
                return new AniSyncVerifyResult(false, null, null, $"Shikimori rejected that token ({(int)resp.StatusCode}).");
            }

            var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            var node = JsonNode.Parse(body);
            var name = node?["nickname"]?.GetValue<string>();
            var id = ReadInt(node?["id"])?.ToString(CultureInfo.InvariantCulture);
            return string.IsNullOrWhiteSpace(name)
                ? new AniSyncVerifyResult(false, null, null, "Could not read Shikimori profile.")
                : new AniSyncVerifyResult(true, name, id, null);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio Ani-Sync: Shikimori verification failed");
            return new AniSyncVerifyResult(false, null, null, "Could not reach Shikimori.");
        }
    }

    private async Task<AniSyncSyncOutcome> SyncShikimoriAsync(
        AniSyncDecryptedCredentials creds,
        string? cachedMediaId,
        AniSyncSyncTarget target,
        CancellationToken ct)
    {
        var token = creds.AccessToken!;
        var client = httpClientFactory.CreateClient();

        var externalUserId = creds.ExternalUserId;
        if (string.IsNullOrWhiteSpace(externalUserId))
        {
            var whoami = await VerifyShikimoriAsync(token, ct).ConfigureAwait(false);
            if (!whoami.Success || string.IsNullOrWhiteSpace(whoami.ExternalUserId))
            {
                return new AniSyncSyncOutcome(false, false, null, whoami.ErrorMessage ?? "Could not resolve Shikimori user ID.");
            }

            externalUserId = whoami.ExternalUserId;
        }

        int targetId = 0;
        int? totalUnits = null;
        var searchEndpoint = target.IsManga ? "mangas" : "animes";
        var targetType = target.IsManga ? "Manga" : "Anime";
        var totalField = target.IsManga ? "chapters" : "episodes";
        var rateField = target.IsManga ? "chapters" : "episodes";
        var unitLabel = target.IsManga ? "chapter" : "episode";

        if (TryGetMalId(target.ProviderIds, out var explicitMal))
        {
            targetId = explicitMal;
        }
        else if (!string.IsNullOrEmpty(cachedMediaId) && int.TryParse(cachedMediaId, out var parsedCached) && parsedCached > 0)
        {
            targetId = parsedCached;
        }
        else
        {
            var searchQuery = BuildAnimeSearchQuery(target);
            using var searchReq = new HttpRequestMessage(
                HttpMethod.Get,
                $"https://shikimori.one/api/{searchEndpoint}?search={Uri.EscapeDataString(searchQuery)}&limit=5");
            searchReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            searchReq.Headers.TryAddWithoutValidation("User-Agent", ShikimoriUserAgent);
            using var searchResp = await client.SendAsync(searchReq, ct).ConfigureAwait(false);
            if (!searchResp.IsSuccessStatusCode)
            {
                return new AniSyncSyncOutcome(false, false, null, $"Shikimori search failed ({(int)searchResp.StatusCode}).");
            }

            var arr = JsonNode.Parse(await searchResp.Content.ReadAsStringAsync(ct).ConfigureAwait(false))?.AsArray();
            var first = arr?.FirstOrDefault();
            targetId = ReadInt(first?["id"]) ?? 0;
            totalUnits = ReadInt(first?[totalField]);
        }

        if (targetId <= 0)
        {
            return new AniSyncSyncOutcome(false, true, null, $"Could not find '{target.Title}' on Shikimori.");
        }

        var targetIdStr = targetId.ToString(CultureInfo.InvariantCulture);

        using var rateReq = new HttpRequestMessage(
            HttpMethod.Get,
            $"https://shikimori.one/api/v2/user_rates?user_id={Uri.EscapeDataString(externalUserId)}&target_id={targetId}&target_type={targetType}");
        rateReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        rateReq.Headers.TryAddWithoutValidation("User-Agent", ShikimoriUserAgent);
        using var rateResp = await client.SendAsync(rateReq, ct).ConfigureAwait(false);

        long existingRateId = 0;
        int existingCount = 0;
        string? existingStatus = null;
        if (rateResp.IsSuccessStatusCode)
        {
            var rates = JsonNode.Parse(await rateResp.Content.ReadAsStringAsync(ct).ConfigureAwait(false))?.AsArray();
            var rate = rates?.FirstOrDefault();
            if (rate != null)
            {
                existingRateId = ReadLong(rate["id"]) ?? 0;
                existingCount = ReadInt(rate[rateField]) ?? 0;
                existingStatus = rate["status"]?.GetValue<string>();
            }
        }

        var desired = (!target.IsManga && target.IsMovie) ? (totalUnits ?? 1) : Math.Max(1, target.EpisodeNumber ?? 1);
        if (desired <= existingCount && (existingStatus == "watching" || existingStatus == "completed"))
        {
            return new AniSyncSyncOutcome(true, true, targetIdStr, $"Already at {unitLabel} {existingCount} on Shikimori.");
        }

        var finalCount = Math.Max(existingCount, desired);
        var nextStatus = (target.IsCompleted || (!target.IsManga && target.IsMovie) || (totalUnits is > 0 && finalCount >= totalUnits.Value))
            ? "completed"
            : "watching";

        HttpResponseMessage saveResp;
        if (existingRateId > 0)
        {
            var patchPayload = new JsonObject
            {
                ["user_rate"] = new JsonObject
                {
                    [rateField] = finalCount,
                    ["status"] = nextStatus,
                },
            };
            using var patchReq = new HttpRequestMessage(HttpMethod.Patch, $"https://shikimori.one/api/v2/user_rates/{existingRateId}")
            {
                Content = new StringContent(patchPayload.ToJsonString(), Encoding.UTF8, "application/json"),
            };
            patchReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            patchReq.Headers.TryAddWithoutValidation("User-Agent", ShikimoriUserAgent);
            saveResp = await client.SendAsync(patchReq, ct).ConfigureAwait(false);
        }
        else
        {
            var createPayload = new JsonObject
            {
                ["user_rate"] = new JsonObject
                {
                    ["user_id"] = long.Parse(externalUserId, CultureInfo.InvariantCulture),
                    ["target_id"] = targetId,
                    ["target_type"] = targetType,
                    [rateField] = finalCount,
                    ["status"] = nextStatus,
                },
            };
            using var postReq = new HttpRequestMessage(HttpMethod.Post, "https://shikimori.one/api/v2/user_rates")
            {
                Content = new StringContent(createPayload.ToJsonString(), Encoding.UTF8, "application/json"),
            };
            postReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            postReq.Headers.TryAddWithoutValidation("User-Agent", ShikimoriUserAgent);
            saveResp = await client.SendAsync(postReq, ct).ConfigureAwait(false);
        }

        using (saveResp)
        {
            if (!saveResp.IsSuccessStatusCode)
            {
                return new AniSyncSyncOutcome(false, false, targetIdStr, $"Shikimori rejected update ({(int)saveResp.StatusCode}).");
            }
        }

        return new AniSyncSyncOutcome(true, false, targetIdStr, $"Synced {unitLabel} {finalCount} ({nextStatus}) on Shikimori.");
    }

    // ---- Simkl ----

    private async Task<AniSyncVerifyResult> VerifySimklAsync(string token, string? clientId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(clientId))
        {
            return new AniSyncVerifyResult(false, null, null, "Simkl requires a Client ID (set in Jellio server plugin settings or Advanced Client ID field).");
        }

        try
        {
            var client = httpClientFactory.CreateClient();
            using var req = new HttpRequestMessage(HttpMethod.Get, "https://api.simkl.com/users/settings");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            req.Headers.TryAddWithoutValidation("simkl-api-key", clientId.Trim());
            using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
            if (!resp.IsSuccessStatusCode)
            {
                return new AniSyncVerifyResult(false, null, null, $"Simkl rejected that token ({(int)resp.StatusCode}).");
            }

            var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
            var node = JsonNode.Parse(body);
            var name = node?["user"]?["name"]?.GetValue<string>();
            var accountId = ReadInt(node?["account"]?["id"])?.ToString(CultureInfo.InvariantCulture);
            return string.IsNullOrWhiteSpace(name)
                ? new AniSyncVerifyResult(false, null, null, "Could not read Simkl account settings.")
                : new AniSyncVerifyResult(true, name, accountId, null);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Jellio Ani-Sync: Simkl verification failed");
            return new AniSyncVerifyResult(false, null, null, "Could not reach Simkl.");
        }
    }

    private async Task<AniSyncSyncOutcome> SyncSimklAsync(
        string token,
        string? clientId,
        AniSyncSyncTarget target,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(clientId))
        {
            return new AniSyncSyncOutcome(false, false, null, "Simkl Client ID is missing.");
        }

        var ids = new JsonObject();
        if (target.ProviderIds.TryGetValue("Simkl", out var simklId) && long.TryParse(simklId, out var sId))
        {
            ids["simkl"] = sId;
        }

        if (TryGetMalId(target.ProviderIds, out var malId))
        {
            ids["mal"] = malId;
        }

        if (target.ProviderIds.TryGetValue("AniList", out var aniId) && long.TryParse(aniId, out var aId))
        {
            ids["anilist"] = aId;
        }

        if (target.ProviderIds.TryGetValue("Tmdb", out var tmdbId) && long.TryParse(tmdbId, out var tId))
        {
            ids["tmdb"] = tId;
        }

        if (target.ProviderIds.TryGetValue("Imdb", out var imdbId) && !string.IsNullOrWhiteSpace(imdbId))
        {
            ids["imdb"] = imdbId.Trim();
        }

        var payload = new JsonObject();
        if (target.IsMovie)
        {
            var movieObj = new JsonObject
            {
                ["title"] = target.Title,
                ["watched_at"] = DateTime.UtcNow.ToString("O", CultureInfo.InvariantCulture),
            };
            if (target.ProductionYear is > 1900)
            {
                movieObj["year"] = target.ProductionYear.Value;
            }

            if (ids.Count > 0)
            {
                movieObj["ids"] = ids;
            }

            payload["movies"] = new JsonArray(movieObj);
        }
        else
        {
            var epNum = Math.Max(1, target.EpisodeNumber ?? 1);
            var seasonNum = target.SeasonNumber ?? 1;
            var showObj = new JsonObject
            {
                ["title"] = target.Title,
                ["seasons"] = new JsonArray(
                    new JsonObject
                    {
                        ["number"] = seasonNum,
                        ["episodes"] = new JsonArray(
                            new JsonObject
                            {
                                ["number"] = epNum,
                                ["watched_at"] = DateTime.UtcNow.ToString("O", CultureInfo.InvariantCulture),
                            }),
                    }),
            };
            if (target.ProductionYear is > 1900)
            {
                showObj["year"] = target.ProductionYear.Value;
            }

            if (ids.Count > 0)
            {
                showObj["ids"] = ids;
            }

            payload["shows"] = new JsonArray(showObj);
        }

        var client = httpClientFactory.CreateClient();
        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.simkl.com/sync/history")
        {
            Content = new StringContent(payload.ToJsonString(), Encoding.UTF8, "application/json"),
        };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        req.Headers.TryAddWithoutValidation("simkl-api-key", clientId.Trim());

        using var resp = await client.SendAsync(req, ct).ConfigureAwait(false);
        if (!resp.IsSuccessStatusCode)
        {
            return new AniSyncSyncOutcome(false, false, null, $"Simkl sync failed ({(int)resp.StatusCode}).");
        }

        var label = target.IsMovie ? "movie watched" : $"S{target.SeasonNumber ?? 1:D2}E{target.EpisodeNumber ?? 1:D2}";
        return new AniSyncSyncOutcome(true, false, null, $"Synced {label} to Simkl.");
    }

    // ---- Helpers ----

    // The AniList entry for a title. A later season skips entries already linked to
    // another season of the same series (a text search for "Title Season 7" can
    // answer with the entry of season 6) and prefers the one that started in the
    // season's year.
    internal static JsonNode? ChooseAniListMatch(JsonArray list, AniSyncSyncTarget target)
    {
        var excluded = target.OtherSeasonMediaIds;
        var pool = list
            .Where(m => m != null && (excluded == null || !excluded.Contains(ReadInt(m["id"]) ?? 0)))
            .ToList();
        if (pool.Count == 0)
        {
            return null;
        }

        JsonNode? best = null;
        if (target.IsManga || target.SeasonNumber is null or <= 1)
        {
            if (target.ProductionYear is { } yr)
            {
                best = pool.FirstOrDefault(m => ReadInt(m?["startDate"]?["year"]) == yr);
            }
        }
        else
        {
            if (target.SeasonPremiereDate != null)
            {
                best = pool.FirstOrDefault(m => AniListMedia.FromJson(m) is { } media
                    && AniListSeasonMapper.Fits(media, target.SeasonPremiereDate, target.EpisodeNumber));
            }

            if (best == null && target.SeasonYear is { } seasonYear)
            {
                best = pool.FirstOrDefault(m => ReadInt(m?["startDate"]?["year"]) == seasonYear);
            }
        }

        return best ?? pool[0];
    }

    private static string BuildAnimeSearchQuery(AniSyncSyncTarget target)
    {
        if (!target.IsManga && target.SeasonNumber is > 1)
        {
            return $"{target.Title} Season {target.SeasonNumber.Value}";
        }

        return target.Title;
    }

    private static bool TryGetMalId(Dictionary<string, string> ids, out int malId)
    {
        malId = 0;
        foreach (var key in new[] { "Mal", "MAL", "MyAnimeList" })
        {
            if (ids.TryGetValue(key, out var val) && int.TryParse(val, out var parsed) && parsed > 0)
            {
                malId = parsed;
                return true;
            }
        }

        return false;
    }

    private static AniSyncTokenExchangeResult ParseOAuthTokenJson(string json)
    {
        var node = JsonNode.Parse(json);
        var access = node?["access_token"]?.GetValue<string>();
        var refresh = node?["refresh_token"]?.GetValue<string>();
        var expiresIn = ReadInt(node?["expires_in"]);
        DateTime? expiresAt = expiresIn is > 0 ? DateTime.UtcNow.AddSeconds(expiresIn.Value) : null;

        return string.IsNullOrWhiteSpace(access)
            ? new AniSyncTokenExchangeResult(false, null, null, null, "Provider response did not include access_token.")
            : new AniSyncTokenExchangeResult(true, access, refresh, expiresAt, null);
    }

    private static int? ReadInt(JsonNode? node)
    {
        if (node is JsonValue v)
        {
            if (v.TryGetValue<int>(out var i))
            {
                return i;
            }

            if (v.TryGetValue<long>(out var l) && l is >= int.MinValue and <= int.MaxValue)
            {
                return (int)l;
            }
        }

        return null;
    }

    private static long? ReadLong(JsonNode? node) =>
        node is JsonValue v && v.TryGetValue<long>(out var l) ? l : null;
}
