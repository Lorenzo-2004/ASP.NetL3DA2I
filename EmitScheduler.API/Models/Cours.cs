using System.ComponentModel.DataAnnotations;

namespace EmitScheduler.API.Models;

public class Cours 
{
    [Key]
    public int Id { get; set; }

    public string Intitule { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public int NiveauId { get; set; }
    public Niveau Niveau { get; set; } = null!;

    // Un seul professeur par cours
    public int? ProfesseurId { get; set; }
    public Professeur? Professeur { get; set; }

    public ICollection<ProfesseurCours> ProfesseurCours { get; set; } = new List<ProfesseurCours>();
    public ICollection<EmploiDuTemps> EmploisDuTemps { get; set; } = new List<EmploiDuTemps>();
}