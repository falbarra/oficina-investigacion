# 01 · Manual Operativo de Uso — Oficina Oftalmológica de Investigación (`v2.0.0`)

Guía operativa completa para instalar, configurar y operar la **Oficina Oftalmológica de Investigación** tanto desde la aplicación nativa de macOS (**`Oficina de Investigación.app`**) como en modo servidor local.

---

## 1. Instalación y Arranque en macOS

La estación cuenta con tres formas de ejecución en equipos Mac con Apple Silicon (`arm64`, macOS 13 Ventura o superior):

### Opción A · Instalador guiado `.pkg` (Recomendada para usuarios clínicos)
1. Abre `01-Mac-Instalador/Instalar-Oficina-Investigacion.pkg` (`39 MB`).
2. Sigue los pasos del asistente nativo de macOS. El instalador deposita **`Oficina de Investigación`** en `/Applications`, limpia automáticamente el atributo de cuarentena local y deja la aplicación disponible en **Launchpad** y **Aplicaciones**.
3. No requiere instalar Node.js, Homebrew ni paquetes externos: el motor `Node.js v24.22.2` va integrado dentro de la aplicación.

### Opción B · Imagen de disco `.dmg` o copia directa de `.app`
1. Abre `01-Mac-Instalador/Oficina-Investigacion-macOS-arm64.dmg` (`47 MB`) y arrastra **`Oficina de Investigacion.app`** hacia la carpeta **`Applications`**, o ejecuta directamente `02-Mac-App/Oficina de Investigacion.app` (`122 MB`).
2. En Finder la aplicación se muestra localizada en español como **«Oficina de Investigación»**.

### Opción C · Modo estación local por consola / script
1. Haz doble clic en `Iniciar Oficina.command` o ejecuta en terminal desde la carpeta del proyecto:
   ```bash
   node server.js
   ```
2. Abre `http://localhost:4790` en tu navegador (puedes cambiar el puerto con `PORT=5000 node server.js`).

> **Ubicación de tus datos:** En la aplicación nativa instalada, todos tus casos, chats, adjuntos y documentos de biblioteca se guardan de forma persistente en `~/Library/Application Support/OficinaInvestigacion/data` (accesible desde el menú superior **`Archivo → Mostrar carpeta de datos en Finder`**).

---

## 2. Conexión con tu Cuenta de Google (Modelos Gemini IA)

Al abrir la aplicación por primera vez (o cuando no exista una cuenta activa), aparece automáticamente la ventana **«Conecta tu cuenta de Google»**. También puedes abrirla en cualquier momento desde el botón superior derecho **`Conectar Google`** o con el atajo nativo **`⌘,` (`Conectar cuenta de Google…`)**.

### Método 1 · Vincular con Google AI Studio (1 paso — Recomendado)
1. En la pestaña **«1 · Vincular con Google AI Studio (1 paso)»**, haz clic en **`Iniciar sesión con Google en AI Studio ↗`**. Se abrirá tu navegador predeterminado en `aistudio.google.com/app/apikey`.
2. Copia tu clave Gemini (`AIza...`), escribe opcionalmente tu correo de Google para identificar la sesión en la cabecera y pégala con **`⌘V`** en el campo **Clave de acceso Gemini**.
3. Pulsa **`Verificar y conectar cuenta`**. La Oficina valida la credencial en vivo contra Google, descubre todos los modelos Gemini habilitados en tu cuenta y guarda el secreto cifrado en el **Llavero de macOS (`Keychain`)**.

### Método 2 · OAuth 2.0 Directo (Google Cloud Desktop Client)
1. Si dispones de un cliente OAuth 2.0 de tipo **Aplicación de escritorio** en Google Cloud Console con *Generative Language API* habilitada, selecciona la pestaña **«2 · OAuth 2.0 Directo (Google Cloud)»**.
2. Ingresa tu `Google OAuth Client ID` (y opcionalmente `Client Secret` y `Project ID`) y pulsa **`Continuar con Google (OAuth 2.0)`**.
3. Autoriza tu cuenta en el navegador. La Oficina recibe el callback local con validación **PKCE (`S256`)**, almacena los tokens de acceso y refresco en el Llavero de macOS y trae automáticamente la ventana de la Oficina al frente.

### Cambio de modelo y desconexión
- Una vez conectado, el botón superior derecho muestra tu correo o estado en verde. Al hacer clic en él puedes **cambiar en caliente el modelo Gemini activo** (por ejemplo `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`) o pulsar **`Desconectar cuenta`** para borrar la credencial del Llavero de esta Mac.

---

## 3. Navegación por la Oficina 3D a 360°

En la mitad izquierda de la pantalla se encuentra la maqueta tridimensional en tiempo real del centro de investigación:

