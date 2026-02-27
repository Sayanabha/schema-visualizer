using Microsoft.EntityFrameworkCore;
using SchemaVisualizer.API.Models;

namespace SchemaVisualizer.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<DbConnection> Connections => Set<DbConnection>();
    public DbSet<SchemaSnapshot> Snapshots => Set<SchemaSnapshot>();
}