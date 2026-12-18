# Copias de NutriDúo en el server de la casa

1. Copiá esta carpeta `servidor` a la PC con Windows (por ejemplo a `C:\NutriDuo`).
2. Creá ahí un archivo `config.txt` con:
   ```
   url=https://nutriduo-ia.<tu-cuenta>.workers.dev
   clave=<CLAVE_SERVER>
   ```
   Opcional: `destino=D:\Respaldos\NutriDuo` y `dias=90`.
3. Abrí PowerShell como administrador en esa carpeta y corré:
   `powershell -ExecutionPolicy Bypass -File .\instalar.ps1`

Las copias quedan en `Documentos\NutriDuo respaldos\<nombre> (<id>)\nutriduo-AAAA-MM-DD.json`, y en `registro.txt` se anota cada descarga.
Para recuperar una copia del server: pasá el archivo `.json` al iPhone (AirDrop, correo o la app Archivos) y en NutriDúo andá a Más › Copia de seguridad › Recuperar desde un archivo.
