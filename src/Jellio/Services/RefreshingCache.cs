using System;
using System.Threading.Tasks;

namespace Jellio.Services;

// Single-flight cache: the first caller builds the value (others wait for that one build), and once it
// is stale one background rebuild runs while callers keep getting the previous value.
public sealed class RefreshingCache<T> where T : class
{
    private readonly TimeSpan _ttl;
    private readonly Func<DateTime> _now;
    private readonly object _lock = new();
    private readonly object _buildLock = new();
    private T? _value;
    private DateTime _builtAt;
    private bool _refreshing;

    public RefreshingCache(TimeSpan ttl, Func<DateTime>? now = null)
    {
        _ttl = ttl;
        _now = now ?? (() => DateTime.UtcNow);
    }

    public T Get(Func<T> build)
    {
        bool startRefresh = false;
        lock (_lock)
        {
            if (_value != null)
            {
                if (_now() - _builtAt < _ttl || _refreshing)
                {
                    return _value;
                }

                _refreshing = true;
                startRefresh = true;
            }
        }

        if (startRefresh)
        {
            _ = Task.Run(() =>
            {
                try
                {
                    Store(build());
                }
                catch
                {
                    // Keep serving the stale value; the next call after the TTL retries.
                }
                finally
                {
                    lock (_lock)
                    {
                        _refreshing = false;
                    }
                }
            });

            lock (_lock)
            {
                return _value!;
            }
        }

        // Cold start: one thread builds, the rest wait and reuse its result.
        lock (_buildLock)
        {
            lock (_lock)
            {
                if (_value != null)
                {
                    return _value;
                }
            }

            var built = build();
            Store(built);
            return built;
        }
    }

    private void Store(T value)
    {
        lock (_lock)
        {
            _value = value;
            _builtAt = _now();
        }
    }
}
