using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed class AutomationTests
{
    private static readonly string Sha = new('a', 40);
    private static Workspace Create()
    {
        var board = new Board("fluxo","Fluxo","green","",Board.DefaultColumns());
        var workspace = new Workspace([board], Numbering.Create("FIN", []));
        foreach (var title in new[] { "API", "Tela", "Ajustes" })
            workspace.Apply(new("card.create","fluxo","backlog",Title:title,Description:"",Assignee:"",Tag:"",
                Due:"",Priority:"none",RequestId:Guid.NewGuid()));
        return workspace;
    }

    [Theory]
    [InlineData("draft,approved","em-andamento")]
    [InlineData("ready,changes","em-andamento")]
    [InlineData("approved,ready","em-revisao")]
    [InlineData("approved,approved","aguardando-merge")]
    [InlineData("","em-andamento")]
    public void OpenPullRequestsHaveOrderIndependentPriority(string stages, string column)
    {
        string[] open = stages.Split(',', StringSplitOptions.RemoveEmptyEntries);
        Assert.Equal(column, Automation.Destination(new(), "closed", open));
        Assert.Equal(column, Automation.Destination(new(), "closed", open.Reverse()));
    }

    [Fact]
    public void RuleChangesPreserveFileExtensionsAndRejectUntrustedExtras()
    {
        var codec = new WorkspaceFiles();
        var files = codec.Write(Create(), new Dictionary<string,string>()).Writes;
        const string path = "quadros/fluxo/fluxo.json";
        files[path] = """{"schema":1,"custom":42,"rules":{"vendor":"local"}}""";
        var workspace = codec.Read(files);
        var rules = new AutomationRules(Enabled:false) { Extra = new() { ["vendor"] = System.Text.Json.JsonSerializer.SerializeToElement("incoming") } };
        workspace.Apply(new("flow.set","fluxo",Automation:rules));
        var updated = codec.Write(workspace,files).Writes[path];
        var json = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(updated);
        Assert.Equal(42,json.GetProperty("custom").GetInt32());
        Assert.Equal("local",json.GetProperty("rules").GetProperty("vendor").GetString());
        Assert.False(json.GetProperty("rules").GetProperty("enabled").GetBoolean());
    }

    [Fact]
    public void TargetPolicyIsNotRetroactiveAndOverridesRespectOtherPulls()
    {
        var now = DateTimeOffset.UtcNow;
        var pair = new LinkPair(new(42,7,1,"User","private"),new(81,9,1,"User","private"),"FIN");
        var link = new ProjectLink(Guid.NewGuid(),Guid.NewGuid(),pair,"active",null,null,now.AddHours(-2));
        Assert.True(link.AllowsTarget("main","main",now));
        Assert.False(link.AllowsTarget("release","main",now));
        var updated = link.SelectTargets(["release"],now);
        Assert.False(updated.AllowsTarget("release","main",now.AddMinutes(-2)));
        Assert.True(updated.AllowsTarget("release","main",now.AddMinutes(1)));
        Assert.False(updated.AllowsTarget("main","main",now.AddMinutes(1)));
        Assert.Throws<WorkspaceException>(() => link.SelectTargets(["release/*"],now));
        var rules = new AutomationRules(Destinations:new() { ["closed"] = "backlog" });
        Assert.Equal("backlog",Automation.Destination(rules,"closed",[]));
        Assert.Equal("em-revisao",Automation.Destination(rules,"closed",["ready"]));
    }

    [Fact]
    public void DuplicateCannotIntroduceCycleAndTransfersDependenciesAtomically()
    {
        var ws = Create();
        var (b,c,first) = ws.Active().First();
        var second = ws.Active().ElementAt(1).Card;
        ws.Apply(new("card.dependencies", b.Id,c.Id,first.Id,Dependencies:["FIN-2"]));
        Assert.Throws<WorkspaceException>(() => ws.Close(b,c,second,Sha,"duplicate","FIN-1"));
        Assert.Equal(["FIN-2"], b.Flow.Dependencies["FIN-1"]);
        Assert.Empty(b.Flow.Closed);
        ws.Close(b,c,second,Sha,"duplicate","FIN-3");
        Assert.Equal(["FIN-3"],b.Flow.Dependencies["FIN-1"]);
        Assert.Equal("FIN-3",Assert.Single(b.Flow.Closed).Original);
    }

    [Fact]
    public void AssignmentAndCollaborationNeverLendWrite()
    {
        var ws = Create();
        Automation.Apply(ws, "FIN-1", new("branch","ana",true,false), [], Sha);
        for (var n = 0; n < 2; n++)
            Automation.Apply(ws, "FIN-1", new("draft","bia",true,false,"bia",true), ["draft"], Sha);
        var item = ws.Active().First();
        Assert.Equal("ana", item.Card.Assignee);
        Assert.Equal("backlog", item.Column.Id);
        Assert.Equal(["bia"], item.Board.Flow.Collaborators["FIN-1"]);
        item.Board.Flow.Rules = new(ProtectMove:["backlog"]);
        Automation.Apply(ws,"FIN-1",new("ready","bia",true,true),["ready"],Sha);
        Assert.Equal("backlog",ws.Active().First().Column.Id);
    }

    [Theory]
    [InlineData("history")]
    [InlineData("permission")]
    [InlineData("target")]
    [InlineData("column")]
    [InlineData("dependency")]
    [InlineData("unchecked")]
    public void RefusalsLeaveCardAndIgnoredNoticeDoesNotReturn(string block)
    {
        var ws = Create();
        var (b, c, t) = ws.Active().First();
        b.Flow.Rules = new(ProtectClose:block == "column" ? [c.Id] : [], BlockDependencies:block == "dependency");
        b.Flow.Dependencies["FIN-1"] = ["FIN-2"];
        var merge = new DevelopmentEvent("merged","bia",true,block != "permission",Checked:block != "unchecked",
            Target:"main",TargetAllowed:block != "target",HistoryConfirmed:block != "history",Merge:"42/1");
        Automation.Apply(ws,"FIN-1",merge,[],Sha);
        Assert.Single(b.Flow.Notices);
        var current = ws.Active().Single(x => x.Card.Id == t.Id);
        ws.Apply(new("card.ignore", b.Id, current.Column.Id, t.Id));
        Automation.Apply(ws,"FIN-1",merge,[],Sha);
        Assert.Empty(b.Flow.Notices);
        Assert.Empty(b.Flow.Closed);
    }

    [Fact]
    public void CyclesAndUnfinishedDependenciesBlockCompletion()
    {
        var ws = Create();
        var tasks = ws.Active().ToArray();
        ws.Apply(new("card.dependencies","fluxo","backlog",tasks[0].Card.Id,Dependencies:["FIN-2"]));
        ws.Boards[0].Flow.Rules = new(BlockDependencies:true);
        Assert.Throws<WorkspaceException>(() => ws.Apply(new("card.close","fluxo","backlog",tasks[0].Card.Id,Reason:"completed"),Sha));
        Assert.Throws<WorkspaceException>(() => ws.Apply(new("card.dependencies","fluxo","backlog",tasks[1].Card.Id,Dependencies:["FIN-1"])));
    }

    [Fact]
    public async Task ReopenFromGitPreservesOriginalCardAndRejectsReplayedMerge()
    {
        var dir = Directory.CreateTempSubdirectory();
        try
        {
            var codec = new WorkspaceFiles();
            var git = new LocalGitRepository(dir.FullName,codec);
            var initial = await git.ReadAsync(default);
            var workspace = codec.Read(initial.Files);
            var (board, column, task) = workspace.Active().First();
            var merge = new DevelopmentEvent("merged","ana",true,true,Checked:true,Target:"main",TargetAllowed:true,
                HistoryConfirmed:true,Merge:"42/7");
            Automation.Apply(workspace, task.Reference!, merge, [], initial.Revision);
            var changes = codec.Write(workspace,initial.Files);
            Assert.Contains($"quadros/{board.Id}/{column.Id}/{task.Id}.md",changes.Deletes);
            Assert.True(await git.TryCommitAsync(initial.Revision,"Encerrar",changes,default));
            var service = new WorkspaceService(git,codec);
            var closed = await service.LoadAsync(default);
            Assert.Equal("completed", Assert.Single(closed.Boards[0].Flow.Closed).Reason);
            await service.SaveAsync(new(closed.Revision,new("card.reopen",board.Id,Card:task.Id,Destination:"a-fazer")),default);
            var state = await git.ReadAsync(default);
            var restored = codec.Read(state.Files);
            Automation.Apply(restored,task.Reference!,merge,[],state.Revision);
            Assert.Equal(task.Reference, restored.Active().Single(x => x.Card.Id == task.Id).Card.Reference);
            Assert.True(codec.Write(restored,state.Files).Empty);
        }
        finally { dir.Delete(true); }
    }
}
