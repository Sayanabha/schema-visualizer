namespace SchemaVisualizer.API.Models;

public class SchemaSnapshot
{
    public int Id { get; set; }
    public int ConnectionId { get; set; }
    public string Label { get; set; } = "";
    public string SchemaJson { get; set; } = ""; // serialized List<TableSchema>
    public DateTime CapturedAt { get; set; } = DateTime.UtcNow;
    public DbConnection? Connection { get; set; }
}