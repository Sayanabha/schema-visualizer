using SchemaVisualizer.API.Models;

namespace SchemaVisualizer.API.Services;

public interface ISchemaExtractorService
{
    Task<List<TableSchema>> ExtractSchemaAsync(string connectionString);
}