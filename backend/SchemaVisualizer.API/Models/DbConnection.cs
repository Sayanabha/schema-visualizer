using System.ComponentModel.DataAnnotations;

namespace SchemaVisualizer.API.Models;

public class DbConnection
{
    public int Id { get; set; }
    [Required] public string Name { get; set; } = "";
    [Required] public string Type { get; set; } = ""; // "postgres" or "sqlserver"
    [Required] public string ConnectionString { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}