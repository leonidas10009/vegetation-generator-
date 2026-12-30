#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::sync::Mutex;

use tauri::ipc::{InvokeBody, Request};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{Manager, State};

struct AppState {
    last_dir: Mutex<Option<PathBuf>>,
    last_file: Mutex<Option<PathBuf>>,
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(hi), Some(lo)) = (
                (bytes[i + 1] as char).to_digit(16),
                (bytes[i + 2] as char).to_digit(16),
            ) {
                out.push(((hi << 4) | lo) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn filter_for_filename(filename: &str) -> (&'static str, &'static [&'static str]) {
    let low = filename.to_ascii_lowercase();
    if low.ends_with(".glb") {
        ("Modelo 3D glTF binario (.glb)", &["glb"])
    } else if low.ends_with(".zip") {
        ("Paquete comprimido (.zip)", &["zip"])
    } else if low.ends_with(".png") {
        ("Imagen PNG (.png)", &["png"])
    } else if low.ends_with(".json") {
        ("Receta Herbario (.json)", &["json"])
    } else {
        ("Todos los archivos", &["*"])
    }
}

#[tauri::command]
async fn save_binary_file(
    req: Request<'_>,
    state: State<'_, AppState>,
) -> Result<Option<String>, String> {
    let data: Vec<u8> = match req.body() {
        InvokeBody::Raw(bytes) => bytes.clone(),
        InvokeBody::Json(_) => return Err("Se esperaban bytes binarios".to_string()),
    };
    let raw_name = req
        .headers()
        .get("x-filename")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("herbario-export.bin");
    let filename = percent_decode(raw_name);
    let initial_dir = state.last_dir.lock().ok().and_then(|g| g.clone());

    let picked = tauri::async_runtime::spawn_blocking(move || {
        let (label, exts) = filter_for_filename(&filename);
        let mut dlg = rfd::FileDialog::new()
            .set_title("Guardar archivo — Herbario vivo STUDIO")
            .set_file_name(&filename)
            .add_filter(label, exts);
        if let Some(dir) = initial_dir {
            if dir.exists() {
                dlg = dlg.set_directory(dir);
            }
        }
        dlg.save_file()
    })
    .await
    .map_err(|e| format!("Error abriendo diálogo: {e}"))?;

    let Some(path) = picked else {
        return Ok(None);
    };

    let write_path = path.clone();
    tauri::async_runtime::spawn_blocking(move || fs::write(&write_path, &data))
        .await
        .map_err(|e| format!("Error de hilo al escribir: {e}"))?
        .map_err(|e| format!("No se pudo escribir el archivo: {e}"))?;

    if let Some(parent) = path.parent() {
        if let Ok(mut g) = state.last_dir.lock() {
            *g = Some(parent.to_path_buf());
        }
    }
    if let Ok(mut g) = state.last_file.lock() {
        *g = Some(path.clone());
    }

    Ok(Some(path.to_string_lossy().into_owned()))
}

#[tauri::command]
async fn open_recipe_file(state: State<'_, AppState>) -> Result<Option<String>, String> {
    let initial_dir = state.last_dir.lock().ok().and_then(|g| g.clone());
    let picked = tauri::async_runtime::spawn_blocking(move || {
        let mut dlg = rfd::FileDialog::new()
            .set_title("Abrir receta botánica (.json)")
            .add_filter("Receta Herbario (.json)", &["json"]);
        if let Some(dir) = initial_dir {
            if dir.exists() {
                dlg = dlg.set_directory(dir);
            }
        }
        dlg.pick_file()
    })
    .await
    .map_err(|e| format!("Error abriendo diálogo: {e}"))?;

    let Some(path) = picked else {
        return Ok(None);
    };
    if let Some(parent) = path.parent() {
        if let Ok(mut g) = state.last_dir.lock() {
            *g = Some(parent.to_path_buf());
        }
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("No se pudo leer la receta: {e}"))?;
    Ok(Some(content))
}

#[tauri::command]
fn open_last_export_folder(state: State<'_, AppState>) -> Result<bool, String> {
    let last_file = state.last_file.lock().ok().and_then(|g| g.clone());
    let last_dir = state.last_dir.lock().ok().and_then(|g| g.clone());

    if let Some(f) = last_file {
        if f.exists() {
            Command::new("explorer.exe")
                .arg(format!("/select,{}", f.display()))
                .spawn()
                .map_err(|e| format!("No se pudo abrir el Explorador: {e}"))?;
            return Ok(true);
        }
    }
    if let Some(d) = last_dir {
        if d.exists() {
            Command::new("explorer.exe")
                .arg(d)
                .spawn()
                .map_err(|e| format!("No se pudo abrir el Explorador: {e}"))?;
            return Ok(true);
        }
    }
    Ok(false)
}

fn dispatch_js(app: &tauri::AppHandle, action: &str) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.eval(&format!(
            "window.__studioMenuAction && window.__studioMenuAction('{action}');"
        ));
    }
}

fn main() {
    tauri::Builder::default()
        .manage(AppState {
            last_dir: Mutex::new(None),
            last_file: Mutex::new(None),
        })
        .setup(|app| {
            let file_menu = Submenu::with_items(
                app,
                "Archivo",
                true,
                &[
                    &MenuItem::with_id(app, "open_recipe", "Abrir receta (.json)…", true, Some("CmdOrCtrl+O"))?,
                    &MenuItem::with_id(app, "save_recipe", "Guardar receta (.json)…", true, Some("CmdOrCtrl+S"))?,
                    &PredefinedMenuItem::separator(app)?,
                    &MenuItem::with_id(app, "export_photo", "Exportar foto PNG…", true, Some("CmdOrCtrl+Shift+P"))?,
                    &MenuItem::with_id(app, "export_glb", "Exportar modelo GLB…", true, Some("CmdOrCtrl+E"))?,
                    &MenuItem::with_id(app, "open_folder", "Abrir última carpeta exportada", true, None::<&str>)?,
                    &PredefinedMenuItem::separator(app)?,
                    &MenuItem::with_id(app, "quit", "Salir", true, Some("Alt+F4"))?,
                ],
            )?;

            let view_menu = Submenu::with_items(
                app,
                "Vista",
                true,
                &[
                    &MenuItem::with_id(app, "cam_frame", "Encuadrar ejemplar", true, Some("F"))?,
                    &PredefinedMenuItem::separator(app)?,
                    &MenuItem::with_id(app, "shade_pbr", "Sombreado PBR", true, None::<&str>)?,
                    &MenuItem::with_id(app, "shade_stylized", "Sombreado Estilizado", true, None::<&str>)?,
                    &MenuItem::with_id(app, "shade_normals", "Inspección de Normales", true, None::<&str>)?,
                    &MenuItem::with_id(app, "shade_wire", "Vista Malla (Wireframe)", true, None::<&str>)?,
                    &PredefinedMenuItem::separator(app)?,
                    &MenuItem::with_id(app, "toggle_theme", "Alternar tema Claro / Oscuro", true, None::<&str>)?,
                    &MenuItem::with_id(app, "fullscreen", "Pantalla completa", true, Some("F11"))?,
                ],
            )?;

            let plant_menu = Submenu::with_items(
                app,
                "Ejemplar",
                true,
                &[
                    &MenuItem::with_id(app, "regen", "Cultivar otro ejemplar (nueva semilla)", true, Some("CmdOrCtrl+R"))?,
                    &MenuItem::with_id(app, "play_growth", "Reproducir / Pausar crecimiento", true, None::<&str>)?,
                ],
            )?;

            let menu = Menu::with_items(app, &[&file_menu, &view_menu, &plant_menu])?;
            app.set_menu(menu)?;

            app.on_menu_event(|app, event| {
                let id = event.id().as_ref();
                match id {
                    "quit" => app.exit(0),
                    "open_folder" => {
                        let st = app.state::<AppState>();
                        let _ = open_last_export_folder(st);
                    }
                    "fullscreen" => {
                        if let Some(win) = app.get_webview_window("main") {
                            if let Ok(fs) = win.is_fullscreen() {
                                let _ = win.set_fullscreen(!fs);
                            }
                        }
                    }
                    other => dispatch_js(app, other),
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            save_binary_file,
            open_recipe_file,
            open_last_export_folder
        ])
        .run(tauri::generate_context!())
        .expect("Error ejecutando Herbario vivo STUDIO");
}
