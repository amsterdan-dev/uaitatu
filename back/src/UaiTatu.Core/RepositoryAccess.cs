namespace UaiTatu.Core;

// This is an access check, not activation or permission to bypass branch rules.
public sealed record RepositoryAccess(bool Read, bool Write, bool Admin)
{
    public static RepositoryAccess? Evaluate(long userId, long ownerId, string ownerType,
        string? contents, bool archived, string? role)
    {
        if (userId <= 0 || ownerId <= 0 || ownerType is not ("User" or "Organization") ||
            contents is not ("read" or "write") || role is not ("read" or "write" or "admin"))
            return null;
        var write = !archived && contents == "write" && role is "write" or "admin";
        var admin = role == "admin" && (ownerType == "Organization" || ownerId == userId);
        return new(true, write, admin);
    }
}
