namespace SchemaVisualizer.API.Models;

public class TableSchema
{
    public string TableName { get; set; } = "";
    public string Schema { get; set; } = "public";
    public List<ColumnSchema> Columns { get; set; } = new();
    public List<ForeignKeySchema> ForeignKeys { get; set; } = new();
}

public class ColumnSchema
{
    public string ColumnName { get; set; } = "";
    public string DataType { get; set; } = "";
    public bool IsNullable { get; set; }
    public bool IsPrimaryKey { get; set; }
    public bool IsForeignKey { get; set; }
    public string? DefaultValue { get; set; }
}

public class ForeignKeySchema
{
    public string ColumnName { get; set; } = "";
    public string ReferencedTable { get; set; } = "";
    public string ReferencedColumn { get; set; } = "";
}