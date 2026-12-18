import AppIntents
import CoreLocation
import Foundation
import HealthKit
import WatchKit

/// Un entreno para empezar: cualquier actividad de Apple Salud, adentro o afuera.
struct TipoEntreno: Identifiable, Hashable, Codable {
  let raw: UInt
  let nombre: String
  let icono: String
  let afuera: Bool

  var id: String { "\(raw)-\(afuera)" }
  var actividad: HKWorkoutActivityType { HKWorkoutActivityType(rawValue: raw) ?? .other }

  init(_ info: ActividadInfo, afuera: Bool? = nil) {
    raw = info.raw
    icono = info.icono
    self.afuera = afuera ?? info.afuera
    nombre = info.nombre
  }

  init(raw: UInt, nombre: String, icono: String, afuera: Bool) {
    self.raw = raw; self.nombre = nombre; self.icono = icono; self.afuera = afuera
  }

  static func de(_ tipo: HKWorkoutActivityType, _ nombre: String, _ icono: String, afuera: Bool) -> TipoEntreno {
    TipoEntreno(raw: tipo.rawValue, nombre: nombre, icono: icono, afuera: afuera)
  }

  static let pesas = de(.traditionalStrengthTraining, "Pesas", "dumbbell.fill", afuera: false)
  static let funcional = de(.functionalStrengthTraining, "Fuerza funcional", "figure.strengthtraining.functional", afuera: false)
  static let hiit = de(.highIntensityIntervalTraining, "HIIT", "figure.highintensity.intervaltraining", afuera: false)
  static let correrAfuera = de(.running, "Correr afuera", "figure.run", afuera: true)
  static let correrAdentro = de(.running, "Correr adentro", "figure.run.treadmill", afuera: false)
  static let caminarAfuera = de(.walking, "Caminar afuera", "figure.walk", afuera: true)
  static let caminarAdentro = de(.walking, "Caminar adentro", "figure.walk.treadmill", afuera: false)
  static let montana = de(.hiking, "Montaña", "figure.hiking", afuera: true)
  static let biciAfuera = de(.cycling, "Bici afuera", "figure.outdoor.cycle", afuera: true)
  static let biciAdentro = de(.cycling, "Bici adentro", "figure.indoor.cycle", afuera: false)
  static let piscina = de(.swimming, "Natación en piscina", "figure.pool.swim", afuera: false)
  static let aguasAbiertas = de(.swimming, "Aguas abiertas", "figure.open.water.swim", afuera: true)

  /// Los que aparecen arriba en el reloj.
  static let favoritos: [TipoEntreno] = [pesas, correrAfuera, caminarAfuera, biciAfuera, piscina, hiit, funcional, montana, correrAdentro, caminarAdentro, biciAdentro, aguasAbiertas]

  var esNatacion: Bool { actividad == .swimming }
  var esCarrera: Bool { actividad == .running }
  var conGPS: Bool { afuera }
  /// En pesas, funcional y core se cuentan series con descanso.
  var conSeries: Bool { [.traditionalStrengthTraining, .functionalStrengthTraining, .coreTraining, .crossTraining].contains(actividad) }
  var conDistancia: Bool {
    [.running, .walking, .hiking, .cycling, .swimming, .rowing, .paddleSports, .crossCountrySkiing, .wheelchairWalkPace, .wheelchairRunPace, .handCycling, .skatingSports, .swimBikeRun].contains(actividad)
  }

  var configuracion: HKWorkoutConfiguration {
    let c = HKWorkoutConfiguration()
    c.activityType = actividad
    c.locationType = afuera ? .outdoor : .indoor
    if esNatacion {
      if afuera {
        c.swimmingLocationType = .openWater
      } else {
        c.swimmingLocationType = .pool
        c.lapLength = HKQuantity(unit: .meter(), doubleValue: UserDefaults.standard.double(forKey: "largoPiscina").nonZero ?? 25)
      }
    }
    return c
  }
}

extension Double {
  var nonZero: Double? { self == 0 ? nil : self }
}

/// Zona de pulso 1-5 según el porcentaje del pulso máximo (208 − 0,7 × edad).
struct Zonas {
  let maximo: Double
  init(edad: Int) { maximo = 208 - 0.7 * Double(edad) }
  /// Límites inferiores de las zonas 1 a 5.
  var limites: [Double] { [0.5, 0.6, 0.7, 0.8, 0.9].map { $0 * maximo } }
  func zona(_ lpm: Double) -> Int {
    guard lpm > 0 else { return 0 }
    return (limites.lastIndex { lpm >= $0 } ?? -1) + 1
  }
}

