using Microsoft.Data.SqlClient;
using SchemaVisualizer.API.Models;

namespace SchemaVisualizer.API.Services;

public class SqlServerSchemaExtractor : ISchemaExtractorService
{
    public async Task<List<TableSchema>> ExtractSchemaAsync(string connectionString)
    {
        var tables = new Dictionary<string, TableSchema>();

        await using var conn = new SqlConnection(connectionString);
        await conn.OpenAsync();

        var columnSql = @"
            SELECT t.name as table_name, c.name as col_name,
                   tp.name as data_type, c.is_nullable,
                   CASE WHEN pk.column_id IS NOT NULL THEN 1 ELSE 0 END as is_pk
            FROM sys.tables t
            JOIN sys.columns c ON t.object_id = c.object_id
            JOIN sys.types tp ON c.user_type_id = tp.user_type_id
            LEFT JOIN (
                SELECT ic.object_id, ic.column_id
                FROM sys.indexes i
                JOIN sys.index_columns ic ON i.object_id = ic.object_id AND i.index_id = ic.index_id
                WHERE i.is_primary_key = 1
            ) pk ON c.object_id = pk.object_id AND c.column_id = pk.column_id
            ORDER BY t.name, c.column_id";

        await using var cmd = new SqlCommand(columnSql, conn);
        await using var reader = await cmd.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            var tableName = reader.GetString(0);
            if (!tables.ContainsKey(tableName))
                tables[tableName] = new TableSchema { TableName = tableName, Schema = "dbo" };

            tables[tableName].Columns.Add(new ColumnSchema
            {
                ColumnName = reader.GetString(1),
                DataType = reader.GetString(2),
                IsNullable = reader.GetBoolean(3),
                IsPrimaryKey = reader.GetInt32(4) == 1
            });
        }
        await reader.CloseAsync();

        var fkSql = @"
            SELECT
                tp.name as parent_table, cp.name as parent_col,
                tr.name as ref_table, cr.name as ref_col
            FROM sys.foreign_keys fk
            JOIN sys.foreign_key_columns fkc ON fk.object_id = fkc.constraint_object_id
            JOIN sys.tables tp ON fkc.parent_object_id = tp.object_id
            JOIN sys.columns cp ON fkc.parent_object_id = cp.object_id AND fkc.parent_column_id = cp.column_id
            JOIN sys.tables tr ON fkc.referenced_object_id = tr.object_id
            JOIN sys.columns cr ON fkc.referenced_object_id = cr.object_id AND fkc.referenced_column_id = cr.column_id";

        await using var fkCmd = new SqlCommand(fkSql, conn);
        await using var fkReader = await fkCmd.ExecuteReaderAsync();

        while (await fkReader.ReadAsync())
        {
            var tableName = fkReader.GetString(0);
            if (tables.ContainsKey(tableName))
            {
                var colName = fkReader.GetString(1);
                var col = tables[tableName].Columns.FirstOrDefault(c => c.ColumnName == colName);
                if (col != null) col.IsForeignKey = true;

                tables[tableName].ForeignKeys.Add(new ForeignKeySchema
                {
                    ColumnName = colName,
                    ReferencedTable = fkReader.GetString(2),
                    ReferencedColumn = fkReader.GetString(3)
                });
            }
        }

        return tables.Values.ToList();
    }
}