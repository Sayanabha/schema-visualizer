using SchemaVisualizer.API.Models;

namespace SchemaVisualizer.API.Services;

public class SchemaDiffService
{
    public SchemaDiff Compare(List<TableSchema> before, List<TableSchema> after)
    {
        var diff = new SchemaDiff();

        var beforeTables = before.ToDictionary(t => t.TableName);
        var afterTables = after.ToDictionary(t => t.TableName);

        // Added tables
        foreach (var t in afterTables.Keys.Except(beforeTables.Keys))
            diff.AddedTables.Add(t);

        // Removed tables
        foreach (var t in beforeTables.Keys.Except(afterTables.Keys))
            diff.RemovedTables.Add(t);

        // Modified tables (column level diff)
        foreach (var tableName in beforeTables.Keys.Intersect(afterTables.Keys))
        {
            var beforeCols = beforeTables[tableName].Columns.ToDictionary(c => c.ColumnName);
            var afterCols = afterTables[tableName].Columns.ToDictionary(c => c.ColumnName);

            var added = afterCols.Keys.Except(beforeCols.Keys).ToList();
            var removed = beforeCols.Keys.Except(afterCols.Keys).ToList();

            var modified = new List<string>();
            foreach (var col in beforeCols.Keys.Intersect(afterCols.Keys))
            {
                var b = beforeCols[col];
                var a = afterCols[col];
                if (b.DataType != a.DataType || b.IsNullable != a.IsNullable || b.IsPrimaryKey != a.IsPrimaryKey)
                    modified.Add(col);
            }

            if (added.Any() || removed.Any() || modified.Any())
                diff.ModifiedTables.Add(new TableDiff
                {
                    TableName = tableName,
                    AddedColumns = added,
                    RemovedColumns = removed,
                    ModifiedColumns = modified
                });
        }

        return diff;
    }
}

public class SchemaDiff
{
    public List<string> AddedTables { get; set; } = new();
    public List<string> RemovedTables { get; set; } = new();
    public List<TableDiff> ModifiedTables { get; set; } = new();
}

public class TableDiff
{
    public string TableName { get; set; } = "";
    public List<string> AddedColumns { get; set; } = new();
    public List<string> RemovedColumns { get; set; } = new();
    public List<string> ModifiedColumns { get; set; } = new();
}