using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace Jellio.Services.AniSync;

public record AniSyncJobStatus(
    bool Running,
    bool Finished,
    int Considered,
    int Synced,
    int Failed,
    string Message,
    DateTime? StartedUtc,
    DateTime? FinishedUtc);

public sealed class AniSyncJobProgress
{
    private readonly object _lock = new();
    private int _considered;
    private int _synced;
    private int _failed;
    private string _message = string.Empty;

    public void Report(int considered, int synced, int failed, string? message = null)
    {
        lock (_lock)
        {
            _considered = considered;
            _synced = synced;
            _failed = failed;
            if (message != null)
            {
                _message = message;
            }
        }
    }

    internal (int Considered, int Synced, int Failed, string Message) Snapshot()
    {
        lock (_lock)
        {
            return (_considered, _synced, _failed, _message);
        }
    }
}

// Runs at most one background job per user and keeps the last status for polling.
public sealed class AniSyncJobRunner
{
    private sealed class Job
    {
        public AniSyncJobProgress Progress { get; } = new();

        public DateTime StartedUtc { get; init; }

        public DateTime? FinishedUtc { get; set; }

        public bool Running { get; set; } = true;

        public string? FinalMessage { get; set; }

        public Task? Completion { get; set; }
    }

    private readonly object _lock = new();
    private readonly Dictionary<Guid, Job> _jobs = new();

    // Returns false (and the status of the job already running) when this user has a job in flight.
    // The work runs detached from any request: it only observes stoppingToken.
    public bool TryStart(
        Guid userId,
        Func<AniSyncJobProgress, CancellationToken, Task<string>> work,
        CancellationToken stoppingToken,
        out AniSyncJobStatus status)
    {
        Job job;
        lock (_lock)
        {
            if (_jobs.TryGetValue(userId, out var existing) && existing.Running)
            {
                status = ToStatus(existing);
                return false;
            }

            job = new Job { StartedUtc = DateTime.UtcNow };
            _jobs[userId] = job;
            job.Completion = Task.Run(() => RunAsync(job, work, stoppingToken));
            status = ToStatus(job);
            return true;
        }
    }

    public AniSyncJobStatus GetStatus(Guid userId)
    {
        lock (_lock)
        {
            return _jobs.TryGetValue(userId, out var job)
                ? ToStatus(job)
                : new AniSyncJobStatus(false, false, 0, 0, 0, string.Empty, null, null);
        }
    }

    internal Task? GetCompletion(Guid userId)
    {
        lock (_lock)
        {
            return _jobs.TryGetValue(userId, out var job) ? job.Completion : null;
        }
    }

    private async Task RunAsync(Job job, Func<AniSyncJobProgress, CancellationToken, Task<string>> work, CancellationToken stoppingToken)
    {
        string message;
        try
        {
            message = await work(job.Progress, stoppingToken).ConfigureAwait(false);
        }
        catch (OperationCanceledException)
        {
            message = "Sync was cancelled before it finished. Progress so far was kept.";
        }
        catch (Exception ex)
        {
            message = "Sync failed: " + ex.Message;
        }

        lock (_lock)
        {
            job.FinalMessage = message;
            job.FinishedUtc = DateTime.UtcNow;
            job.Running = false;
        }
    }

    private static AniSyncJobStatus ToStatus(Job job)
    {
        var snap = job.Progress.Snapshot();
        return new AniSyncJobStatus(
            job.Running,
            !job.Running,
            snap.Considered,
            snap.Synced,
            snap.Failed,
            job.FinalMessage ?? snap.Message,
            job.StartedUtc,
            job.FinishedUtc);
    }
}
