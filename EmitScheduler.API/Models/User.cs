using System.ComponentModel.DataAnnotations;

namespace EmitScheduler.API.Models;

public class User
{
    [Key]
    public int Id { get; set; }
    
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    
    [Required]
    public string PasswordHash { get; set; } = string.Empty;
    
    public string Role { get; set; } = "Etudiant";
    
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;

    public string? NumeroEtudiant { get; set; }
    public string? Specialite { get; set; }
    public string? MotDePasseTemporaireVisible { get; set; }
    
    public int? ProfesseurId { get; set; }
    public Professeur? Professeur { get; set; }
    
    public int? EtudiantId { get; set; }
    public Etudiant? Etudiant { get; set; }
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastLoginAt { get; set; }
    public bool IsActive { get; set; } = true;
}