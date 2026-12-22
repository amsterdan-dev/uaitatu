using System.Collections.Concurrent;
using System.Xml.Linq;
using Microsoft.AspNetCore.DataProtection.Repositories;

namespace UaiTatu.Api;

// ASP.NET also warms its default key ring at startup, even with an ephemeral session protector.
internal sealed class MemoryKeyRepository : IXmlRepository
{
    private readonly ConcurrentQueue<XElement> keys = new();

    public IReadOnlyCollection<XElement> GetAllElements() =>
        keys.Select(key => new XElement(key)).ToArray();

    public void StoreElement(XElement element, string friendlyName) => keys.Enqueue(new XElement(element));
}
