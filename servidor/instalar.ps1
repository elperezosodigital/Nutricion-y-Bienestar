# Instala la tarea que baja las copias de NutriDúo cada hora.
# Uso: clic derecho en PowerShell > Ejecutar como administrador, y luego:
#   cd <carpeta donde están estos archivos>
#   powershell -ExecutionPolicy Bypass -File .\instalar.ps1
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$script = Join-Path $aqui 'respaldo-nutriduo.ps1'
if (-not (Test-Path (Join-Path $aqui 'config.txt'))) { Write-Host 'Falta config.txt en esta carpeta.'; exit 1 }
$accion = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`""
$cuando = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Hours 1)
$opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'NutriDuo respaldos' -Action $accion -Trigger $cuando -Settings $opciones -Description 'Baja las copias de seguridad de NutriDúo' -Force | Out-Null
Write-Host 'Listo. La tarea "NutriDuo respaldos" corre cada hora. Las copias quedan en Documentos\NutriDuo respaldos.'
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $script
