# Mapa TECHO La Plata

Mapa de La Plata para marcar los barrios donde está TECHO y cargar construcciones con sus viviendas (jefe/a de familia y composición familiar). Los datos se guardan en una Google Sheet a través de Google Apps Script.

- `Code.gs`: servidor de Apps Script (lee y escribe la planilla).
- `index.html`: la app (mapa con Leaflet). Abierta sola en el navegador funciona en modo local.

## Cómo instalarla (gratis, en tu cuenta de Google)

Los datos quedan en una Google Sheet. Cualquiera con el link y permiso ve y carga lo mismo.

1. Creá una planilla nueva en Google Sheets, por ejemplo "Mapa TECHO La Plata".
2. En la planilla: **Extensiones → Apps Script**.
3. Borrá lo que haya en `Código.gs` y pegá todo el contenido de `Code.gs`.
4. Tocá **+ → HTML**, nombralo exactamente `index` y pegá todo el contenido de `index.html`.
5. Guardá. Elegí la función `setup` arriba y tocá **Ejecutar**. Google pide permisos: aceptá (si avisa "app no verificada": Configuración avanzada → Ir a … ). Esto crea las pestañas `barrios`, `construcciones` y `viviendas`.
6. **Implementar → Nueva implementación → tipo: Aplicación web**.
   - Ejecutar como: **Usuario que accede a la aplicación web**
   - Quién tiene acceso: **Cualquier usuario con una cuenta de Google**
7. Copiá la URL que termina en `/exec`: ese es el link de la app.
8. Compartí la **planilla** como Editor con los voluntarios que tengan que cargar datos. Solo ellos van a poder ver y cargar (los datos de las familias son personales, así que no la compartas "con cualquiera que tenga el enlace").

## Para actualizar la app más adelante
Pegá el código nuevo y andá a **Implementar → Administrar implementaciones → editar (lápiz) → Versión: nueva → Implementar**. La URL no cambia.

## Probar sin instalar
Abriendo `index.html` directo en el navegador funciona en "modo local": guarda solo en ese navegador. Sirve para probar; con "Datos y respaldo → Descargar respaldo" y después "Cargar respaldo" en la app instalada pasás lo cargado a la planilla.

## Traer un barrio de Google My Maps
En My Maps: menú de tres puntos → Exportar a KML/KMZ → tildá "Exportar a un archivo .KML" → en la app, "Importar KML".
