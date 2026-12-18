import SwiftUI

private let verde = Color(red: 0.36, green: 0.73, blue: 0.48)
private let rojo = Color(red: 0.95, green: 0.33, blue: 0.36)
private let coloresZona: [Color] = [.gray, .blue, .green, .yellow, .orange, .red]

func reloj(_ s: TimeInterval) -> String {
  let t = Int(s), h = t / 3600, m = (t % 3600) / 60, x = t % 60
  return h > 0 ? String(format: "%d:%02d:%02d", h, m, x) : String(format: "%02d:%02d", m, x)
}

/// Lista de entrenos para empezar: favoritos arriba y todas las actividades abajo.
struct ElegirEntreno: View {
  @EnvironmentObject var entreno: EntrenoEnVivo

  var body: some View {
    List {
      if let r = entreno.resumen {
        Text(r).font(.footnote).foregroundStyle(verde)
      }
      Section("Favoritos") {
        ForEach(TipoEntreno.favoritos) { t in
          Button {
            Task { await entreno.empezar(t) }
          } label: {
            Label(t.nombre, systemImage: t.icono)
          }
        }
      }
      Section("Todas las actividades") {
        ForEach(TODAS_LAS_ACTIVIDADES) { a in
          NavigationLink {
            ElegirLugar(info: a)
          } label: {
            Label(a.nombre, systemImage: a.icono)
          }
        }
      }
    }
    .navigationTitle("Entrenar")
  }
}

/// Adentro o afuera (afuera usa GPS).
struct ElegirLugar: View {
  @EnvironmentObject var entreno: EntrenoEnVivo
  let info: ActividadInfo

  var body: some View {
    List {
      Button { Task { await entreno.empezar(TipoEntreno(info, afuera: true)) } } label: { Label("Afuera (GPS)", systemImage: "location.fill") }
      Button { Task { await entreno.empezar(TipoEntreno(info, afuera: false)) } } label: { Label("Adentro", systemImage: "house.fill") }
    }
    .navigationTitle(info.nombre)
  }
}

/// Pantallas mientras el entreno está en curso.
struct EntrenoEnCurso: View {
  @EnvironmentObject var entreno: EntrenoEnVivo

  var body: some View {
    TabView {
      Controles()
      Metricas()
      if entreno.tipo?.esCarrera == true { MetricasCarrera() }
      ZonasView()
    }
    .tabViewStyle(.page)
  }
}

struct Metricas: View {
  @EnvironmentObject var entreno: EntrenoEnVivo

