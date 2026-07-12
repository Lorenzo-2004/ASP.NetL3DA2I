using EmitScheduler.API.Data;
using EmitScheduler.API.DTOs;
using EmitScheduler.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EmitScheduler.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CoursController : ControllerBase
{
    private readonly AppDbContext _db;
    public CoursController(AppDbContext db) => _db = db;

    // --- PARTIE EMPLOI DU TEMPS (inchangée) ---
    [HttpGet]
[Authorize(Roles = "Admin,Professeur,Etudiant")]
public async Task<ActionResult<IEnumerable<EmploiDuTempsDto>>> GetAll() =>
    Ok(await _db.EmploisDuTemps
        .Include(e => e.Cours)
        .Include(e => e.Professeur)
        .Include(e => e.Salle)
        .Select(e => new EmploiDuTempsDto(
            e.Id,
            e.Niveau.Mention.Code, // 🔧 Code au lieu de Nom
            e.Niveau.Label,
            e.Cours.Intitule,
            e.Professeur.Nom + " " + e.Professeur.Prenom,
            e.Salle.Nom,
            e.Jour.ToString(),
            e.HeureDebut.ToString(),
            e.HeureFin.ToString(),
            e.Statut.ToString()
        ))
        .ToListAsync());
    // --- PARTIE GESTION DES COURS ---
    [HttpGet("definitions")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<CoursDto>>> GetAllDefinitions()
    {
        var cours = await _db.Cours
            .Include(c => c.Professeur)
            .Include(c => c.Niveau)
            .Select(c => new CoursDto(
                c.Id,
                c.Intitule,
                c.Description,
                c.NiveauId,
                c.Niveau.Label,
                c.ProfesseurId,
                c.Professeur != null ? c.Professeur.Nom + " " + c.Professeur.Prenom : null
            ))
            .ToListAsync();

        return Ok(cours);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] CreateCoursDto dto)
    {
        if (dto.ProfesseurId.HasValue && !await _db.Professeurs.AnyAsync(p => p.Id == dto.ProfesseurId))
            return BadRequest($"Professeur {dto.ProfesseurId} introuvable.");

        var cours = new Cours
        {
            Intitule = dto.Intitule,
            Description = dto.Description ?? string.Empty,
            NiveauId = dto.NiveauId,
            ProfesseurId = dto.ProfesseurId
        };

        _db.Cours.Add(cours);
        await _db.SaveChangesAsync();

        return Ok(new { id = cours.Id });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var cours = await _db.Cours.FirstOrDefaultAsync(c => c.Id == id);
        if (cours == null) return NotFound();

        var utiliseDansEdt = await _db.EmploisDuTemps.AnyAsync(e => e.CoursId == id);
        if (utiliseDansEdt)
            return Conflict("Ce cours est utilisé dans l'emploi du temps. Retirez d'abord les créneaux concernés avant de le supprimer.");

        _db.Cours.Remove(cours);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, [FromBody] CreateCoursDto dto)
    {
        var cours = await _db.Cours.FirstOrDefaultAsync(c => c.Id == id);
        if (cours == null) return NotFound();

        if (dto.ProfesseurId.HasValue && !await _db.Professeurs.AnyAsync(p => p.Id == dto.ProfesseurId))
            return BadRequest($"Professeur {dto.ProfesseurId} introuvable.");

        cours.Intitule = dto.Intitule;
        cours.Description = dto.Description ?? string.Empty;
        cours.NiveauId = dto.NiveauId;
        cours.ProfesseurId = dto.ProfesseurId;

        await _db.SaveChangesAsync();
        return Ok();
    }
}