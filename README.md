# Herbario vivo STUDIO

**Estudio 3D procedural de vegetación fotorrealista y de fantasía** (68 especies en 11 categorías), construido con Three.js 0.147 y empaquetado como aplicación de escritorio nativa para Windows con **Tauri v2 (Rust + WebView2)**.

## Ejecución rápida

### 1. Aplicación de escritorio Windows (portable, 3,48 MB)
Ejecuta directamente [`HerbarioVivoStudio.exe`](./HerbarioVivoStudio.exe): no requiere instalación ni internet, incluye barra de menús nativa (*Archivo / Vista / Ejemplar*) y diálogos nativos de Windows («Guardar como…») para todos los formatos de exportación.

### 2. Modo navegador (100 % offline)
Abre [`index.html`](./index.html) en Chrome, Edge, Firefox o Safari.

---

## Características principales

- **68 especies botánicas procedurales** organizadas en 11 categorías con buscador y filtros:
  - **Árboles**: roble, olivo, arce, abedul, sauce llorón, pino piñonero, ciprés, palmera datilera, abeto alpino, **baobab africano** (*Adansonia digitata*), **secuoya gigante** (*Sequoiadendron giganteum*).
  - **Árboles frutales**: cerezo, limonero, manzano, naranjo, melocotonero, peral, higuera.
  - **Fantasía y bosque encantado**: *Mycena* luminiscente, setas de hadas, árbol trenzado, glicinia arcana, loto amatista, árbol de las almas, roble de cristal, helecho estelar, flor de luna y espiral de Pandora (con bioluminiscencia pulsante).
  - **Hongos**: *Amanita muscaria*, *Boletus edulis*, rebozuelo, shiitake, seta de ostra, colmenilla.
  - **Verduras y hortalizas**: tomatera, pimiento, berenjena, calabaza, zanahoria, repollo, brócoli, maíz.
  - **Desierto y suculentas**: **cactus saguaro** (*Carnegiea gigantea*), nopal/chumbera, árbol de Josué, aloe vera.
  - **Arbustos y matorrales**: hortensia, zarzamora, enebro alpino, rosal de jardín.
  - **Acuáticas y ribera**: espadaña, nenúfar blanco, papiro egipcio, hierba de la Pampa.
  - **Plantas, flores y enredaderas**: helecho, monstera, agave, bambú, bonsái de arce japonés, girasol, lavanda, amapola y trepadoras sobre soportes 3D.
- **Interfaz de estudio de 3 paneles (estilo SpeedTree)**:
  - Dock izquierdo con **Biblioteca (68)** filtrable y **Outliner** de partes con visibilidad y recuento de triángulos por malla.
  - Barra superior con modos de sombreado (**PBR**, **Estilizado**, **Normales**, **Malla**), vista previa en vivo de **LOD0 / LOD1 / LOD2 / Billboard Impostor**, guardado/carga de recetas **`.herbario.json`** y telemetría en tiempo real.
  - Timeline inferior interactivo para **Crecimiento**, **Purificación** (*Sano / Marchito / Corrompido* con ola animada de recuperación) y **Viento**.
- **Materiales PBR físicos y postprocesado**:
  - Sombreado Oren-Nayar, SSS de terminador en hojas, micro-relieve y cortezas procedurales 512–1024 px con mapas de normales y rugosidad.
  - SSAO adaptativo a escala macro/paisaje, desenfoque DSLR, bloom y tone-mapping ACES.
- **Exportación profesional multi-motor**:
  - **glTF 2.0 (`.glb`) animado** con clips estándar `Crecimiento` (Morph Targets / Shape Keys), `Viento` (TRS en bucle) y `Recuperacion`.
  - **Multi-LOD `.glb`** (`LOD0 / LOD1 / LOD2` + **Billboard Impostor** de 3 vistas con dilatación pull-push y mapa de normales tangente).
  - **Packs listos para motor (`.zip`)**: **Unity**, **Unreal Engine 5** (ORM + Normal DirectX `-Y`), **Godot 4**, **Blender 4+** y **OBJ + MTL + PBR**.
  - **MaterialX (`.mtlx` + PBR)** y escena espectral **Mitsuba 3 (`.zip` con `scene.xml` 3.0.0, mallas `.ply` binarias y `render_mitsuba.py`)**.

---

## Compilación y desarrollo

### Regenerar `index.html` (web)
```powershell
python build.py
```

### Modo desarrollo escritorio (Tauri v2)
```powershell
python build_desktop.py --dev
```

### Recompilar el ejecutable portable `HerbarioVivoStudio.exe`
Requiere Python 3, Rust (`cargo`) y Visual Studio Build Tools (detectado automáticamente por `build_desktop.py`):
```powershell
python build_desktop.py
```

## Estructura del proyecto

| Ruta | Contenido |
|---|---|
| `src/` | Código fuente modular del generador botánico, shaders PBR, exportadores y estudio UI |
| `src-tauri/` | Backend nativo Rust / Tauri v2 (menús de estudio, diálogos Win32 de guardado/apertura, icono embebido) |
| `lib/` | Three.js 0.147 y cargadores/exportadores (licencia MIT, ver `lib/LICENSE-three.txt`) |
| `build.py` | Empaquetador de `src/` → `index.html` |
| `build_desktop.py` | Compilador automático de `HerbarioVivoStudio.exe` portable y modo `--dev` |
| `index.html` | Versión web autocontenida 100 % offline |
| `HerbarioVivoStudio.exe` | Ejecutable portable de escritorio para Windows (Tauri v2) |
