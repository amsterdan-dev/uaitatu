using Npgsql;

namespace UaiTatu.Infrastructure;

// Only operational metadata. The GitHub user token and the workspace never enter this store.
public sealed class PostgresState : IAsyncDisposable
{
    private readonly NpgsqlDataSource source;
    private readonly string direct;

    public static PostgresState ForCompose(string password)
    {
        if (password.Length < 32) throw new InvalidOperationException("Confira a senha local.");
        return new PostgresState(new NpgsqlConnectionStringBuilder
        {
            Host = "db", Database = "uaitatu", Username = "uaitatu_app", SslMode = SslMode.Disable,
            Password = password
        });
    }

    public static PostgresState ForRailway(string? host, string? port, string? database, string? password)
    {
        if (host == null || !System.Text.RegularExpressions.Regex.IsMatch(host,
                @"\A[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.railway\.internal\z") ||
            !int.TryParse(port, out var number) || number is < 1 or > 65535 ||
            string.IsNullOrWhiteSpace(database) || database.Length > 63 ||
            string.IsNullOrWhiteSpace(password) || password.Length < 32)
            throw new InvalidOperationException("Confira o banco privado e a senha da aplicação.");
        return new PostgresState(new NpgsqlConnectionStringBuilder
        {
            Host = host, Port = number, Database = database, Username = "uaitatu_app",
            SslMode = SslMode.Require, Password = password
        });
    }

    private PostgresState(NpgsqlConnectionStringBuilder settings)
    {
        settings.IncludeErrorDetail = false;
        settings.LogParameters = false;
        settings.Timeout = 10;
        settings.CommandTimeout = 40;
        settings.Pooling = true;
        settings.MaxPoolSize = 8;
        source = NpgsqlDataSource.Create(settings.ConnectionString);
        // The delivery worker owns a session lock. Disconnecting must release it even after cancellation.
        settings.Pooling = false;
        direct = settings.ConnectionString;
    }

    public async Task CheckAsync(CancellationToken ct)
    {
        try
        {
            await using var command = source.CreateCommand("""
                SELECT count(*) FROM public.uaitatu_state_v1 WHERE name IN ('admissions','deliveries')
                    AND current_user = 'uaitatu_app'
                    AND has_table_privilege('public.uaitatu_state_v1', 'SELECT')
                    AND has_table_privilege('public.uaitatu_state_v1', 'UPDATE')
                    AND NOT has_table_privilege('public.uaitatu_state_v1', 'INSERT, DELETE, TRUNCATE')
                    AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname=current_user
                        AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
                """);
            if ((long?)await command.ExecuteScalarAsync(ct) != 2) throw new InvalidDataException();
        }
        catch (Exception)
        {
            throw new InvalidOperationException("Confira conexão, tabela e permissões do estado operacional.");
        }
    }

    internal async Task<T> AdmissionsAsync<T>(Func<byte[], Func<byte[], Task>, Task<T>> apply, CancellationToken ct)
    {
        await using var connection = await source.OpenConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        await using var read = new NpgsqlCommand(
            "SELECT body FROM public.uaitatu_state_v1 WHERE name='admissions' FOR UPDATE", connection, transaction);
        var body = await read.ExecuteScalarAsync(ct) as byte[] ?? throw new InvalidDataException();
        var changed = false;
        var result = await apply(body, async bytes =>
        {
            await Write(connection, "admissions", bytes, transaction);
            changed = true;
        });
        await transaction.CommitAsync(changed ? CancellationToken.None : ct);
        return result;
    }

    private static async Task Write(NpgsqlConnection connection, string name, byte[] bytes, NpgsqlTransaction? transaction)
    {
        await using var command = new NpgsqlCommand(
            "UPDATE public.uaitatu_state_v1 SET body=$1 WHERE name=$2", connection, transaction);
        command.Parameters.AddWithValue(bytes);
        command.Parameters.AddWithValue(name);
        if (await command.ExecuteNonQueryAsync(CancellationToken.None) != 1) throw new InvalidDataException();
    }

    public async Task<(string State, DateTimeOffset? At)> HealthAsync(CancellationToken ct)
    {
        await using var query = source.CreateCommand(
            "SELECT status,checked_at FROM public.uaitatu_state_v1 WHERE name='deliveries'");
        await using var reader = await query.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct)) throw new InvalidDataException();
        return (reader.GetString(0), reader.IsDBNull(1) ? null : reader.GetDateTime(1));
    }

    internal async Task PollAsync(Func<Func<Task<byte[]>>, Func<byte[], Task>, Task> poll, CancellationToken ct)
    {
        await using var connection = new NpgsqlConnection(direct);
        await connection.OpenAsync(ct);
        await using var take = new NpgsqlCommand("SELECT pg_try_advisory_lock(118033,1)", connection);
        if (await take.ExecuteScalarAsync(ct) is not true) return; // Another invocation owns the delivery loop.
        await using var check = new NpgsqlCommand("""
            SELECT CASE WHEN retry_at > now() THEN -1 ELSE consecutive_limits END
            FROM public.uaitatu_state_v1 WHERE name='deliveries'
            """, connection);
        var previous = (int?)await check.ExecuteScalarAsync(ct) ?? throw new InvalidDataException();
        if (previous < 0) return;
        async Task<byte[]> Load()
        {
            await using var read = new NpgsqlCommand(
                "SELECT body FROM public.uaitatu_state_v1 WHERE name='deliveries'", connection);
            return await read.ExecuteScalarAsync(ct) as byte[] ?? throw new InvalidDataException();
        }

        async Task Record(string status, int seconds, int limits)
        {
            await using var command = new NpgsqlCommand("""
                UPDATE public.uaitatu_state_v1 SET status=$1,checked_at=now(),
                  retry_at=now() + $2 * interval '1 second',consecutive_limits=$3
                WHERE name='deliveries'
                """, connection);
            command.Parameters.AddWithValue(status);
            command.Parameters.AddWithValue(seconds);
            command.Parameters.AddWithValue(limits);
            if (await command.ExecuteNonQueryAsync(CancellationToken.None) != 1) throw new InvalidDataException();
        }

        try
        {
            // Each checkpoint commits independently BEFORE the next remote side effect.
            await poll(Load, data => Write(connection, "deliveries", data, null));
            await Record("ok", 0, 0);
        }
        catch (GitHubRateLimitException limit)
        {
            await Record("limited", Math.Max(limit.RetryAfterSeconds, 60 << previous), Math.Min(5, previous + 1));
            throw;
        }
        catch (Exception error)
        {
            await Record(error is DeliveryGapException ? "gap" : "paused", 0, previous);
            throw;
        }
    }

    public ValueTask DisposeAsync() => source.DisposeAsync();
}