/// Un entreno en vivo con los sensores del reloj: pulso óptico, movimiento, GPS de doble
/// frecuencia y altímetro (Ultra), métricas de carrera y brazadas al nadar.
@MainActor
final class EntrenoEnVivo: NSObject, ObservableObject {
  static let compartido = EntrenoEnVivo()

  private let store = HKHealthStore()
  private var sesion: HKWorkoutSession?
  private var builder: HKLiveWorkoutBuilder?
  private var ruta: HKWorkoutRouteBuilder?
  private let ubicacion = CLLocationManager()
  private var reloj: Timer?
  private var ultimaAltitud: Double?

  @Published var tipo: TipoEntreno?
  @Published var activo = false
  @Published var pausado = false
  @Published var segundos: TimeInterval = 0
  @Published var pulso: Double = 0
  @Published var pulsoPromedio: Double = 0
  @Published var kcal: Double = 0
  @Published var distanciaM: Double = 0
  @Published var desnivelM: Double = 0
  @Published var altitudM: Double?
  @Published var potencia: Double = 0
  @Published var zancadaM: Double = 0
  @Published var oscilacionCm: Double = 0
  @Published var contactoMs: Double = 0
  @Published var brazadas: Double = 0
  @Published var largos = 0
  // Gym
  @Published var series = 0
  @Published var vueltas = 0
  private var inicioVuelta = Date()
  @Published var finDescanso: Date?
  @Published var resumen: String?

  /// Zona máxima elegida; si el pulso la pasa, el reloj vibra.
  @Published var zonaTope: Int = UserDefaults.standard.integer(forKey: "zonaTope") {
    didSet { UserDefaults.standard.set(zonaTope, forKey: "zonaTope") }
  }
  @Published var edad: Int = UserDefaults.standard.integer(forKey: "edad").nonZeroInt ?? 35 {
    didSet { UserDefaults.standard.set(edad, forKey: "edad") }
  }
  @Published var descansoSeg: Int = UserDefaults.standard.integer(forKey: "descansoSeg").nonZeroInt ?? 90 {
    didSet { UserDefaults.standard.set(descansoSeg, forKey: "descansoSeg") }
  }
  private var ultimaAlerta = Date.distantPast

  var zonas: Zonas { Zonas(edad: edad) }
  var zona: Int { zonas.zona(pulso) }

  /// Ritmo en segundos por km (o por 100 m al nadar).
  var ritmo: Double? {
    guard distanciaM > 50, segundos > 0, let tipo else { return nil }
    return tipo.esNatacion ? segundos / (distanciaM / 100) : segundos / (distanciaM / 1000)
  }

  var descansoRestante: Int {
    guard let finDescanso else { return 0 }
    return max(0, Int(finDescanso.timeIntervalSinceNow.rounded(.up)))
  }

  /// Todo lo que el reloj lee y escribe en Salud, para pedirlo en una sola hoja.
  nonisolated static var tiposLeer: Set<HKObjectType> {
    var leer: Set<HKObjectType> = [
      HKQuantityType(.heartRate), HKQuantityType(.activeEnergyBurned), HKQuantityType(.distanceWalkingRunning),
      HKQuantityType(.distanceCycling), HKQuantityType(.distanceSwimming), HKQuantityType(.swimmingStrokeCount),
      HKQuantityType(.runningPower), HKQuantityType(.runningStrideLength), HKQuantityType(.runningVerticalOscillation),
      HKQuantityType(.runningGroundContactTime), HKObjectType.workoutType(), HKObjectType.activitySummaryType(),
    ]
    leer.insert(HKSeriesType.workoutRoute())
    return leer
  }

