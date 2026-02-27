using Npgsql;
using SchemaVisualizer.API.Models;

namespace SchemaVisualizer.API.Services;

public class PostgresSchemaExtractor : ISchemaExtractorService
{
    public async Task<List<TableSchema>> ExtractSchemaAsync(string connectionString)
    {
        var tables = new Dictionary<string, TableSchema>();

        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync();

        // Get columns
        var columnSql = @"
            SELECT c.table_name, c.column_name, c.data_type,
                   c.is_nullable, c.column_default,
                   CASE WHEN pk.column_name IS NOT NULL THEN true ELSE false END as is_pk
            FROM information_schema.columns c
            LEFT JOIN (
                SELECT ku.table_name, ku.column_name
                FROM information_schema.table_constraints tc
                JOIN information_schema.key_column_usage ku
                  ON tc.constraint_name = ku.constraint_name
                WHERE tc.constraint_type = 'PRIMARY KEY'
            ) pk ON c.table_name = pk.table_name AND c.column_name = pk.column_name
            WHERE c.table_schema = 'public'
            ORDER BY c.table_name, c.ordinal_position";

        await using var cmd = new NpgsqlCommand(columnSql, conn);
        await using var reader = await cmd.ExecuteReaderAsync();

        while (await reader.ReadAsync())
        {
            var tableName = reader.GetString(0);
            if (!tables.ContainsKey(tableName))
                tables[tableName] = new TableSchema { TableName = tableName };

            tables[tableName].Columns.Add(new ColumnSchema
            {
                ColumnName = reader.GetString(1),
                DataType = reader.GetString(2),
                IsNullable = reader.GetString(3) == "YES",
                DefaultValue = reader.IsDBNull(4) ? null : reader.GetString(4),
                IsPrimaryKey = reader.GetBoolean(5)
            });
        }
        await reader.CloseAsync();

        // Get foreign keys
        var fkSql = @"
            SELECT
                kcu.table_name, kcu.column_name,
                ccu.table_name AS foreign_table,
                ccu.column_name AS foreign_column
            FROM information_schema.table_constraints AS tc
            JOIN information_schema.key_column_usage AS kcu
              ON tc.constraint_name = kcu.constraint_name
            JOIN information_schema.constraint_column_usage AS ccu
              ON ccu.constraint_name = tc.constraint_name
            WHERE tc.constraint_type = 'FOREIGN KEY'";

        await using var fkCmd = new NpgsqlCommand(fkSql, conn);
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