- **Control de cámara:** arrastra con el botón izquierdo para girar 360° en cualquier dirección, usa la rueda o gesto de *pinch* para acercar/alejar y clic derecho para desplazar el encuadre. Los muros traseros se vuelven translúcidos automáticamente según el ángulo de visión para no tapar a ningún especialista.
- **Filtros por departamento:** encima del visor 3D tienes las pestañas **`Toda la oficina`**, **`Dirección`**, **`Investigación`**, **`Redacción`**, **`Recepción y café`**, **`Sala de juntas`** y **`Publicación`** para enfocar la cámara suavemente sobre un área específica.
- **Controles de escena:** usa **`Girar 360°`** para rotación orbital continua y **`Modo noche`** para atenuar la iluminación general y encender lámparas de escritorio, monitores y zócalos cálidos (la preferencia queda guardada).
- **Interacción en vivo:** haz clic sobre cualquier especialista en 3D para abrir su chat directo. Durante una investigación verás sobre cada especialista su estado actual (`INVESTIGANDO`, `VERIFICANDO`, `REDACTANDO`, etc.) y el traslado físico del dossier por el pasillo central entre departamentos.
- **Cinta de etapas (`Flujo de trabajo`):** debajo de la maqueta 3D aparecen las 10 píldoras numeradas del flujo (`1 Encargo` … `10 Traducción`). En cuanto una etapa pasa a verde, puedes hacer clic en su píldora para leer el documento resultante.

---

## 4. Pestaña «Chat»: Consulta Directa, Archivos Adjuntos y Voz

El panel derecho se abre por defecto en la pestaña **`Chat`** para conversar individualmente con cualquiera de los 8 especialistas.

### 4.1 Selección de especialista y comandos rápidos
- Pulsa cualquiera de las **8 fichas superiores** (`DIRECCIÓN`, `COORDINACIÓN`, `INVESTIGACIÓN`, `VERIFICACIÓN`, `SÍNTESIS`, `REDACCIÓN`, `MAQUETACIÓN`, `PRESENTACIÓN`) o haz clic sobre la persona en la oficina 3D.
- Cada especialista recuerda su historial (hasta 60 turnos persistidos) y recibe automáticamente el **contexto real del caso activo** (etapas, registros de PubMed recuperados, veredicto de verificación y documentos de apoyo).
- **Menciones rápidas `@`:** escribe `@revisora ¿qué estudio tiene mayor riesgo de sesgo?` o `@lucia propón 3 títulos` para redirigir tu consulta a otro miembro sin cambiar manualmente de ficha.
- **Atajo `/investigar`:** escribe `/investigar eficacia de faricimab vs aflibercept en EMD` para abrir y lanzar directamente un caso completo desde el chat.
- Encima de la caja de escritura dispones de **3 sugerencias rápidas** adaptadas al rol del especialista activo, además de los botones **`Ver perfil`** y **`Borrar`** conversación.

### 4.2 Archivos adjuntos multimodales en el Chat (`v2.0.0`)
Puedes entregar archivos directamente en un turno de conversación de tres maneras:
1. Haciendo clic en el botón **`Adjuntar`** (o menú **`Archivo → Adjuntar archivo al chat…` / `⌘O`**).
2. **Arrastrando y soltando** archivos directamente sobre el panel del Chat.
3. **Pegando desde el portapapeles (`⌘V`)** capturas de pantalla o imágenes clínicas en el cuadro de mensaje.

- **Capacidad y formatos:** hasta **8 archivos por mensaje** y **30 MB por archivo**.
  - **Visión multimodal directa (Gemini):** imágenes clínicas (`PNG`, `JPG`, `JPEG`, `WEBP`, `GIF` — como cortes de OCT, retinografías, biometrías o tablas capturadas) y documentos `PDF` (`≤ 18 MB`, incluyendo páginas escaneadas o con gráficos).
  - **Extracción estructurada de texto:** `PDF` (`pdftotext`), Word y texto enriquecido (`DOCX`, `DOC`, `RTF`, `ODT`, `HTML`), hojas de cálculo (`XLSX`, `CSV`, `TSV`), presentaciones (`PPTX`), gestores bibliográficos (`BIB`, `RIS`, `NBIB`) y texto técnico (`TXT`, `MD`, `JSON`, `XML`, `TEX`, `YAML`).
- **Bandeja previa al envío:** antes de pulsar **`Enviar`**, verás las miniaturas/etiquetas de tus archivos, podrás quitar cualquiera con `✕` o marcar la casilla **`Guardar también en Biblioteca`** para que el archivo quede además indexado permanentemente como `[DOC:n]` para futuros casos.

### 4.3 Comunicación bidireccional por voz (`v2.0.0`)
La cápsula unificada de entrada y la barra superior de voz permiten conversar hablándole a cada especialista:

