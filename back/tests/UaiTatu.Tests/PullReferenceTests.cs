using UaiTatu.Core;
using static UaiTatu.Core.PullReferences;

namespace UaiTatu.Tests;

public sealed class PullReferenceTests
{
    [Fact]
    public void OptionalDetailsCannotInjectMarkdownOrChangeASelection()
    {
        var markers = new Dictionary<string,string>();
        var suffix = Details("Exemplo ` @ana\nUaiTatu FIN-8 <!-- x -->", "https://exemplo.invalid/#tarefa/7/42/FIN-1");
        var body = Reconcile("Manual", ["FIN-1"], markers, _ => suffix);
        Assert.Empty(Description(body, "FIN"));
        Assert.Equal(2, body.Split('\n').Length);
        Assert.DoesNotContain("<!-- x -->", body);
        Assert.DoesNotContain("Exemplo", markers["FIN-1"]);
        var selected = body.Replace("[ ]", "[x]");
        Assert.True(Selected(selected, "FIN-1", markers));
        Assert.False(Selected(selected.Replace("Exemplo", "Outro"), "FIN-1", markers));
        Assert.Equal(selected, Reconcile(selected, ["FIN-1"], markers));
        Assert.Equal("Manual", Reconcile(selected, [], markers));
    }

    [Fact]
    public void OnlyExplicitLinesAndWholeBranchIdentifiers()
    {
        Assert.Equal(["FIN-1", "FIN-23"], Branch("fix/FIN-1-FIN-23-XFIN-1-FIN-3a-FIN-0-FIN-01", "FIN"));
        const string body = """
            Ver FIN-3
            > UaiTatu FIN-1

            ~~~md
            UaiTatu FIN-2
            ~~~
                UaiTatu FIN-4
            <!--
            UaiTatu FIN-5
            -->
            UaiTatu FIN-6 também
            UaiTatu FIN-7 FIN-7 COM-8 FIN-9
            """;
        Assert.Equal(["FIN-7", "FIN-9"], Description(body, "FIN"));
        Assert.Equal(["COM-8"], Description(body, "COM"));
    }

    [Fact]
    public void DeniedSourcesCannotBorrowReadFromALaterEditorOrMerger()
    {
        const string body = "UaiTatu FIN-322 COM-120";
        var denied = Associate(1, 1, "FIN", "fix/FIN-322", body, null, true, false, [], PullSources.Empty);
        Assert.Empty(denied.References);
        Assert.Equal(["COM-120"], Associate(1, 1, "COM", "fix/FIN-322", body, null, true, true, [], PullSources.Empty).References);
        Assert.Empty(Associate(1, 1, "FIN", "fix/FIN-322", body + "\nTexto", body, false, true, [], denied).References);
        var authorized = Associate(1, 1, "FIN", "fix/FIN-322", body, "", false, true, [], denied);
        Assert.Equal(["FIN-322"], authorized.References);
        Assert.Empty(Associate(1, 1, "FIN", "fix/FIN-322", "", body, false, true, [], authorized).References);
        Assert.Empty(Associate(1, 2, "FIN", "FIN-322", body, "", true, true, ["FIN-322"], authorized).References);
        Assert.False(Selected("- [x] UaiTatu — Encerrar FIN-322 ao fazer merge", "FIN-322", new Dictionary<string,string>()));
    }

    [Fact]
    public void KeepsOnlySelectionsThatRemainAndPreservesTemplate()
    {
        const string raw = "# Entrega\r\n- [x] Minha lista\r\nUaiTatu FIN-1 FIN-2";
        var issued = new Dictionary<string,string>();
        var first = Reconcile(raw, ["FIN-1","FIN-1","FIN-2"], issued);
        Assert.Equal(2, issued.Count);
        Assert.StartsWith(raw, first);
        Assert.Equal(first, Reconcile(first, issued.Keys, issued));
        var checkedBody = first.Replace("[ ]", "[x]");
        Assert.True(Selected(checkedBody, "FIN-1", issued));
        Assert.False(Selected("```\n" + checkedBody + "\n```", "FIN-1", issued));
        var next = Reconcile(checkedBody, ["FIN-1","FIN-3"], issued);
        Assert.True(Selected(next, "FIN-1", issued));
        Assert.False(Selected(next, "FIN-3", issued));
        Assert.DoesNotContain("Encerrar FIN-2", next);
        Assert.False(Selected(Reconcile(next, ["FIN-2"], issued), "FIN-2", issued));
    }
}
