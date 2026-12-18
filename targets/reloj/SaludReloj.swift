import Foundation
import HealthKit

/// Lee y escribe en Apple Salud desde el reloj. Lo que se agrega aquí se guarda con la
/// clave NutriDuoReloj en los metadatos para que el iPhone lo importe como comida.
@MainActor
final class SaludReloj: ObservableObject {
  private let store = HKHealthStore()

  @Published var kcal: Double = 0
  @Published var proteina: Double = 0
  @Published var grasa: Double = 0
  @Published var carbos: Double = 0
  @Published var kcalActivas: Double = 0
  @Published var pasos: Double = 0
  @Published var sinPermiso = false

  /// Meta diaria de calorías; se ajusta en el reloj (el iPhone usa la del check-in).
  @Published var meta: Double = UserDefaults.standard.double(forKey: "meta") == 0 ? 2000 : UserDefaults.standard.double(forKey: "meta") {
    didSet { UserDefaults.standard.set(meta, forKey: "meta") }
  }

  private let energia = HKQuantityType(.dietaryEnergyConsumed)
  private let prot = HKQuantityType(.dietaryProtein)
  private let gras = HKQuantityType(.dietaryFatTotal)
  private let carb = HKQuantityType(.dietaryCarbohydrates)
  private let activas = HKQuantityType(.activeEnergyBurned)
  private let pasosTipo = HKQuantityType(.stepCount)

  func iniciar() async {
    guard HKHealthStore.isHealthDataAvailable() else { sinPermiso = true; return }
    do {
      // Una sola hoja de permisos: comidas y anillos más todo lo de los entrenos.
      var leer: Set<HKObjectType> = [energia, prot, gras, carb, activas, pasosTipo]
      leer.formUnion(EntrenoEnVivo.tiposLeer)
      var escribir: Set<HKSampleType> = [energia, prot, gras, carb]
      escribir.formUnion(EntrenoEnVivo.tiposEscribir)
      try await store.requestAuthorization(toShare: escribir, read: leer)
      await actualizar()
    } catch {
      sinPermiso = true
    }
  }

  func actualizar() async {
    kcal = await sumaHoy(energia, .kilocalorie())
    proteina = await sumaHoy(prot, .gram())
    grasa = await sumaHoy(gras, .gram())
    carbos = await sumaHoy(carb, .gram())
    kcalActivas = await sumaHoy(activas, .kilocalorie())
    pasos = await sumaHoy(pasosTipo, .count())
  }

  var restantes: Double { max(meta - kcal, 0) }

  /// Agrega una comida rápida: calorías y, si se dan, proteína, grasa y carbos.
  func agregar(nombre: String, kcal k: Double, proteina p: Double, grasa g: Double, carbos c: Double) async {
    let ahora = Date()
    let id = UUID().uuidString
    let meta: [String: Any] = ["NutriDuoReloj": id, "NutriDuoNombre": nombre]
    var muestras: [HKQuantitySample] = [
      HKQuantitySample(type: energia, quantity: HKQuantity(unit: .kilocalorie(), doubleValue: k), start: ahora, end: ahora, metadata: meta)
    ]
    if p > 0 { muestras.append(HKQuantitySample(type: prot, quantity: HKQuantity(unit: .gram(), doubleValue: p), start: ahora, end: ahora, metadata: meta)) }
    if g > 0 { muestras.append(HKQuantitySample(type: gras, quantity: HKQuantity(unit: .gram(), doubleValue: g), start: ahora, end: ahora, metadata: meta)) }
    if c > 0 { muestras.append(HKQuantitySample(type: carb, quantity: HKQuantity(unit: .gram(), doubleValue: c), start: ahora, end: ahora, metadata: meta)) }
    do {
      try await store.save(muestras)
    } catch {
      sinPermiso = true
    }
    await actualizar()
  }

  private func sumaHoy(_ tipo: HKQuantityType, _ unidad: HKUnit) async -> Double {
    let inicio = Calendar.current.startOfDay(for: Date())
    let predicado = HKQuery.predicateForSamples(withStart: inicio, end: Date())
    let descriptor = HKStatisticsQueryDescriptor(
      predicate: HKSamplePredicate.quantitySample(type: tipo, predicate: predicado),
      options: .cumulativeSum
    )
    do {
      let r = try await descriptor.result(for: store)
      return r?.sumQuantity()?.doubleValue(for: unidad) ?? 0
    } catch {
      return 0
    }
  }
}