  nonisolated static var tiposEscribir: Set<HKSampleType> {
    [HKObjectType.workoutType(), HKSeriesType.workoutRoute(), HKQuantityType(.activeEnergyBurned),
     HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling), HKQuantityType(.distanceSwimming)]
  }

  func permisos() async {
    // Si ya se pidió al abrir la app, esto no vuelve a mostrar nada.
    try? await store.requestAuthorization(toShare: Self.tiposEscribir, read: Self.tiposLeer)
  }

  func empezar(_ t: TipoEntreno) async {
    guard !activo else { return }
    await permisos()
    reiniciar()
    tipo = t
    do {
      let s = try HKWorkoutSession(healthStore: store, configuration: t.configuracion)
      let b = s.associatedWorkoutBuilder()
      b.dataSource = HKLiveWorkoutDataSource(healthStore: store, workoutConfiguration: t.configuracion)
      s.delegate = self
      b.delegate = self
      sesion = s
      builder = b
      if t.conGPS {
        ruta = HKWorkoutRouteBuilder(healthStore: store, device: nil)
        ubicacion.delegate = self
        ubicacion.desiredAccuracy = kCLLocationAccuracyBest
        ubicacion.activityType = .fitness
        ubicacion.requestWhenInUseAuthorization()
        ubicacion.startUpdatingLocation()
      }
      let inicio = Date()
      s.startActivity(with: inicio)
      try await b.beginCollection(at: inicio)
      activo = true
      inicioVuelta = inicio
      await donarSiguienteAccion()
      if t.esNatacion { WKInterfaceDevice.current().enableWaterLock() }
      WKInterfaceDevice.current().play(.start)
      reloj = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
        Task { @MainActor in self?.tic() }
      }
    } catch {
      resumen = "No se pudo empezar: revisá el permiso de Salud."
      activo = false
    }
  }

  func pausarOReanudar() {
    guard let sesion else { return }
    if pausado { sesion.resume() } else { sesion.pause() }
  }

  func pausar() { if !pausado { sesion?.pause() } }
  func reanudar() { if pausado { sesion?.resume() } }

  /// Lo que hace el botón de Acción del Ultra con el entreno ya corriendo:
  /// en pesas marca una serie; en lo demás marca una vuelta (segmento).
  private func donarSiguienteAccion() async {
    if tipo?.conSeries == true {
      _ = try? await EmpezarEntrenoNutriDuo().donate(result: .result(actionButtonIntent: MarcarSerieNutriDuo()))
    } else {
      _ = try? await EmpezarEntrenoNutriDuo().donate(result: .result(actionButtonIntent: MarcarVueltaNutriDuo()))
    }
  }

  /// Vuelta o segmento: queda guardado en el entreno de Salud.
  func marcarVuelta() {
    guard activo, let builder else { return }
    let ahora = Date()
    let evento = HKWorkoutEvent(type: .segment, dateInterval: DateInterval(start: inicioVuelta, end: ahora), metadata: nil)
    builder.addWorkoutEvents([evento]) { _, _ in }
    inicioVuelta = ahora
    vueltas += 1
    WKInterfaceDevice.current().play(.click)
  }

  /// Serie hecha (botón o doble toque): suma una serie y arranca el descanso.
  func serieHecha() {
    guard activo else { return }
    guard tipo?.conSeries == true else { marcarVuelta(); return }
    series += 1
    finDescanso = Date().addingTimeInterval(TimeInterval(descansoSeg))
    WKInterfaceDevice.current().play(.click)
  }

  func saltarDescanso() { finDescanso = nil }

  func terminar() async {
    guard let sesion, let builder else { return }
    reloj?.invalidate()
    ubicacion.stopUpdatingLocation()
    sesion.end()
    do {
      try await builder.endCollection(at: Date())
      var meta: [String: Any] = ["NutriDuoReloj": UUID().uuidString]
      if series > 0 { meta["NutriDuoSeries"] = series }
      if desnivelM > 0 { meta[HKMetadataKeyElevationAscended] = HKQuantity(unit: .meter(), doubleValue: desnivelM) }
      try await builder.addMetadata(meta)
      if let w = try await builder.finishWorkout(), let ruta {
        _ = try? await ruta.finishRoute(with: w, metadata: nil)
      }
      resumen = textoResumen()
    } catch {
      resumen = "No se pudo guardar el entreno en Salud."
    }
    WKInterfaceDevice.current().play(.stop)
    activo = false
    self.sesion = nil
    self.builder = nil
    self.ruta = nil
  }

  private func reiniciar() {
    segundos = 0; pulso = 0; pulsoPromedio = 0; kcal = 0; distanciaM = 0; desnivelM = 0; altitudM = nil
    potencia = 0; zancadaM = 0; oscilacionCm = 0; contactoMs = 0; brazadas = 0; largos = 0
    series = 0; vueltas = 0; finDescanso = nil; resumen = nil; pausado = false; ultimaAltitud = nil
  }

  private func tic() {
    segundos = builder?.elapsedTime ?? segundos
    if let fin = finDescanso, fin.timeIntervalSinceNow <= 0 {
      finDescanso = nil
      WKInterfaceDevice.current().play(.notification)
    }
  }

  private func textoResumen() -> String {
    var partes = [segundos < 60 ? "\(Int(segundos)) s" : "\(Int(segundos / 60)) min", "\(Int(kcal)) kcal"]
    if distanciaM > 0 { partes.append(String(format: "%.2f km", distanciaM / 1000)) }
    if pulsoPromedio > 0 { partes.append("\(Int(pulsoPromedio)) lpm prom.") }
    if series > 0 { partes.append(series == 1 ? "1 serie" : "\(series) series") }
    return "Guardado: " + partes.joined(separator: " · ")
  }

  fileprivate func recibir(_ estadisticas: [HKQuantityType: HKStatistics]) {
    for (tipoQ, e) in estadisticas {
      switch tipoQ {
      case HKQuantityType(.heartRate):
        let u = HKUnit.count().unitDivided(by: .minute())
        pulso = e.mostRecentQuantity()?.doubleValue(for: u) ?? pulso
        pulsoPromedio = e.averageQuantity()?.doubleValue(for: u) ?? pulsoPromedio
        alertaZona()
      case HKQuantityType(.activeEnergyBurned):
        kcal = e.sumQuantity()?.doubleValue(for: .kilocalorie()) ?? kcal
      case HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling), HKQuantityType(.distanceSwimming):
        distanciaM = e.sumQuantity()?.doubleValue(for: .meter()) ?? distanciaM
        if tipo?.esNatacion == true, tipo?.afuera == false, let largo = (tipo?.configuracion.lapLength?.doubleValue(for: .meter())), largo > 0 {
          largos = Int(distanciaM / largo)
        }
      case HKQuantityType(.swimmingStrokeCount):
        brazadas = e.sumQuantity()?.doubleValue(for: .count()) ?? brazadas
      case HKQuantityType(.runningPower):
        potencia = e.mostRecentQuantity()?.doubleValue(for: .watt()) ?? potencia
      case HKQuantityType(.runningStrideLength):
        zancadaM = e.mostRecentQuantity()?.doubleValue(for: .meter()) ?? zancadaM
      case HKQuantityType(.runningVerticalOscillation):
        oscilacionCm = e.mostRecentQuantity()?.doubleValue(for: .meterUnit(with: .centi)) ?? oscilacionCm
      case HKQuantityType(.runningGroundContactTime):
        contactoMs = e.mostRecentQuantity()?.doubleValue(for: .secondUnit(with: .milli)) ?? contactoMs
      default: break
      }
    }
  }

  private func alertaZona() {
    guard zonaTope > 0, zona > zonaTope, Date().timeIntervalSince(ultimaAlerta) > 30 else { return }
    ultimaAlerta = Date()
    WKInterfaceDevice.current().play(.directionDown)
  }

  fileprivate func nuevasUbicaciones(_ l: [CLLocation]) {
    let buenas = l.filter { $0.horizontalAccuracy >= 0 && $0.horizontalAccuracy < 50 }
    guard !buenas.isEmpty else { return }
    ruta?.insertRouteData(buenas) { _, _ in }
    for p in buenas where p.verticalAccuracy >= 0 && p.verticalAccuracy < 10 {
      if let previa = ultimaAltitud, p.altitude - previa > 1 { desnivelM += p.altitude - previa }
      if ultimaAltitud == nil || abs(p.altitude - (ultimaAltitud ?? 0)) > 1 { ultimaAltitud = p.altitude }
      altitudM = p.altitude
    }
  }
}

extension Int {
  var nonZeroInt: Int? { self == 0 ? nil : self }
}

extension EntrenoEnVivo: HKWorkoutSessionDelegate {
  nonisolated func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState, from fromState: HKWorkoutSessionState, date: Date) {
    Task { @MainActor in self.pausado = toState == .paused }
  }

  nonisolated func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {
    Task { @MainActor in self.resumen = "El entreno se detuvo: \(error.localizedDescription)" }
  }
}

extension EntrenoEnVivo: HKLiveWorkoutBuilderDelegate {
  nonisolated func workoutBuilder(_ workoutBuilder: HKLiveWorkoutBuilder, didCollectDataOf collectedTypes: Set<HKSampleType>) {
    var mapa: [HKQuantityType: HKStatistics] = [:]
    for t in collectedTypes {
      if let q = t as? HKQuantityType, let e = workoutBuilder.statistics(for: q) { mapa[q] = e }
    }
    Task { @MainActor in self.recibir(mapa) }
  }

  nonisolated func workoutBuilderDidCollectEvent(_ workoutBuilder: HKLiveWorkoutBuilder) {}
}

extension EntrenoEnVivo: CLLocationManagerDelegate {
  nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    Task { @MainActor in self.nuevasUbicaciones(locations) }
  }
}
