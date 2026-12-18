import SwiftUI

private let azul = Color(red: 0.30, green: 0.55, blue: 0.97)
private let rojo = Color(red: 0.94, green: 0.44, blue: 0.34)
private let amarillo = Color(red: 0.95, green: 0.79, blue: 0.30)
private let verde = Color(red: 0.36, green: 0.73, blue: 0.48)

struct ContentView: View {
  @EnvironmentObject var salud: SaludReloj
  @EnvironmentObject var entreno: EntrenoEnVivo

  var body: some View {
    if entreno.activo {
      EntrenoEnCurso()
    } else {
      inicio
    }
  }

  private var inicio: some View {
    TabView {
      NavigationStack { ElegirEntreno() }
      Resumen()
      AgregarRapido()
      Actividad()
      Ajustes()
      NavigationStack { AjustesEntreno() }
    }
    .tabViewStyle(.verticalPage)
    .onAppear { Task { await salud.actualizar() } }
  }
}

struct Resumen: View {
  @EnvironmentObject var salud: SaludReloj

  var body: some View {
    VStack(spacing: 6) {
      ZStack {
        Circle().stroke(Color.gray.opacity(0.3), lineWidth: 8)
        Circle()
          .trim(from: 0, to: min(salud.kcal / max(salud.meta, 1), 1))
          .stroke(azul, style: StrokeStyle(lineWidth: 8, lineCap: .round))
          .rotationEffect(.degrees(-90))
        VStack(spacing: 0) {
          Text("\(Int(salud.restantes))").font(.title2).bold()
          Text("Restantes").font(.caption2).foregroundStyle(.secondary)
        }
      }
      .frame(height: 100)
      HStack {
        Macro(letra: "P", valor: salud.proteina, color: rojo)
        Macro(letra: "G", valor: salud.grasa, color: amarillo)
        Macro(letra: "C", valor: salud.carbos, color: verde)
      }
      if salud.sinPermiso {
        Text("Activá Salud para NutriDúo en Ajustes del reloj.").font(.caption2).foregroundStyle(.secondary)
      }
    }
    .padding(.horizontal)
  }
}

struct Macro: View {
  let letra: String
  let valor: Double
  let color: Color

  var body: some View {
    VStack(spacing: 2) {
      Text("\(Int(valor)) g").font(.caption).bold()
      RoundedRectangle(cornerRadius: 2).fill(color).frame(height: 3)
      Text(letra).font(.caption2).foregroundStyle(.secondary)
    }
    .frame(maxWidth: .infinity)
  }
}

struct AgregarRapido: View {
  @EnvironmentObject var salud: SaludReloj
  @State private var kcal: Double = 200
  @State private var proteina: Double = 0
  @State private var guardado = false

  var body: some View {
    ScrollView {
      VStack(spacing: 8) {
        Text("Agregar rápido").font(.headline)
        Stepper(value: $kcal, in: 0...3000, step: 25) {
          Text("\(Int(kcal)) kcal").font(.title3).bold().foregroundStyle(azul)
        }
        Stepper(value: $proteina, in: 0...200, step: 5) {
          Text("\(Int(proteina)) g proteína").foregroundStyle(rojo)
        }
        Button(guardado ? "Agregado" : "Agregar") {
          Task {
            await salud.agregar(nombre: "Desde el reloj", kcal: kcal, proteina: proteina, grasa: 0, carbos: 0)
            guardado = true
            try? await Task.sleep(for: .seconds(1.5))
            guardado = false
          }
        }
        .tint(azul)
        .disabled(kcal <= 0)
        Text("Aparece en el Registro del iPhone al abrir NutriDúo.").font(.caption2).foregroundStyle(.secondary)
      }
    }
  }
}

struct Actividad: View {
  @EnvironmentObject var salud: SaludReloj

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      Text("Hoy").font(.headline)
      Label("\(Int(salud.pasos)) pasos", systemImage: "figure.walk")
      Label("\(Int(salud.kcalActivas)) kcal activas", systemImage: "flame")
      Label("\(Int(salud.kcal)) kcal comidas", systemImage: "fork.knife")
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(.horizontal)
  }
}

struct Ajustes: View {
  @EnvironmentObject var salud: SaludReloj

  var body: some View {
    VStack(spacing: 8) {
      Text("Meta diaria").font(.headline)
      Stepper(value: $salud.meta, in: 1000...5000, step: 10) {
        Text("\(Int(salud.meta)) kcal").font(.title3).bold()
      }
      Text("Usá la meta que te da el check-in del iPhone.").font(.caption2).foregroundStyle(.secondary)
    }
    .padding(.horizontal)
  }
}