1. **Dictar por micrófono (`Dictar` o `⇧⌘M`):**
   - Pulsa **`Dictar`** en la barra inferior del cuadro de texto. En el primer uso, macOS solicitará permiso de micrófono.
   - Aparecerá la barra roja **`● Grabando`** con cronómetro, **vúmetro en vivo de 12 barras** y vista previa de voz. Habla con naturalidad incluyendo siglas oftalmológicas (`SLT`, `MIGS`, `GATT`, `OCTA`, `anti-VEGF`, `PMID`, etc.).
   - Pulsa **`Transcribir ▸`** (o de nuevo el botón de micrófono) para que Gemini transcriba con precisión médica tu consulta y la envíe al especialista (o **`Cancelar`** para descartar el audio). Si ya tenías texto escrito en la caja, el dictado se añade a continuación para que puedas revisarlo antes de enviar.
2. **Respuestas habladas con 8 voces diferenciadas:**
   - **`Voz OFF / Voz ON`:** activa o desactiva la lectura automática en voz alta de cada respuesta nueva del especialista (al usar el micrófono se activa automáticamente). Cada uno de los 8 miembros responde con su propia voz femenina o masculina asignada.
   - **`Continuo`:** modo conversación manos libres; en cuanto el especialista termina de hablar, la Oficina vuelve a abrir el micrófono automáticamente (~0,9 s después) para tu siguiente réplica.
   - **`Silenciar`:** aparece mientras un especialista está hablando y detiene la locución al instante.
   - **Botón `Escuchar` en cada burbuja:** cada mensaje recibido incluye en su esquina superior derecha el botón **`Escuchar`** para reproducir esa respuesta puntual cuando quieras, incluso con `Voz OFF`.

---

## 5. Pestaña «Caso»: Abrir, Auditar y Exportar una Investigación

En la pestaña **`Caso`** gestionas el ciclo completo de producción científica:

### 5.1 Formulario «Abrir un caso»
1. **Tema de investigación:** describe con claridad clínica el tema o comparación (ej. *«Trabeculoplastia láser selectiva (SLT) frente a colirios de prostaglandinas como primera línea en glaucoma primario de ángulo abierto»*).
2. **Revista objetivo:** elige una revista sugerida (`Ophthalmology`, `JAMA Ophthalmology`, `American Journal of Ophthalmology`, `British Journal of Ophthalmology`, `IOVS`, `Retina`, `Cornea`, `Journal of Glaucoma`, `Archivos de la Sociedad Española de Oftalmología`, etc.) o escribe cualquier otra.
3. **Idioma principal:** elige **`Inglés`** o **`Español`** para el manuscrito, la maquetación y las diapositivas. **Nota:** al finalizar, la etapa 10 (**Traducción**) generará siempre la versión equivalente de las 9 entregas en el otro idioma.
4. **Años a revisar (`1–20`, por defecto `5`)** y **Nº máx. de artículos (`4–25`, por defecto `12`)**.
5. **Usar la biblioteca de apoyo en este caso:** déjala marcada si deseas que el equipo incorpore fragmentos relevantes de tus documentos activos en `Biblioteca` citándolos aparte como `[DOC:n]`.
6. Pulsa **`Abrir caso ▸`**.

### 5.2 Ejecución en vivo y control de calidad de la Revisora
El panel **`Caso actual`** muestra el avance en vivo de las **10 etapas**:
1. **Encargo** (*Elena Varga*): define pregunta clínica, tipo de artículo, público lector y riesgos de sesgo.
2. **Asignación** (*Marcos Ibarra*): estructura la matriz `PICO` y genera la ecuación exacta `pubmed_query` con términos `[MeSH Terms]` y `[tiab]` más una `fallback_query`.
3. **Investigación** (*Dr. Íñigo Salas*): consulta PubMed en tiempo real, guarda `02b-registros-pubmed.md` y redacta el dossier citando exclusivamente los `PMID` recuperados (y `[DOC:n]` si aplica).
4. **Verificación** (*Dra. Renata Cruz*): recibe el resultado de la **auditoría automática de citas** (que detecta cualquier `PMID` o `DOC` inexistente) y contrasta afirmación por afirmación contra los *abstracts* originales.
   - Si emite `VEREDICTO: REVISAR`, devuelve el dossier a Íñigo Salas para rehacerlo (hasta **2 rondas automáticas de corrección**).
   - Si tras 2 rondas persisten problemas críticos, el caso se pausa en estado **`ESPERA DECISIÓN`** (`needs_human`) y te muestra dos botones: **`Continuar de todos modos`** (excluyendo en Síntesis lo no respaldado y dejando aviso explícito) o **`Descartar caso`**.
