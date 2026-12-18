import AppIntents

/// Tipos de entreno que se pueden asignar al botón de Acción del Apple Watch Ultra.
enum EntrenoAccion: String, AppEnum {
  case pesas, correrAfuera, caminarAfuera, biciAfuera, piscina, hiit

  static var typeDisplayRepresentation: TypeDisplayRepresentation = "Entreno de NutriDúo"
  static var caseDisplayRepresentations: [EntrenoAccion: DisplayRepresentation] = [
    .pesas: DisplayRepresentation(title: "Pesas", image: .init(systemName: "dumbbell.fill")),
    .correrAfuera: DisplayRepresentation(title: "Correr afuera", image: .init(systemName: "figure.run")),
    .caminarAfuera: DisplayRepresentation(title: "Caminar afuera", image: .init(systemName: "figure.walk")),
    .biciAfuera: DisplayRepresentation(title: "Bici afuera", image: .init(systemName: "figure.outdoor.cycle")),
    .piscina: DisplayRepresentation(title: "Natación en piscina", image: .init(systemName: "figure.pool.swim")),
    .hiit: DisplayRepresentation(title: "HIIT", image: .init(systemName: "figure.highintensity.intervaltraining")),
  ]

  var tipo: TipoEntreno {
    switch self {
    case .pesas: .pesas
    case .correrAfuera: .correrAfuera
    case .caminarAfuera: .caminarAfuera
    case .biciAfuera: .biciAfuera
    case .piscina: .piscina
    case .hiit: .hiit
    }
  }
}

/// Con esto, en Ajustes › Botón de Acción se puede elegir Entreno › NutriDúo.
struct EmpezarEntrenoNutriDuo: StartWorkoutIntent {
  static var title: LocalizedStringResource = "Empezar entreno"
  static var suggestedWorkouts: [EmpezarEntrenoNutriDuo] = EntrenoAccion.allCases.map { EmpezarEntrenoNutriDuo(style: $0) }

  @Parameter(title: "Entreno")
  var workoutStyle: EntrenoAccion

  init() { workoutStyle = .pesas }
  init(style: EntrenoAccion) { workoutStyle = style }

  var displayRepresentation: DisplayRepresentation {
    EntrenoAccion.caseDisplayRepresentations[workoutStyle] ?? DisplayRepresentation(title: "Entreno")
  }

  static var openAppWhenRun: Bool { true }

  @MainActor
  func perform() async throws -> some IntentResult {
    await EntrenoEnVivo.compartido.empezar(workoutStyle.tipo)
    return .result()
  }
}
