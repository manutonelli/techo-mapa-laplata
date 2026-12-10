# Mapa TECHO La Plata

Mapa de La Plata para marcar los barrios donde está TECHO y cargar construcciones (barrio y fecha) con sus viviendas: jefe/a de familia y composición familiar.

- `index.html`: la app (Leaflet + mapa de calles o satélite). Se publica con GitHub Pages.
- `config.js`: la URL donde se guardan los datos. Vacía, la app funciona en modo local (solo en ese navegador).
- `Code.gs`: el guardado en Google Sheets, con Google Apps Script. Los datos de las familias no se guardan en este repo.

## Conectar el guardado compartido (una sola vez)

1. Entrá a [script.google.com/create](https://script.google.com/create) con la cuenta de la sede.
2. Borrá lo que aparece y pegá todo `Code.gs`. En la línea `const CLAVE = 'cambiame';` poné una clave para la sede.
3. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**. Autorizá los permisos (si dice "app no verificada": Configuración avanzada → Ir a…).
4. Copiá la URL que termina en `/exec` y ponela en `config.js`.

La planilla "Mapa TECHO La Plata (datos)" se crea sola en ese Drive con la primera carga. Cada persona escribe la clave una vez en su navegador.

## Traer un barrio de Google My Maps
En My Maps: menú de tres puntos → Exportar a KML/KMZ → tildá "Exportar a un archivo .KML" → en la app, "Importar KML".
