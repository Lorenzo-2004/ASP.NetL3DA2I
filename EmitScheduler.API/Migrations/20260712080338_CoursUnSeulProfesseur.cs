using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EmitScheduler.API.Migrations
{
    /// <inheritdoc />
    public partial class CoursUnSeulProfesseur : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ProfesseurId",
                table: "Cours",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Cours_ProfesseurId",
                table: "Cours",
                column: "ProfesseurId");

            migrationBuilder.AddForeignKey(
                name: "FK_Cours_Professeurs_ProfesseurId",
                table: "Cours",
                column: "ProfesseurId",
                principalTable: "Professeurs",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Cours_Professeurs_ProfesseurId",
                table: "Cours");

            migrationBuilder.DropIndex(
                name: "IX_Cours_ProfesseurId",
                table: "Cours");

            migrationBuilder.DropColumn(
                name: "ProfesseurId",
                table: "Cours");
        }
    }
}
