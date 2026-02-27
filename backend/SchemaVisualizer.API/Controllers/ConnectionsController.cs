using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SchemaVisualizer.API.Data;
using SchemaVisualizer.API.Models;

namespace SchemaVisualizer.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ConnectionsController : ControllerBase
{
    private readonly AppDbContext _db;
    public ConnectionsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll() =>
        Ok(await _db.Connections.ToListAsync());

    [HttpPost]
    public async Task<IActionResult> Create(DbConnection conn)
    {
        _db.Connections.Add(conn);
        await _db.SaveChangesAsync();
        return Ok(conn);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var conn = await _db.Connections.FindAsync(id);
        if (conn == null) return NotFound();
        _db.Connections.Remove(conn);
        await _db.SaveChangesAsync();
        return Ok();
    }
}