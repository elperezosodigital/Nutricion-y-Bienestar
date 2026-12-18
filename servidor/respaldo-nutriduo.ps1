# Baja las copias de seguridad de NutriDúo al server de la casa (Windows).
# Corre cada hora como tarea programada (ver instalar.ps1). Solo sale a internet
# a buscar las copias: no hace falta abrir puertos ni que el server se vea desde afuera.
#
# Necesita, en la misma carpeta, un archivo config.txt con dos líneas:
#   url=https://nutriduo-ia.<tu-cuenta>.workers.dev
#   clave=<la CLAVE_SERVER del servicio>

$ErrorActionPreference = 'Stop'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$config = @{}
Get-Content (Join-Path $aqui 'config.txt') | ForEach-Object {
  if ($_ -match '^\s*([a-z]+)\s*=\s*(.+?)\s*$') { $config[$Matches[1]] = $Matches[2] }
}
$url = $config['url'].TrimEnd('/')
$clave = $config['clave']
$destino = if ($config['destino']) { $config['destino'] } else { Join-Path $env:USERPROFILE 'Documents\NutriDuo respaldos' }
$diasAGuardar = if ($config['dias']) { [int]$config['dias'] } else { 90 }
$registro = Join-Path $destino 'registro.txt'
New-Item -ItemType Directory -Force -Path $destino | Out-Null

function Anotar($texto) {
  Add-Content -Path $registro -Value ("{0:yyyy-MM-dd HH:mm}  {1}" -f (Get-Date), $texto) -Encoding UTF8
}

$encabezados = @{ 'x-nutriduo-server' = $clave }
try {
  $lista = Invoke-RestMethod -Uri "$url/respaldos" -Headers $encabezados -Method Get
} catch {
  Anotar "No se pudo consultar el servicio: $($_.Exception.Message)"
  exit 1
}

foreach ($k in $lista.copias) {
  $id, $fecha = $k -split '/'
  try {
    $resp = Invoke-WebRequest -Uri "$url/respaldos/copia?k=$([uri]::EscapeDataString($k))" -Headers $encabezados -Method Get -UseBasicParsing
    $texto = [System.Text.Encoding]::UTF8.GetString($resp.RawContentStream.ToArray())
    $copia = $texto | ConvertFrom-Json
    if ($copia.app -ne 'nutriduo') { throw 'no es una copia de NutriDúo' }
    $nombre = if ($copia.nombre) { ($copia.nombre -replace '[\\/:*?"<>|]', '') } else { 'Sin nombre' }
    $carpeta = Join-Path $destino "$nombre ($id)"
    New-Item -ItemType Directory -Force -Path $carpeta | Out-Null
    $archivo = Join-Path $carpeta "nutriduo-$fecha.json"
    [System.IO.File]::WriteAllText($archivo, $texto, (New-Object System.Text.UTF8Encoding $false))
    # Solo se borra del servicio cuando ya quedó guardada acá.
    Invoke-RestMethod -Uri "$url/respaldos/copia?k=$([uri]::EscapeDataString($k))" -Headers $encabezados -Method Delete | Out-Null
    Anotar "Guardada $nombre $fecha"
  } catch {
    Anotar "No se pudo bajar $k : $($_.Exception.Message)"
  }
}

# Copias de más de $diasAGuardar días se borran (siempre queda al menos la última de cada persona).
Get-ChildItem -Path $destino -Directory | ForEach-Object {
  $archivos = Get-ChildItem -Path $_.FullName -Filter 'nutriduo-*.json' | Sort-Object Name -Descending
  $archivos | Select-Object -Skip 1 | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$diasAGuardar) } | Remove-Item -Force
}
