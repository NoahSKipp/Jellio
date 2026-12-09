using System;
using System.Threading;
using System.Threading.Tasks;
using Jellio.Services.AniSync;
using Xunit;

namespace Jellio.Tests;

public class AniSyncJobRunnerTests
{
    [Fact]
    public async Task SecondStartWhileRunningJoinsTheSameJob()
    {
        var runner = new AniSyncJobRunner();
        var user = Guid.NewGuid();
        var gate = new TaskCompletionSource();
        var runs = 0;

        Task<string> Work(AniSyncJobProgress p, CancellationToken t)
        {
            Interlocked.Increment(ref runs);
            return gate.Task.ContinueWith(_ => "done", TaskScheduler.Default);
        }

        Assert.True(runner.TryStart(user, Work, CancellationToken.None, out var first));
        Assert.True(first.Running);
        Assert.False(runner.TryStart(user, Work, CancellationToken.None, out var second));
        Assert.True(second.Running);
        Assert.Equal(first.StartedUtc, second.StartedUtc);

        gate.SetResult();
        await runner.GetCompletion(user)!;
        Assert.Equal(1, runs);

        Assert.True(runner.TryStart(user, Work, CancellationToken.None, out _));
        await runner.GetCompletion(user)!;
        Assert.Equal(2, runs);
    }

    [Fact]
    public async Task JobsOfDifferentUsersRunIndependently()
    {
        var runner = new AniSyncJobRunner();
        var gate = new TaskCompletionSource();
        Task<string> Work(AniSyncJobProgress p, CancellationToken t) => gate.Task.ContinueWith(_ => "ok", TaskScheduler.Default);

        var a = Guid.NewGuid();
        var b = Guid.NewGuid();
        Assert.True(runner.TryStart(a, Work, CancellationToken.None, out _));
        Assert.True(runner.TryStart(b, Work, CancellationToken.None, out _));

        gate.SetResult();
        await runner.GetCompletion(a)!;
        await runner.GetCompletion(b)!;
    }

    [Fact]
    public async Task StatusReportsLiveCountersThenFinalMessage()
    {
        var runner = new AniSyncJobRunner();
        var user = Guid.NewGuid();
        var reported = new TaskCompletionSource();
        var finish = new TaskCompletionSource();

        runner.TryStart(
            user,
            async (progress, token) =>
            {
                progress.Report(3, 2, 1);
                reported.SetResult();
                await finish.Task;
                return "Processed 3 item(s): 2 synced, 1 error(s).";
            },
            CancellationToken.None,
            out _);

        await reported.Task;
        var running = runner.GetStatus(user);
        Assert.True(running.Running);
        Assert.False(running.Finished);
        Assert.Equal(3, running.Considered);
        Assert.Equal(2, running.Synced);
        Assert.Equal(1, running.Failed);
        Assert.Null(running.FinishedUtc);

        finish.SetResult();
        await runner.GetCompletion(user)!;
        var done = runner.GetStatus(user);
        Assert.False(done.Running);
        Assert.True(done.Finished);
        Assert.Equal("Processed 3 item(s): 2 synced, 1 error(s).", done.Message);
        Assert.NotNull(done.FinishedUtc);
    }

    [Fact]
    public void StatusForUnknownUserIsEmptyAndIdle()
    {
        var status = new AniSyncJobRunner().GetStatus(Guid.NewGuid());
        Assert.False(status.Running);
        Assert.False(status.Finished);
        Assert.Equal(0, status.Considered);
        Assert.Null(status.StartedUtc);
    }

    [Fact]
    public async Task CancellationKeepsPartialProgress()
    {
        var runner = new AniSyncJobRunner();
        var user = Guid.NewGuid();
        using var cts = new CancellationTokenSource();
        var reported = new TaskCompletionSource();

        runner.TryStart(
            user,
            async (progress, token) =>
            {
                progress.Report(2, 2, 0);
                reported.SetResult();
                await Task.Delay(Timeout.Infinite, token);
                return "unreachable";
            },
            cts.Token,
            out _);

        await reported.Task;
        cts.Cancel();
        await runner.GetCompletion(user)!;

        var status = runner.GetStatus(user);
        Assert.False(status.Running);
        Assert.True(status.Finished);
        Assert.Equal(2, status.Considered);
        Assert.Equal(2, status.Synced);
        Assert.Contains("cancelled", status.Message);
    }

    [Fact]
    public async Task FailureEndsTheJobWithAMessage()
    {
        var runner = new AniSyncJobRunner();
        var user = Guid.NewGuid();

        runner.TryStart(user, (p, t) => throw new InvalidOperationException("boom"), CancellationToken.None, out _);
        await runner.GetCompletion(user)!;

        var status = runner.GetStatus(user);
        Assert.False(status.Running);
        Assert.Contains("boom", status.Message);
        Assert.True(runner.TryStart(user, (p, t) => Task.FromResult("ok"), CancellationToken.None, out _));
    }
}
