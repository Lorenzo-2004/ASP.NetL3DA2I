using EmitScheduler.API.Data;
using EmitScheduler.API.DTOs;
using EmitScheduler.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

namespace EmitScheduler.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProfesseursController : ControllerBase
{
    private readonly AppDbContext _db;
    public ProfesseursController(AppDbContext db) => _db = db;

    [HttpGet]
    [Authorize(Roles = "Admin,Professeur,Etudiant")]
    public async Task<ActionResult<IEnumerable<ProfesseurDto>>> GetAll()
    {
        var profs = await _db.Professeurs
            .Include(p => p.ProfesseurMentions).ThenInclude(pm => pm.Mention)
            .Include(p => p.ProfesseurCours).ThenInclude(pc => pc.Cours)
            .OrderBy(p => p.Nom).ToListAsync();
        return Ok(profs.Select(Map));
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin,Professeur,Etudiant")]
    public async Task<ActionResult<ProfesseurDto>> GetById(int id)
    {
        var p = await _db.Professeurs
            .Include(p => p.ProfesseurMentions).ThenInclude(pm => pm.Mention)
            .Include(p => p.ProfesseurCours).ThenInclude(pc => pc.Cours)
            .FirstOrDefaultAsync(p => p.Id == id);
        if (p is null) return NotFound($"Professeur {id} introuvable.");
        return Ok(Map(p));
    }

    // POST api/professeurs
    // Crée le Professeur ET son compte de connexion (User) avec un mot de passe généré
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult> Create(CreateProfesseurDto dto)
    {
        if (await _db.Users.AnyAsync(u => u.Email == dto.Email))
            return BadRequest($"Un compte existe déjà avec l'email {dto.Email}.");

        var prof = new Professeur { Nom = dto.Nom, Prenom = dto.Prenom, Email = dto.Email };

        foreach (var mId in dto.MentionIds.Distinct())
        {
            if (!await _db.Mentions.AnyAsync(m => m.Id == mId))
                return BadRequest($"Mention {mId} introuvable.");
            prof.ProfesseurMentions.Add(new ProfesseurMention { MentionId = mId, Professeur = prof });
        }

        foreach (var cId in dto.CoursIds.Distinct())
        {
            if (!await _db.Cours.AnyAsync(c => c.Id == cId))
                return BadRequest($"Cours {cId} introuvable.");
            prof.ProfesseurCours.Add(new ProfesseurCours { CoursId = cId, Professeur = prof });
        }

        _db.Professeurs.Add(prof);
        await _db.SaveChangesAsync(); // prof.Id est généré ici

        var motDePasseTemporaire = GenerateTemporaryPassword();

        var user = new User
        {
            Email = dto.Email,
            PasswordHash = HashPassword(motDePasseTemporaire),
            FirstName = dto.Prenom,
            LastName = dto.Nom,
            Role = "Professeur",
            ProfesseurId = prof.Id,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var profComplet = await _db.Professeurs
            .Include(p => p.ProfesseurMentions).ThenInclude(pm => pm.Mention)
            .Include(p => p.ProfesseurCours).ThenInclude(pc => pc.Cours)
            .FirstAsync(p => p.Id == prof.Id);

        return Ok(new
        {
            professeur = Map(profComplet),
            motDePasseTemporaire // ⚠️ Affiché une seule fois, à transmettre au prof
        });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, CreateProfesseurDto dto)
    {
        var prof = await _db.Professeurs
            .Include(p => p.ProfesseurMentions)
            .Include(p => p.ProfesseurCours)
            .FirstOrDefaultAsync(p => p.Id == id);
        if (prof is null) return NotFound();

        // Si l'email change, on garde le User synchronisé
        if (prof.Email != dto.Email)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.ProfesseurId == id);
            if (user != null) user.Email = dto.Email;
        }

        prof.Nom = dto.Nom;
        prof.Prenom = dto.Prenom;
        prof.Email = dto.Email;

        _db.ProfesseurMentions.RemoveRange(prof.ProfesseurMentions);
        foreach (var mId in dto.MentionIds.Distinct())
            prof.ProfesseurMentions.Add(new ProfesseurMention { ProfesseurId = id, MentionId = mId });

        _db.ProfesseurCours.RemoveRange(prof.ProfesseurCours);
        foreach (var cId in dto.CoursIds.Distinct())
            prof.ProfesseurCours.Add(new ProfesseurCours { ProfesseurId = id, CoursId = cId });

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var p = await _db.Professeurs.FindAsync(id);
        if (p is null) return NotFound();

        // On supprime aussi le compte de connexion lié
        var user = await _db.Users.FirstOrDefaultAsync(u => u.ProfesseurId == id);
        if (user != null) _db.Users.Remove(user);

        _db.Professeurs.Remove(p);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // POST api/professeurs/{id}/reset-password
    // Pratique si le prof a perdu son mot de passe temporaire
    [HttpPost("{id:int}/reset-password")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult> ResetPassword(int id)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.ProfesseurId == id);
        if (user is null) return NotFound("Aucun compte lié à ce professeur.");

        var nouveauMotDePasse = GenerateTemporaryPassword();
        user.PasswordHash = HashPassword(nouveauMotDePasse);
        await _db.SaveChangesAsync();

        return Ok(new { motDePasseTemporaire = nouveauMotDePasse });
    }
    [HttpGet("moi")]
[Authorize(Roles = "Professeur")]
public async Task<ActionResult<ProfesseurDto>> GetMoi()
{
    var email = User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value;
    if (string.IsNullOrEmpty(email)) return Unauthorized();

    var p = await _db.Professeurs
        .Include(p => p.ProfesseurMentions).ThenInclude(pm => pm.Mention)
        .Include(p => p.ProfesseurCours).ThenInclude(pc => pc.Cours)
        .FirstOrDefaultAsync(p => p.Email == email);

    if (p is null) return NotFound("Professeur introuvable.");

    return Ok(Map(p));
}

    private static ProfesseurDto Map(Professeur p) => new(
        p.Id, p.Nom, p.Prenom, p.Email,
        p.ProfesseurMentions.Select(pm => pm.Mention.Code).ToList(),
        p.ProfesseurCours.Select(pc => pc.Cours.Intitule).ToList()
    );

    // ==================== HELPERS ====================

    private static string GenerateTemporaryPassword()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
        var bytes = RandomNumberGenerator.GetBytes(10);
        var sb = new StringBuilder();
        foreach (var b in bytes)
            sb.Append(chars[b % chars.Length]);
        return sb.ToString();
    }

    // Même algorithme que AuthController pour rester compatible avec le login existant
    private static string HashPassword(string password)
    {
        using var sha256 = SHA256.Create();
        var hashedBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(password));
        return Convert.ToBase64String(hashedBytes);
    }
}