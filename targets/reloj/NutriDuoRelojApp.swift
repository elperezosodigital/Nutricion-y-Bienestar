import SwiftUI

@main
struct NutriDuoRelojApp: App {
  @StateObject private var salud = SaludReloj()

  var body: some Scene {
    WindowGroup {
      ContentView()
        .environmentObject(salud)
        .task { await salud.iniciar() }
    }
  }
}
