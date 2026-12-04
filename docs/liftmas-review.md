# Liftmas — revisión local y operación

## Revisión en Windows

Requisitos: Git, un JDK 21 con `JAVA_HOME` definido y Node 22 LTS o 24. Usa dos ventanas de PowerShell. Los directorios de revisión son independientes de tus checkouts de SivarFest, del MySQL local y de los servicios de producción.

**Si recibiste el paquete de revisión**, extrae el ZIP en una carpeta nueva y ejecuta estos dos comandos de PowerShell desde esa carpeta. Los bundles incluyen el historial necesario, funcionan sin acceso de escritura a GitHub y crean los mismos checkouts usados en la verificación.

```powershell
git clone -b feature/liftmas-heat-operations .\competition-portal-api.bundle competition-portal-api
git clone -b feature/liftmas-portal .\sivarfest-web.bundle sivarfest-web
```

Después omite las dos líneas `git clone` de las ventanas siguientes. Si ya tienes los PR, puedes clonar directamente las ramas remotas.

**Ventana 1 — API y base local.** Desde un directorio nuevo, por ejemplo `D:\dev\liftmas-review`:

```powershell
git clone --branch feature/liftmas-heat-operations https://github.com/V4LERIAN0/competition-portal-api.git
cd competition-portal-api
.\mvnw.cmd -Plocal-review clean package
$env:LIFTMAS_REVIEW_PASSWORD = Read-Host 'Elige una contraseña local de al menos 12 caracteres'
java -jar target/competition-portal-api-0.0.1-SNAPSHOT.jar --spring.profiles.active=review,liftmas-setup '--spring.datasource.url=jdbc:h2:file:./.liftmas-review/competition;MODE=MySQL;DATABASE_TO_LOWER=TRUE'
```

**Ventana 2 — portal.** Desde el mismo directorio padre:

```powershell
git clone --branch feature/liftmas-portal https://github.com/V4LERIAN0/sivarfest-web.git
cd sivarfest-web
npm ci
$env:API_INTERNAL_URL = 'http://127.0.0.1:8186/api'
$env:COMPETITION_COOKIE_NAME = 'liftmas_review'
npm run build
node ./node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3106
```

Si la compilación ya terminó y apareció `Invalid project directory` al arrancar, ejecuta solo el último comando en la misma ventana del frontend. Mantén abierta la ventana de la API.

