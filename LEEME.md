# Herbario vivo

Generador 3D fotorrealista de árboles, árboles frutales, hongos, verduras y hortalizas, hierbas y plantas medicinales, plantas, flores y enredaderas (76 especies en 12 categorías), hecho con three.js 0.147.

## Cómo abrirlo
Descomprime la carpeta completa y abre `index.html` con Chrome, Edge, Firefox o Safari.
No necesita instalación ni internet (sin conexión cambian solo las tipografías).

## Cómo modificarlo
Edita los archivos de `src/` y ejecuta `python build.py` para regenerar `index.html`.

| Archivo | Contenido |
|---|---|
| 00_util.js | azar con semilla y ruido |
| 10_textures.js | texturas PBR de hojas, pétalos, cortezas (512–1024 px adaptativo según calidad) con relieve de fisuras y suelos (pradera, bosque, desierto, humedal, huerta y bosque encantado) |
| 15_textures_extra.js | texturas PBR de frutas, verduras, hortalizas y hongos (albedo, normal y rugosidad) |
| 16_textures_fantasy.js | texturas PBR bioluminiscentes con mapas emisivos selectivos (cortezas mágicas, setas gigantes, glicinia arcana, loto amatista y helechos luminosos) |
| 20_geometry.js | tallos, hojas, revolución orgánica esculpida y marcas jerárquicas de brote |
| 30_materials.js | materiales PBR físicos estilo MaterialX/OpenPBR (Oren-Nayar, SSS de terminador, micro-fuzz, micro-relieve, emisivo pulsante), crecimiento universal, estados marchito/corrompido con ola de purificación, viento y nieve |
| 40_trees.js | árboles de hoja ancha, sauce, limonero y cerezo |
| 45_conifer_palm.js | pino, ciprés y palmera |
| 50_plants.js | helecho, monstera, agave y bambú |
| 55_flowers.js | girasol, lavanda, amapola y catálogo de especies |
| 56_fruit_trees.js | árboles frutales (manzano, naranjo, melocotonero, peral, higuera) |
| 57_vines.js | enredaderas y objetos que trepan |
| 58_fungi.js | hongos (amanita, boletus, rebozuelo, shiitake, seta de ostra y colmenilla) |
| 59_vegetables.js | verduras y hortalizas (tomatera, pimiento, berenjena, calabaza, zanahoria, repollo, brócoli y maíz) con etapa de floración primaveral |
| 59b_fantasy.js | fantasía y bosque encantado (mycena luminiscente, setas de hadas, árbol trenzado, glicinia arcana, loto amatista, árbol de las almas, roble de cristal, helecho estelar, flor de luna y espiral de Pandora) |
| 59c_biomes_extra.js | 16 especies extra: desierto y suculentas (saguaro, nopal, árbol de Josué, aloe), arbustos (hortensia, zarzamora, enebro, rosal), acuáticas (espadaña, nenúfar, papiro, hierba de la Pampa) y árboles singulares (abeto alpino, baobab, secuoya, bonsái) |
| 59d_herbs_medicinal.js | 8 hierbas aromáticas y plantas medicinales (romero, menta piperita, albahaca, manzanilla, tomillo, salvia oficial, caléndula y equinácea púrpura) con fases jerárquicas de crecimiento y floración estacional |
| 60_world.js | cielo, iluminación IBL con dosel, suelos por bioma (pradera, bosque, huerta, desierto, humedal y bosque encantado), hierba, musgo y partículas |
| 70_post.js | SSAO adaptativo a escala macro/paisaje, desenfoque DSLR, resplandor y color ACES |
| 80_app.js | cámara macro/paisaje, modo Ultra, controles de estado/recuperación y exportación PNG, GLB PBR animado («Recuperacion», «Crecimiento» y «Viento»), MaterialX (.mtlx) y escena espectral Mitsuba 3 (.zip) |
| 85_export_packs.js | generador multi-LOD (LOD0/LOD1/LOD2 + Billboard Impostor de 3 vistas con dilatación pull-push y mapa de normales), empaquetado PBR (ORM + NormalDX/GL), OBJ+MTL y packs listos para Unity, Unreal 5, Godot 4 y Blender 4+ |
| 88_studio_ui.js | interfaz profesional tipo estudio / SpeedTree: biblioteca filtrable de 76 especies, Outliner de partes, barra de sombreado (PBR / Estilizado / Normales / Malla), vista previa en vivo de LODs, Timeline inferior, cámara rápida y recetas JSON |
| page.html | workspace de estudio de 3 paneles (tema oscuro por defecto y claro opcional) |

`lib/` contiene three.js (licencia MIT, ver `LICENSE-three.txt`).
