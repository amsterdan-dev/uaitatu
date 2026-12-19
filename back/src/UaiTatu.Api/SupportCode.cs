namespace UaiTatu.Api;

// Only the response status enters this projection. No URL, exception, account or request identifiers.
public static class SupportCode
{
    public static string? For(int status) => status switch
    {
        400 or 422 => "UT-INPUT",
        401 => "UT-SESSION",
        403 or 404 => "UT-ACCESS",
        409 => "UT-CONFLICT",
        429 => "UT-LIMIT",
        >= 500 => "UT-SERVICE",
        _ => null
    };
}
