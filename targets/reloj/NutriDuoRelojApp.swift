import SwiftUI

@main
struct NutriDuoRelojApp: App {
  @StateObject private var salud = SaludReloj()
  @StateObject private var entreno = EntrenoEnVivo.compartido

  var body: some Scene {
    WindowGroup {
      ContentView()
        .environmentObject(salud)
        .environmentObject(entreno)
        .task { await salud.iniciar() }
    }
  }
}
