using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TeamGondal.Api.Migrations.Postgres
{
    /// <inheritdoc />
    public partial class HeroClipHidden : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Hidden",
                table: "HeroClips",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Hidden",
                table: "HeroClips");
        }
    }
}
