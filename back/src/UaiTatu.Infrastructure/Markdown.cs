using System.Globalization;
using System.Text.RegularExpressions;
using UaiTatu.Core;
using YamlDotNet.Core;
using YamlDotNet.Core.Events;
using YamlDotNet.RepresentationModel;

namespace UaiTatu.Infrastructure;

internal sealed partial record Markdown(YamlMappingNode Map, string Body)
{
    [GeneratedRegex(@"\A---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|\z)([\s\S]*)\z")]
    private static partial Regex Header();

    public static Markdown? Read(string? text)
    {
        if (text is null || !(text.StartsWith("---\n", StringComparison.Ordinal) ||
            text.StartsWith("---\r\n", StringComparison.Ordinal))) return null;
        var match = Header().Match(text);
        if (!match.Success) throw Invalid();
        var yaml = match.Groups[1].Value;
        var parser = new Parser(new StringReader(yaml));
        var depth = 0;
        while (parser.MoveNext())
        {
            if (parser.Current is AnchorAlias || (depth += parser.Current!.NestingIncrease) > 64) throw Invalid();
        }
        var stream = new YamlStream();
        stream.Load(new StringReader(yaml));
        if (stream.Documents.Count != 1 || stream.Documents[0].RootNode is not YamlMappingNode map)
            throw Invalid();
        return new(map, match.Groups[2].Value);
    }

    internal static WorkspaceException Invalid() => new("Confira a estrutura e os campos dos arquivos do workspace.");

    public static string Field(YamlMappingNode node, string name) =>
        node.Children.TryGetValue(name, out var value) && value is YamlScalarNode { Value: { } text } ? text : throw Invalid();

    internal static void Set(YamlMappingNode map, string name, string text)
    {
        if (map.Children.TryGetValue(name, out var old) && old is YamlScalarNode scalar && scalar.Value == text) return;
        map.Children[name] = new YamlScalarNode(text) { Style = ScalarStyle.DoubleQuoted };
    }

    public static string Render(YamlMappingNode map, string description, string? previousBody)
    {
        var yaml = new YamlStream(new YamlDocument(map));
        using var writer = new StringWriter(CultureInfo.InvariantCulture) { NewLine = "\n" };
        yaml.Save(writer, false);
        var header = writer.ToString().TrimEnd();
        if (header.EndsWith("\n...", StringComparison.Ordinal)) header = header[..^4];
        var body = previousBody is not null && previousBody.Trim() == description
            ? previousBody : description.Length == 0 ? "" : "\n" + description + "\n";
        return $"---\n{header}\n---\n{body}";
    }
}