5. **Síntesis** (*Tomás Weil*): mensajes clave, resumen ejecutivo, tabla de evidencia, grado de certeza y brechas.
6. **Redacción** (*Lucía Ferrer*): manuscrito completo estilo paper con citas numéricas Vancouver `[1]` incluyendo `PMID`, marcadores `[CORCHETES]` para datos de autoría/ética y apartado separado para material de apoyo `[DOC:n]`.
7. **Maquetación** (*Dante Rojas*, en paralelo): adapta secciones, columnas, tipografía, lista de verificación (`PRISMA`/`CONSORT`/`STROBE`) y genera `manuscrito-maquetado.<es|en>.html`.
8. **Presentación** (*Camila Duarte*, en paralelo): mazo de 12 a 16 diapositivas con notas del orador y archivo autónomo `presentacion.<es|en>.html`.
9. **Cierre** (*Elena Varga*): dictamen ejecutivo de salida, 5 tareas obligatorias para el autor humano antes del envío a revista y riesgos residuales.
10. **Traducción** (*Lucía Ferrer*): traduce en paralelo las 9 entregas para garantizar paridad completa **Español / English**, verificando que no se haya perdido ningún `PMID` en la traducción.

### 5.3 Visor de entregables, impresión PDF y diapositivas
Al pulsar **`Ver`** en cualquier etapa completada:
- Cambia al instante entre **`Español`** y **`English`**.
- Usa **`Preguntar a <Especialista>`** para saltar al chat con el autor de esa entrega, **`Copiar`** al portapapeles o **`Descargar .md`**.
- En **Maquetación**, dispones de vista previa maquetada, **`Abrir / imprimir PDF`** (para guardar como PDF A4 limpio desde el diálogo de impresión) y **`Descargar HTML`** (que en la app nativa abre el diálogo `NSSavePanel` de macOS y muestra el archivo descargado en Finder).
- En **Presentación**, navega las diapositivas interactivas (con flechas `← / →`, tecla `N` para mostrar/ocultar notas del orador y tecla `F` para pantalla completa) o descarga el HTML autónomo para exponer sin conexión.

---

## 6. Pestañas «Equipo», «Biblioteca» y «Agenda»

### 6.1 Pestaña «Equipo»
Muestra las tarjetas de los 8 especialistas. Al abrir cualquiera puedes consultar su biografía académica y perfil editorial, qué insumos recibe, qué entregables produce, sus métricas de participación en tus casos históricos y un botón directo para conversar con esa persona.

### 6.2 Pestaña «Biblioteca» (Material propio `[DOC:n]`)
Permite cargar documentación interna del investigador (protocolos quirúrgicos, tablas anonimizadas de resultados, borradores previos o guías locales, hasta **40 MB por archivo**):
- Usa **`Adjuntar archivos`**, **`Adjuntar carpeta`** (sube directorios completos respetando subcarpetas) o arrastra archivos a la zona punteada.
- Activa o desactiva documentos individuales con su casilla (o usa **`Activar todos`** / **`Desactivar todos`**) y pulsa **`Ver`** para inspeccionar exactamente el texto extraído que leen los agentes.
- **Separación epistemológica estricta:** el material de Biblioteca jamás recibe un `PMID` falso ni se mezcla con evidencia revisada por pares; se cita siempre como `[DOC:n]` y se lista en una sección independiente del manuscrito.

### 6.3 Pestaña «Agenda» (Investigaciones recurrentes)
Permite automatizar revisiones periódicas de vigilancia científica:
1. Indica **Tema**, **Frecuencia** (`Diaria` o `Semanal` eligiendo día de la semana), **Hora** (`HH:MM`), **Revista** e **Idioma**, y pulsa **`Añadir a la agenda`**.
2. En **Agenda activa** puedes lanzar cualquier tarea de inmediato con **`Ejecutar ya`**, **`Pausar / Activar`** o eliminarla con **`✕`**.
3. El planificador revisa la agenda cada 30 segundos y lanza los casos programados mientras la aplicación o el servidor local estén abiertos.

---

## 7. Atajos de Teclado Nativos en macOS (`Oficina de Investigación.app`)

| Atajo | Acción |
|---|---|
| `⌘,` | Abrir ventana **Conectar cuenta de Google…** |
| `⌘O` | **Adjuntar archivo al chat…** |
| `⇧⌘M` | **Hablar por micrófono** (iniciar / finalizar dictado en el chat) |
| `⌘V` | Pegar texto, clave de Google o **imagen/archivo directamente como adjunto** en el chat |
| `Enter` / `⇧Enter` | Enviar mensaje en el chat / insertar salto de línea |
| `⇧⌘B` | Abrir la sesión actual en el navegador externo del sistema |
| `⌘R` | Recargar la interfaz de la Oficina |
| `⌘+` / `⌘-` / `⌘0` | Acercar, alejar o restablecer el zoom de la interfaz |
| `⌃⌘F` | Alternar pantalla completa en macOS |
| `Esc` | Cerrar visor de documentos o diálogo de confirmación |