Abre [Liftmas local](http://127.0.0.1:3106/liftmas) e inicia sesión con `admin@liftmas.test` y la contraseña elegida. Comprueba WODs, atletas, jueces, heats y resultados. La primera visita tiene cuatro divisiones y cero atletas. El plantel se carga en **Atletas**. Desde el panel se puede activar el acceso de atletas y crear jueces. Las credenciales temporales existentes requieren cambio de contraseña.

Detén cada ventana con Ctrl+C. Los datos de revisión sobreviven en `competition-portal-api\.liftmas-review`. Para empezar una revisión limpia, con la API detenida renombra esa carpeta y vuelve a arrancar. La contraseña inicial se usa al crear el administrador. Esa cuenta y esa base pertenecen solo a la revisión. El servicio compartido usa nombres de usuario únicos. Si un usuario propuesto ya existe en SivarFest, elige otro para el acceso de Liftmas y conserva el histórico.

**Repetir la prueba de navegador con datos ficticios.** Detén la revisión interactiva para liberar los puertos 8186, 3106 y 3126. Desde el frontend ya compilado:

```powershell
npx playwright install chromium
$env:LIFTMAS_REVIEW_JAR = (Resolve-Path '..\competition-portal-api\target\competition-portal-api-0.0.1-SNAPSHOT.jar').Path
node tests/liftmas/review-smoke.mjs
```

La prueba crea una base temporal por tamaño de pantalla, inicia la API y Next y prueba otra aplicación en la raíz del mismo dominio. Guarda capturas en `test-results/liftmas`. Para ejecutar las pruebas de sesión con el simulador separado: `npm run test:auth`.

## Guía del sábado 5 de diciembre

1. **Preparar el plantel.** Carga cada atleta en su división. Usa las hojas para asignar manualmente los grupos iniciales del WOD 1, sus carriles, horas y jueces. El modo aleatorio produce agrupaciones distintas. Las 34 filas de las hojas son una referencia y el portal admite el plantel final.
2. **Capturar resultados.** En **Administración → WODs → Resultados por heat**, comprueba WOD, división, nombre del heat y atletas. WOD 1 usa kg con barra y admite empates. WOD 2 usa reps totales. Marca el tiempo de la segunda ronda en m:ss con segundos enteros, por ejemplo 3:07. Antes de 52 reps deja el tiempo vacío. Una marca de cero reps o cero kg debe escribirse explícitamente.
3. **Guardar y revisar.** Pulsa **Guardar todo en privado**. Revisa los avisos de cada fila. Abre **Clasificación privada del WOD y la general** para ver la división completa. Los envíos de jueces también son privados. Recarga si otro operador ha modificado una marca desde que abriste la planilla.
4. **Publicar.** Pulsa **Publicar este heat**, comprueba el nombre, la división, los atletas y cualquier fila sin resultado, y confirma. La validación y la publicación ocurren juntas. Un resultado rechazado requiere corrección. Las filas vacías no suman cero. La clasificación pública se actualiza por división, con resultados parciales mientras falten heats. Reabre explícitamente una marca publicada para corregirla. La acción queda auditada.
5. **Generar el WOD 2.** Abre **WOD 2 → Administrar heats → Generación de heats por división**. Revisa las marcas privadas del WOD 1 y el aviso sobre atletas sin marca. Selecciona divisiones, comprueba cupos, hora inicial e intervalo y genera. Una división con resultados completos puede generarse por separado. Los mejores salen en los heats finales. La distribución reparte los grupos de forma equilibrada. Revisa nombres y carriles en la tabla generada y asigna jueces a los nuevos carriles.
6. **Cerrar los resultados.** Para WOD 2 vuelve a seleccionar el heat en **Resultados por heat**. Un mismo número local puede aparecer en otra división. Los desempates generales usan puntos y puestos ordenados de mejor a peor. Una distribución idéntica comparte puesto y se entrega a la organización para su resolución. La premiación figura a las 14:30.

## Horarios de referencia — hora de El Salvador

| División | Salidas WOD 1 | Salidas WOD 2 | Cupos iniciales editables |
| --- | --- | --- | ---: |
| Scaled mujeres | 08:00, 08:15, 08:30 | 11:00, 11:15, 11:30 | 4 |
| Scaled hombres | 09:00, 09:15, 09:30, 09:45 | 11:45, 12:00, 12:15, 12:30 | 3 |
| RX mujeres | 10:00 | 13:30 | 2 |
| RX hombres | 10:15, 10:30 | 13:45, 14:00 | 4 |

La hoja conserva el heat de las 12:30 y la publicación anuncia el almuerzo a esa misma hora. Confirmar con los organizadores antes de anunciar tiempos definitivos. Ajusta horarios si el plantel requiere más heats. La carrera de 3 km / 5 km sale a las 06:00 y se opera por separado. Falta confirmar cómo resolver un tiempo perdido después de 52 reps. También falta la tarjeta técnica detallada de Clean & Jerk RX. Para sustituir el logo, reemplaza `public/liftmas/logo.jpg`; el encabezado de portada usa un recorte independiente del arte oficial y el favicon está en `src/app/favicon.ico`.

## Incidencia de SivarFest — diagnóstico de solo lectura

El 3 de diciembre, DNS público resolvió los dos dominios a 178.156.219.186. La portada de SivarFest redirigió a /es y devolvió HTTP 500 con el digest comunicado. /es/login respondió 200. Las dos rutas públicas de la API (competencia y WODs) devolvieron 502 de nginx. La raíz de wodnsivar.com respondió 200. No se dispone del journal ni del hash del JAR en ejecución. El origen específico sigue abierto y afecta la preparación del servicio compartido para producción.

En el servidor, estos comandos solo consultan el estado:

```bash
systemctl is-active sivarfest-api sivarfest-web wodnsivar
sudo ss -ltnp | grep -E ':(8081|3000|3106)\b'
curl -sS --max-time 5 -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8081/api/public/competitions/sivarfest-2026/events
sudo journalctl -u sivarfest-api -n 50 --no-pager
sudo nginx -T 2>/dev/null | grep -E 'server_name|location |proxy_pass'
```

Un 200 directo en 8081 con 502 público apunta a la ruta del proxy. Si no hay listener, el journal distingue fallos de arranque, base de datos o configuración. Un 500 directo requiere el error del proceso Java. Compara los upstreams efectivos; la existencia de una IP compartida no identifica la causa. Conserva los secretos de conexión fuera de cualquier transcripción. Una vez confirmado el fallo, prepara la corrección del servicio o del upstream correspondiente y prueba las dos rutas. Los comandos siguientes pertenecen a una fase posterior a la aprobación.

## Publicación y reversión después de aprobar la revisión

1. Captura fecha, `git rev-parse HEAD`, `git status --short` y hashes SHA-256 de los artefactos desplegados de SivarFest. Contrasta los directorios en `systemctl cat sivarfest-api sivarfest-web` con la documentación de septiembre. Revisa cualquier hotfix local y reconcilia el código antes de sustituir el JAR. Obtén copia del JAR real, configuración de nginx, archivos de servicio, fotos y un dump consistente de MySQL. Comprueba el dump en una base de ensayo. Registra conteos de atletas, inscripciones, asignaciones y resultados históricos antes y después de una prueba sobre esa copia.
2. Resuelve la incidencia de SivarFest y registra la respuesta directa en 8081 y las rutas públicas. Selecciona los commits revisados en checkouts independientes. Compila el backend **sin** `-Plocal-review` (`./mvnw clean verify`), y el frontend con Node 22/24, `npm ci` y `npm run build`. Build y arranque del frontend usan `API_INTERNAL_URL=http://127.0.0.1:8081/api` y `COMPETITION_COOKIE_NAME` igual al nombre configurado en el backend histórico. Mantén la configuración de cifrado, la clave JWT, la base y los directorios de fotos del servicio existente. La edición reutiliza el esquema existente.
3. Instala el nuevo JAR en un archivo temporal junto al anterior, verifica su hash, conserva una copia inmutable y cambia el ejecutable con un rename local durante la ventana de mantenimiento. Arranca `sivarfest-api` con sus variables actuales y los perfiles `prod,liftmas-setup`. La inicialización agrega Liftmas en una transacción. Verifica `/api/public/competitions/liftmas-2026/events` y SivarFest en 8081. Quita el perfil de inicialización de los arranques siguientes. Verifica los conteos históricos. El perfil de revisión y sus credenciales pertenecen al entorno local.
4. Crea un servicio independiente `liftmas-web` con directorio de la nueva versión, usuario sin privilegios y `next start --hostname 127.0.0.1 --port 3106` (verifica que el puerto esté libre). Conserva el frontend y el virtual host de SivarFest. Añade únicamente estas ubicaciones al **server HTTPS existente de wodnsivar.com**; conserva sus bloques de raíz y API.

   ```nginx
   location = /liftmas { return 302 /liftmas/es; }
   location ^~ /liftmas/ {
       proxy_pass http://127.0.0.1:3106;
       proxy_set_header Host $http_host;
       proxy_set_header X-Forwarded-Host $http_host;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       client_max_body_size 6m;
   }
   ```

   El upstream conserva el prefijo. Next sirve páginas, imágenes, archivos y /liftmas/api desde el mismo origen. El navegador recibe una cookie de host `liftmas_session`, con Path=/liftmas y las políticas HttpOnly, Secure y SameSite del backend. `nginx -t` precede a la recarga. Comprueba raíz y API anteriores, home, recarga de una URL anidada, login/logout, assets, los dos WODs y las clasificaciones históricas. Usa registros de ensayo para prácticas de puntuación.
5. **Reversión.** Restaura la copia exacta del virtual host, ejecuta `nginx -t`, recarga nginx y detén únicamente `liftmas-web`. Si la API necesita reversión, detén `sivarfest-api`, restaura el JAR verificado y sus perfiles/variables originales, reinicia y comprueba 8081, SivarFest y la raíz de WodNSivar. Mantén los datos nuevos de Liftmas para investigación y recuperación. Un rollback de aplicación no requiere borrar la competencia ni restaurar toda la base. Si hay daño de datos confirmado, restaura el dump en otra base y reconcilia las escrituras posteriores antes de una recuperación selectiva.