  var body: some View {
    TimelineView(.periodic(from: .now, by: 1)) { _ in
      VStack(alignment: .leading, spacing: 2) {
        Text(reloj(entreno.segundos)).font(.system(size: 34, weight: .semibold, design: .rounded)).foregroundStyle(.yellow)
        HStack {
          Image(systemName: "heart.fill").foregroundStyle(coloresZona[min(entreno.zona, 5)])
          Text("\(Int(entreno.pulso)) lpm").font(.title3.monospacedDigit())
          if entreno.zona > 0 { Text("Z\(entreno.zona)").font(.caption).foregroundStyle(coloresZona[min(entreno.zona, 5)]) }
        }
        Text("\(Int(entreno.kcal)) kcal activas").font(.title3.monospacedDigit())
        if entreno.tipo?.conDistancia == true {
          Text(entreno.tipo?.esNatacion == true ? "\(Int(entreno.distanciaM)) m" : String(format: "%.2f km", entreno.distanciaM / 1000))
            .font(.title3.monospacedDigit())
          if let r = entreno.ritmo {
            Text("\(reloj(r)) \(entreno.tipo?.esNatacion == true ? "/100 m" : "/km")").font(.caption).foregroundStyle(.secondary)
          }
        }
        if entreno.tipo?.esNatacion == true {
          Text("\(entreno.largos) largos · \(Int(entreno.brazadas)) brazadas").font(.caption)
        }
        if entreno.tipo?.afuera == true, let alt = entreno.altitudM {
          Text("Altitud \(Int(alt)) m · ↑ \(Int(entreno.desnivelM)) m").font(.caption).foregroundStyle(.secondary)
        }
        if entreno.tipo?.conSeries == true {
          Text("\(entreno.series) series").font(.title3).foregroundStyle(verde)
        }
        if entreno.tipo?.conSeries != true && entreno.vueltas > 0 {
          Text("\(entreno.vueltas) vueltas").font(.title3).foregroundStyle(verde)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    }
  }
}

struct MetricasCarrera: View {
  @EnvironmentObject var entreno: EntrenoEnVivo

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text("Carrera").font(.headline)
      Label("\(Int(entreno.potencia)) W", systemImage: "bolt.fill")
      Label(String(format: "%.2f m zancada", entreno.zancadaM), systemImage: "ruler")
      Label(String(format: "%.1f cm oscilación", entreno.oscilacionCm), systemImage: "arrow.up.and.down")
      Label("\(Int(entreno.contactoMs)) ms contacto", systemImage: "shoeprints.fill")
    }
    .font(.footnote)
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

struct ZonasView: View {
  @EnvironmentObject var entreno: EntrenoEnVivo

  var body: some View {
    VStack(alignment: .leading, spacing: 3) {
      Text("Zonas de pulso").font(.headline)
      ForEach(1...5, id: \.self) { z in
        let desde = Int(entreno.zonas.limites[z - 1])
        let hasta = z < 5 ? Int(entreno.zonas.limites[z]) - 1 : Int(entreno.zonas.maximo)
        HStack {
          Circle().fill(coloresZona[z]).frame(width: 8, height: 8)
          Text("Z\(z)  \(desde)-\(hasta)").font(.caption.monospacedDigit())
          if entreno.zona == z { Image(systemName: "arrowtriangle.left.fill").font(.caption2) }
        }
      }
      if entreno.zonaTope > 0 { Text("Vibra arriba de Z\(entreno.zonaTope)").font(.caption2).foregroundStyle(.secondary) }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

struct Controles: View {
  @EnvironmentObject var entreno: EntrenoEnVivo
  @State private var confirmarFin = false

  var body: some View {
    TimelineView(.periodic(from: .now, by: 1)) { _ in
      VStack(spacing: 6) {
        if entreno.tipo?.conSeries == true {
          if entreno.descansoRestante > 0 {
            Text("Descanso \(reloj(TimeInterval(entreno.descansoRestante)))").font(.title3.monospacedDigit()).foregroundStyle(verde)
            Button("Saltar descanso") { entreno.saltarDescanso() }
          } else {
            Button {
              entreno.serieHecha()
            } label: {
              Label("Serie hecha", systemImage: "checkmark.circle.fill").font(.headline)
            }
            .tint(verde)
            .dobleToque()
            if tieneDobleToque {
              Text("Doble toque: juntá índice y pulgar").font(.caption2).foregroundStyle(.secondary)
            }
          }
        } else {
          Text(reloj(entreno.segundos)).font(.title2.monospacedDigit()).foregroundStyle(.yellow)
        }
        HStack {
          Button {
            entreno.pausarOReanudar()
          } label: {
            Image(systemName: entreno.pausado ? "play.fill" : "pause.fill")
          }
          .tint(.yellow)
          Button {
            confirmarFin = true
          } label: {
            Image(systemName: "xmark")
          }
          .tint(rojo)
          .confirmationDialog("¿Terminar el entreno?", isPresented: $confirmarFin) {
            Button("Terminar y guardar", role: .destructive) { Task { await entreno.terminar() } }
            Button("Seguir", role: .cancel) {}
          }
        }
      }
    }
  }
}

extension View {
  /// En watchOS 11 o más nuevo, el doble toque presiona este botón.
  @ViewBuilder func dobleToque() -> some View {
    if #available(watchOS 11.0, *) {
      self.handGestureShortcut(.primaryAction)
    } else {
      self
    }
  }
}

struct AjustesEntreno: View {
  @EnvironmentObject var entreno: EntrenoEnVivo
  @AppStorage("largoPiscina") private var largoPiscina: Double = 25

  var body: some View {
    Form {
      Stepper("Edad: \(entreno.edad)", value: $entreno.edad, in: 14...90)
      Stepper("Vibrar arriba de: \(entreno.zonaTope == 0 ? "no" : "Z\(entreno.zonaTope)")", value: $entreno.zonaTope, in: 0...4)
      Stepper("Descanso: \(entreno.descansoSeg) s", value: $entreno.descansoSeg, in: 15...300, step: 15)
      Stepper("Piscina: \(Int(largoPiscina)) m", value: $largoPiscina, in: 10...100, step: 5)
      Text("Botón de Acción: Ajustes › Botón de Acción › Entreno › NutriDúo.").font(.caption2).foregroundStyle(.secondary)
    }
    .navigationTitle("Ajustes de entreno")
  }
}

/// El doble toque existe desde Apple Watch Series 9 y Ultra 2 (modelos "Watch7,x" o más nuevos) con watchOS 11.
let tieneDobleToque: Bool = {
  guard #available(watchOS 11.0, *) else { return false }
  var info = utsname()
  uname(&info)
  let modelo = withUnsafeBytes(of: &info.machine) { String(decoding: $0.prefix(while: { $0 != 0 }), as: UTF8.self) }
  // En el simulador no hay modelo real: se muestra.
  guard modelo.hasPrefix("Watch"), let mayor = Int(modelo.dropFirst(5).prefix(while: { $0 != "," })) else { return true }
  return mayor >= 7
}()
