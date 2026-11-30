using System.Diagnostics.Metrics;

namespace PulseFlow.Api.Observability;

internal static class PulseFlowMetrics
{
    internal const string MeterName = "PulseFlow.Ingestion";
    private static readonly Meter Meter = new(MeterName);
    private static long _activeConsumers;
    private static long _activeWriteTransactions;
    private static readonly ObservableGauge<long> ActiveConsumers = Meter.CreateObservableGauge(
        "pulseflow.consumer.active",
        () => Interlocked.Read(ref _activeConsumers),
        "{consumer}"
    );
    private static readonly ObservableGauge<long> ActiveWriteTransactions = Meter.CreateObservableGauge(
        "pulseflow.postgresql.write_transactions.active",
        () => Interlocked.Read(ref _activeWriteTransactions),
        "{transaction}"
    );
    private static readonly Counter<long> Accepted = Meter.CreateCounter<long>("pulseflow.events.accepted", "{event}");
    internal static readonly Counter<long> Persisted = Meter.CreateCounter<long>(
        "pulseflow.events.persisted",
        "{event}"
    );
    internal static readonly Counter<long> Rejected = Meter.CreateCounter<long>("pulseflow.events.rejected", "{event}");
    internal static readonly Counter<long> Published = Meter.CreateCounter<long>(
        "pulseflow.batches.published",
        "{batch}"
    );
    internal static readonly Counter<long> Processed = Meter.CreateCounter<long>(
        "pulseflow.batches.processed",
        "{batch}"
    );
    internal static readonly Counter<long> Failures = Meter.CreateCounter<long>(
        "pulseflow.consumer.failures",
        "{failure}"
    );
    internal static readonly Histogram<double> ProcessingDuration = Meter.CreateHistogram<double>(
        "pulseflow.consumer.processing.duration",
        "s"
    );
    internal static readonly Histogram<double> PersistenceDuration = Meter.CreateHistogram<double>(
        "pulseflow.postgresql.persistence.duration",
        "s"
    );

    internal static void Initialize()
    {
        _ = ActiveConsumers;
        _ = ActiveWriteTransactions;
    }

    internal static void ConsumerStarted() => Interlocked.Increment(ref _activeConsumers);

    internal static void ConsumerFinished() => Interlocked.Decrement(ref _activeConsumers);

    internal static void WriteTransactionStarted() => Interlocked.Increment(ref _activeWriteTransactions);

    internal static void WriteTransactionFinished() => Interlocked.Decrement(ref _activeWriteTransactions);

    internal static void RecordPublishedBatch(ReadOnlySpan<byte> body)
    {
        Published.Add(1);
        if (!Accepted.Enabled)
        {
            return;
        }

        long records = body.Count((byte)'\n');
        if (!body.IsEmpty && body[^1] != (byte)'\n')
        {
            records++;
        }

        Accepted.Add(records);
    }
}
