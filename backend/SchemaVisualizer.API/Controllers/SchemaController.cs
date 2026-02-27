using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Newtonsoft.Json;
using SchemaVisualizer.API.Data;
using SchemaVisualizer.API.Models;
using SchemaVisualizer.API.Services;

namespace SchemaVisualizer.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SchemaController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly SchemaDiffService _diffService;

    public SchemaController(AppDbContext db, SchemaDiffService diffService)
    {
        _db = db;
        _diffService = diffService;
    }

    [HttpGet("{connectionId}/extract")]
public async Task<IActionResult> Extract(int connectionId)
{
    var conn = await _db.Connections.FindAsync(connectionId);
    if (conn == null) return NotFound("Connection not found");

    try
    {
        ISchemaExtractorService extractor = conn.Type.ToLower() switch
        {
            "postgres" => new PostgresSchemaExtractor(),
            "sqlserver" => new SqlServerSchemaExtractor(),
            _ => throw new Exception("Unsupported DB type")
        };

        var schema = await extractor.ExtractSchemaAsync(conn.ConnectionString);
        return Ok(schema);
    }
    catch (Exception ex)
    {
        return BadRequest(new { error = ex.Message, inner = ex.InnerException?.Message });
    }
}


    [HttpPost("{connectionId}/snapshot")]
    public async Task<IActionResult> SaveSnapshot(int connectionId, [FromBody] SaveSnapshotRequest req)
    {
        var conn = await _db.Connections.FindAsync(connectionId);
        if (conn == null) return NotFound();

        ISchemaExtractorService extractor = conn.Type.ToLower() switch
        {
            "postgres" => new PostgresSchemaExtractor(),
            "sqlserver" => new SqlServerSchemaExtractor(),
            _ => throw new Exception("Unsupported DB type")
        };

        var schema = await extractor.ExtractSchemaAsync(conn.ConnectionString);

        var snapshot = new SchemaSnapshot
        {
            ConnectionId = connectionId,
            Label = req.Label,
            SchemaJson = JsonConvert.SerializeObject(schema),
            CapturedAt = DateTime.UtcNow
        };

        _db.Snapshots.Add(snapshot);
        await _db.SaveChangesAsync();
        return Ok(snapshot);
    }

    [HttpGet("diff/{snapshotAId}/{snapshotBId}")]
    public async Task<IActionResult> Diff(int snapshotAId, int snapshotBId)
    {
        var a = await _db.Snapshots.FindAsync(snapshotAId);
        var b = await _db.Snapshots.FindAsync(snapshotBId);

        if (a == null || b == null) return NotFound();

        var schemaA = JsonConvert.DeserializeObject<List<TableSchema>>(a.SchemaJson)!;
        var schemaB = JsonConvert.DeserializeObject<List<TableSchema>>(b.SchemaJson)!;

        var diff = _diffService.Compare(schemaA, schemaB);
        return Ok(diff);
    }
}

public class SaveSnapshotRequest
{
    public string Label { get; set; } = "";
}