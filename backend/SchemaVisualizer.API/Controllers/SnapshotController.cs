using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Newtonsoft.Json;
using SchemaVisualizer.API.Data;
using SchemaVisualizer.API.Models;

namespace SchemaVisualizer.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SnapshotController : ControllerBase
{
    private readonly AppDbContext _db;
    public SnapshotController(AppDbContext db) => _db = db;

    [HttpGet("{connectionId}")]
    public async Task<IActionResult> GetByConnection(int connectionId) =>
        Ok(await _db.Snapshots
            .Where(s => s.ConnectionId == connectionId)
            .OrderByDescending(s => s.CapturedAt)
            .ToListAsync());

    [HttpGet("{id}/schema")]
    public async Task<IActionResult> GetSchema(int id)
    {
        var snap = await _db.Snapshots.FindAsync(id);
        if (snap == null) return NotFound();
        var schema = JsonConvert.DeserializeObject<List<TableSchema>>(snap.SchemaJson);
        return Ok(schema);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var snap = await _db.Snapshots.FindAsync(id);
        if (snap == null) return NotFound();
        _db.Snapshots.Remove(snap);
        await _db.SaveChangesAsync();
        return Ok();
    }
}