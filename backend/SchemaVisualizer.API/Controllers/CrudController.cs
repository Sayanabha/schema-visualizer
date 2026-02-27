using Microsoft.AspNetCore.Mvc;
using Npgsql;
using SchemaVisualizer.API.Data;

namespace SchemaVisualizer.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CrudController : ControllerBase
{
    private readonly AppDbContext _db;
    public CrudController(AppDbContext db) => _db = db;

    private async Task<NpgsqlConnection> GetConnection(int connectionId)
    {
        var conn = await _db.Connections.FindAsync(connectionId);
        if (conn == null) throw new Exception("Connection not found");
        var npgsql = new NpgsqlConnection(conn.ConnectionString);
        await npgsql.OpenAsync();
        return npgsql;
    }

    // ─── TABLE OPERATIONS ───────────────────────────────────────

    [HttpPost("{connectionId}/table/create")]
    public async Task<IActionResult> CreateTable(int connectionId, [FromBody] CreateTableRequest req)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var columnDefs = req.Columns.Select(c =>
            {
                var def = $"\"{c.ColumnName}\" {c.DataType}";
                if (c.IsPrimaryKey) def += " PRIMARY KEY";
                if (!c.IsNullable && !c.IsPrimaryKey) def += " NOT NULL";
                if (!string.IsNullOrEmpty(c.DefaultValue)) def += $" DEFAULT {c.DefaultValue}";
                return def;
            });
            var sql = $"CREATE TABLE \"{req.TableName}\" ({string.Join(", ", columnDefs)})";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Table '{req.TableName}' created successfully" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpDelete("{connectionId}/table/{tableName}")]
    public async Task<IActionResult> DropTable(int connectionId, string tableName)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var sql = $"DROP TABLE IF EXISTS \"{tableName}\" CASCADE";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Table '{tableName}' dropped" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("{connectionId}/table/{tableName}/rename")]
    public async Task<IActionResult> RenameTable(int connectionId, string tableName, [FromBody] RenameRequest req)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var sql = $"ALTER TABLE \"{tableName}\" RENAME TO \"{req.NewName}\"";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Table renamed to '{req.NewName}'" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    // ─── COLUMN OPERATIONS ──────────────────────────────────────

    [HttpPost("{connectionId}/table/{tableName}/column/add")]
    public async Task<IActionResult> AddColumn(int connectionId, string tableName, [FromBody] ColumnDefinition col)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var def = $"\"{col.ColumnName}\" {col.DataType}";
            if (!col.IsNullable) def += " NOT NULL";
            if (!string.IsNullOrEmpty(col.DefaultValue)) def += $" DEFAULT {col.DefaultValue}";
            var sql = $"ALTER TABLE \"{tableName}\" ADD COLUMN {def}";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Column '{col.ColumnName}' added to '{tableName}'" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpDelete("{connectionId}/table/{tableName}/column/{columnName}")]
    public async Task<IActionResult> DropColumn(int connectionId, string tableName, string columnName)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var sql = $"ALTER TABLE \"{tableName}\" DROP COLUMN IF EXISTS \"{columnName}\" CASCADE";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Column '{columnName}' dropped from '{tableName}'" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("{connectionId}/table/{tableName}/column/{columnName}/rename")]
    public async Task<IActionResult> RenameColumn(int connectionId, string tableName, string columnName, [FromBody] RenameRequest req)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var sql = $"ALTER TABLE \"{tableName}\" RENAME COLUMN \"{columnName}\" TO \"{req.NewName}\"";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Column renamed to '{req.NewName}'" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("{connectionId}/table/{tableName}/column/{columnName}/type")]
    public async Task<IActionResult> ChangeColumnType(int connectionId, string tableName, string columnName, [FromBody] ChangeTypeRequest req)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var sql = $"ALTER TABLE \"{tableName}\" ALTER COLUMN \"{columnName}\" TYPE {req.NewType} USING \"{columnName}\"::{req.NewType}";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Column '{columnName}' type changed to '{req.NewType}'" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("{connectionId}/table/{tableName}/column/{columnName}/nullable")]
    public async Task<IActionResult> SetNullable(int connectionId, string tableName, string columnName, [FromBody] SetNullableRequest req)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var action = req.IsNullable ? "DROP NOT NULL" : "SET NOT NULL";
            var sql = $"ALTER TABLE \"{tableName}\" ALTER COLUMN \"{columnName}\" {action}";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = "Nullability updated" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    // ─── FOREIGN KEY OPERATIONS ─────────────────────────────────

    [HttpPost("{connectionId}/table/{tableName}/foreignkey/add")]
    public async Task<IActionResult> AddForeignKey(int connectionId, string tableName, [FromBody] AddForeignKeyRequest req)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var constraintName = $"fk_{tableName}_{req.ColumnName}_{req.ReferencedTable}";
            var sql = $"ALTER TABLE \"{tableName}\" ADD CONSTRAINT \"{constraintName}\" FOREIGN KEY (\"{req.ColumnName}\") REFERENCES \"{req.ReferencedTable}\" (\"{req.ReferencedColumn}\")";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Foreign key added on '{req.ColumnName}'" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpDelete("{connectionId}/table/{tableName}/foreignkey/{constraintName}")]
    public async Task<IActionResult> DropForeignKey(int connectionId, string tableName, string constraintName)
    {
        try
        {
            await using var conn = await GetConnection(connectionId);
            var sql = $"ALTER TABLE \"{tableName}\" DROP CONSTRAINT IF EXISTS \"{constraintName}\"";
            await using var cmd = new NpgsqlCommand(sql, conn);
            await cmd.ExecuteNonQueryAsync();
            return Ok(new { message = $"Foreign key '{constraintName}' dropped" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}

// ─── REQUEST MODELS ─────────────────────────────────────────────

public class CreateTableRequest
{
    public string TableName { get; set; } = "";
    public List<ColumnDefinition> Columns { get; set; } = new();
}

public class ColumnDefinition
{
    public string ColumnName { get; set; } = "";
    public string DataType { get; set; } = "TEXT";
    public bool IsNullable { get; set; } = true;
    public bool IsPrimaryKey { get; set; } = false;
    public string? DefaultValue { get; set; }
}

public class RenameRequest
{
    public string NewName { get; set; } = "";
}

public class ChangeTypeRequest
{
    public string NewType { get; set; } = "";
}

public class SetNullableRequest
{
    public bool IsNullable { get; set; }
}

public class AddForeignKeyRequest
{
    public string ColumnName { get; set; } = "";
    public string ReferencedTable { get; set; } = "";
    public string ReferencedColumn { get; set; } = "";
}