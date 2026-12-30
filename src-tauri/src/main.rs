// work assistant desktop app.
// it shows the same app as app/index.html, and saves your boards as markdown files in one folder you pick
// (iCloud Drive, OneDrive, or the data/ folder serve.py uses). app/js/folder.js writes the files, through the
// few small commands below. every path they get is checked to stay inside that folder.
// no server, no shell, no other files. the one network call: asking github for a newer signed version of the app
// (update_check below). your boards never leave your folder.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::menu::{Menu, MenuItemBuilder, MenuItemKind, SubmenuBuilder};
use tauri::{AppHandle, Manager, State, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_updater::{Update, UpdaterExt};

struct Folder(Mutex<Option<PathBuf>>);
struct Windows(Mutex<u32>);
// the newer version the last check found. "update now" installs exactly this one
struct Found(Mutex<Option<Update>>);

type Res<T> = Result<T, String>;
fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

// ---------- the folder you picked, remembered in the app's own settings folder
fn config_file(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("folder.txt"))
}
fn saved_folder(app: &AppHandle) -> Option<PathBuf> {
    let p = PathBuf::from(fs::read_to_string(config_file(app)?).ok()?.trim());
    if p.is_absolute() && p.is_dir() {
        Some(p)
    } else {
        None
    }
}
fn root(st: &State<Folder>) -> Res<PathBuf> {
    st.0.lock().unwrap().clone().ok_or_else(|| "no folder chosen yet".to_string())
}

// a path from the page must be plain names (no "..", no "/" at the start) and must land inside the folder,
// also after following links
fn resolve(root: &Path, rel: &str) -> Res<PathBuf> {
    let p = Path::new(rel);
    if rel.contains('\\') || p.components().any(|c| !matches!(c, Component::Normal(_))) {
        return Err(format!("not allowed: {rel}"));
    }
    let full = root.join(p);
    let croot = fs::canonicalize(root).map_err(|e| format!("your folder can't be opened: {e}"))?;
    let mut have = full.clone();
    while fs::symlink_metadata(&have).is_err() {
        if !have.pop() {
            return Err(format!("not allowed: {rel}"));
        }
    }
    if !fs::canonicalize(&have).map_err(err)?.starts_with(&croot) {
        return Err(format!("outside your folder: {rel}"));
    }
    Ok(full)
}

fn stamp(m: &fs::Metadata) -> String {
    let t = m.modified().ok().and_then(|t| t.duration_since(UNIX_EPOCH).ok()).map(|d| d.as_nanos()).unwrap_or(0);
    format!("{}:{}", t, m.len())
}

// ---------- the file commands app/js/folder.js uses
#[derive(Serialize)]
struct ReadOut {
    stamp: String,
    same: bool,
    text: Option<String>,
    bad: bool,
}

// the file's text, or nothing when it is missing. when stamp says the page already has this version, no text is sent
#[tauri::command]
async fn fs_read(st: State<'_, Folder>, rel: String, stamp: Option<String>) -> Res<Option<ReadOut>> {
    let p = resolve(&root(&st)?, &rel)?;
    let m = match fs::metadata(&p) {
        Ok(m) if m.is_file() => m,
        _ => return Ok(None),
    };
    let s = self::stamp(&m);
    if stamp.as_deref() == Some(s.as_str()) {
        return Ok(Some(ReadOut { stamp: s, same: true, text: None, bad: false }));
    }
    let bytes = match fs::read(&p) {
        Ok(b) => b,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(err(e)),
    };
    Ok(Some(match String::from_utf8(bytes) {
        Ok(t) => ReadOut { stamp: s, same: false, text: Some(t), bad: false },
        Err(_) => ReadOut { stamp: s, same: false, text: None, bad: true },
    }))
}

// write to a temp file next to it, then swap it in, so a file is never half written (icloud and onedrive sync it whole)
#[tauri::command]
async fn fs_write(st: State<'_, Folder>, rel: String, text: String) -> Res<()> {
    let p = resolve(&root(&st)?, &rel)?;
    let dir = p.parent().ok_or("bad path")?;
    fs::create_dir_all(dir).map_err(err)?;
    let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    let tmp = dir.join(format!(".tmp-{}-{}.part", std::process::id(), nanos));
    let out = (|| -> std::io::Result<()> {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(text.as_bytes())?;
        f.sync_all()?;
        fs::rename(&tmp, &p)
    })();
    if out.is_err() {
        let _ = fs::remove_file(&tmp);
    }
    out.map_err(err)
}

#[derive(Serialize)]
struct Entry {
    name: String,
    dir: bool,
}

#[tauri::command]
async fn fs_list(st: State<'_, Folder>, rel: String) -> Res<Vec<Entry>> {
    let p = resolve(&root(&st)?, &rel)?;
    let Ok(rd) = fs::read_dir(&p) else { return Ok(vec![]) };
    Ok(rd
        .flatten()
        .filter_map(|e| {
            let name = e.file_name().into_string().ok()?;
            let dir = fs::metadata(e.path()).map(|m| m.is_dir()).unwrap_or(false);
            Some(Entry { name, dir })
        })
        .collect())
}

#[tauri::command]
async fn fs_exists(st: State<'_, Folder>, rel: String) -> Res<bool> {
    Ok(resolve(&root(&st)?, &rel)?.exists())
}

// removes one file, never a folder. deleted cards and boards are moved to trash/ instead (fs_move)
#[tauri::command]
async fn fs_remove(st: State<'_, Folder>, rel: String) -> Res<()> {
    fs::remove_file(resolve(&root(&st)?, &rel)?).map_err(err)
}

#[tauri::command]
async fn fs_move(st: State<'_, Folder>, from: String, to: String) -> Res<()> {
    let r = root(&st)?;
    let (a, b) = (resolve(&r, &from)?, resolve(&r, &to)?);
    if b.exists() {
        return Err(format!("already there: {to}"));
    }
    if let Some(d) = b.parent() {
        fs::create_dir_all(d).map_err(err)?;
    }
    fs::rename(a, b).map_err(err)
}

#[tauri::command]
async fn fs_mkdir(st: State<'_, Folder>, rel: String) -> Res<()> {
    fs::create_dir_all(resolve(&root(&st)?, &rel)?).map_err(err)
}

#[tauri::command]
async fn choose_folder(app: AppHandle) -> Res<bool> {
    tauri::async_runtime::spawn_blocking(move || pick_folder(&app)).await.map_err(err)?
}

// ---------- windows
// ---------- updates. github keeps latest.json on the newest release (the "mac app" workflow makes it).
// the update is only installed when its signature matches the public key in tauri.conf.json, so nobody can slip in a fake one.
// your cards live in your folder, not in the app, so an update never touches them.
#[derive(Serialize)]
struct UpdateState {
    current: String,
    version: Option<String>,
    notes: Option<String>,
}

#[tauri::command]
async fn update_check(app: AppHandle, found: State<'_, Found>) -> Res<UpdateState> {
    let current = app.package_info().version.to_string();
    let new = app.updater().map_err(err)?.check().await.map_err(err)?;
    // for a few minutes after a release github can still hand out the old list. so once a newer version was seen,
    // "nothing new" doesn't hide it again
    let mut f = found.0.lock().unwrap();
    if new.is_some() {
        *f = new;
    }
    let version = f.as_ref().map(|u| u.version.clone());
    let notes = f.as_ref().and_then(|u| u.body.clone());
    Ok(UpdateState { current, version, notes })
}

// downloads, checks the signature, swaps the app, then restarts it. it takes the version the note showed, and does not
// ask github a second time: that second answer could be the old list, and then nothing got installed
#[tauri::command]
async fn update_install(app: AppHandle, found: State<'_, Found>) -> Res<()> {
    let seen = found.0.lock().unwrap().clone();
    let up = match seen {
        Some(u) => u,
        None => match app.updater().map_err(err)?.check().await.map_err(err)? {
            Some(u) => u,
            None => return Err("you already have the newest version".into()),
        },
    };
    up.download_and_install(|_, _| {}, || {}).await.map_err(err)?;
    // the normal restart waits for the window to shut down first. if that ever hangs, the old version would just keep
    // running, so after 10 seconds this does it the direct way
    let env = app.env();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(10));
        tauri::process::restart(&env)
    });
    app.restart();
}

fn pick_folder(app: &AppHandle) -> Res<bool> {
    let Some(picked) = app.dialog().file().set_title("Choose the folder for your boards").blocking_pick_folder() else {
        return Ok(false);
    };
    let path = picked.into_path().map_err(err)?;
    remember(app, &path)?;
    let state = app.state::<Folder>();
    let old = state.0.lock().unwrap().replace(path);
    if let Err(e) = open_main(app) {
        // the window that is still open shows the old folder, so its saves have to keep going there
        if let Some(o) = &old {
            let _ = remember(app, o);
        }
        *state.0.lock().unwrap() = old;
        return Err(e);
    }
    Ok(true)
}

fn remember(app: &AppHandle, path: &Path) -> Res<()> {
    if let Some(cf) = config_file(app) {
        if let Some(d) = cf.parent() {
            fs::create_dir_all(d).map_err(err)?;
        }
        fs::write(cf, path.to_string_lossy().as_bytes()).map_err(err)?;
    }
    Ok(())
}

// settings.json and "is this folder empty" go into the page before any of its scripts run,
// because the app reads its settings the moment it starts
fn open_main(app: &AppHandle) -> Res<()> {
    let folder = app.state::<Folder>().0.lock().unwrap().clone().ok_or("no folder chosen yet")?;
    let raw = fs::read_to_string(folder.join("settings.json")).ok();
    let mut settings = serde_json::Map::new();
    if let Some(serde_json::Value::Object(m)) = raw.as_deref().and_then(|t| serde_json::from_str(t).ok()) {
        for (k, v) in m {
            if v.is_string() {
                settings.insert(k, v);
            }
        }
    }
    let has_board = fs::read_dir(folder.join("boards"))
        .map(|rd| rd.flatten().any(|e| e.path().join("board.md").is_file()))
        .unwrap_or(false);
    let wins = app.state::<Windows>();
    let n = {
        let mut c = wins.0.lock().unwrap();
        *c += 1;
        *c
    };
    let boot = format!("{}-{}", SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0), n);
    let data = serde_json::json!({
        "folder": folder.to_string_lossy(),
        "settings": settings,
        "fresh": raw.is_none() && !has_board,
        "boot": boot,
        "version": app.package_info().version.to_string(),
    });
    let name = folder.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
    let label = format!("main-{n}");
    WebviewWindowBuilder::new(app, &label, WebviewUrl::App("index.html".into()))
        .title(format!("Work Assistant · {name}"))
        .inner_size(1280.0, 820.0)
        .min_inner_size(420.0, 500.0)
        .initialization_script(&format!("window.__WA_DESK__={data};"))
        .on_navigation(stay_local)
        .build()
        .map_err(err)?;
    for (l, w) in app.webview_windows() {
        if l != label {
            let _ = w.close();
        }
    }
    Ok(())
}

fn open_setup(app: &AppHandle) -> tauri::Result<()> {
    WebviewWindowBuilder::new(app, "setup", WebviewUrl::App("desktop/setup.html".into()))
        .title("Work Assistant")
        .inner_size(560.0, 480.0)
        .resizable(false)
        .on_navigation(stay_local)
        .build()?;
    Ok(())
}

// the window only shows the app's own files. a web link you click opens in your normal browser instead
fn stay_local(url: &tauri::Url) -> bool {
    if url.scheme() == "tauri" || url.host_str() == Some("tauri.localhost") {
        return true;
    }
    if matches!(url.scheme(), "http" | "https" | "mailto") {
        open_outside(url.as_str());
    }
    false
}

fn open_outside(what: &str) {
    #[cfg(target_os = "macos")]
    let _ = std::process::Command::new("open").arg(what).spawn();
    #[cfg(target_os = "windows")]
    let _ = std::process::Command::new("explorer").arg(what).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let _ = std::process::Command::new("xdg-open").arg(what).spawn();
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(Folder(Mutex::new(None)))
        .manage(Windows(Mutex::new(0)))
        .manage(Found(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![
            fs_read, fs_write, fs_list, fs_exists, fs_remove, fs_move, fs_mkdir, choose_folder, update_check,
            update_install
        ])
        .setup(|app| {
            let h = app.handle().clone();
            let menu = Menu::default(&h)?;
            let folder = SubmenuBuilder::new(&h, "Folder")
                .item(&MenuItemBuilder::with_id("choose-folder", "Choose Another Folder…").accelerator("CmdOrCtrl+Shift+O").build(&h)?)
                .item(&MenuItemBuilder::with_id("show-folder", "Show Folder").build(&h)?)
                .build()?;
            menu.append(&folder)?;
            // "check for updates…" sits under "about" in the app menu, where mac apps keep it
            let updates = MenuItemBuilder::with_id("check-updates", "Check for Updates…").build(&h)?;
            match menu.items()?.into_iter().next() {
                Some(MenuItemKind::Submenu(first)) => first.insert(&updates, 1)?,
                _ => folder.append(&updates)?,
            }
            app.set_menu(menu)?;
            app.on_menu_event(|app, e| {
                let app = app.clone();
                match e.id().0.as_str() {
                    // with a board window open, the page does it: it saves first and writes nothing while you pick
                    "choose-folder" => {
                        let open = app.webview_windows().into_iter().find(|(l, _)| l.starts_with("main-"));
                        if let Some((_, w)) = open {
                            let _ = w.eval("folderPick()");
                        } else {
                            tauri::async_runtime::spawn_blocking(move || {
                                let _ = pick_folder(&app);
                            });
                        }
                    }
                    "show-folder" => {
                        if let Some(f) = app.state::<Folder>().0.lock().unwrap().clone() {
                            open_outside(&f.to_string_lossy());
                        }
                    }
                    // js/update.js shows the answer in the window
                    "check-updates" => {
                        for (label, w) in app.webview_windows() {
                            if label.starts_with("main-") {
                                let _ = w.eval("window.WAUpdate&&WAUpdate.check(true)");
                            }
                        }
                    }
                    _ => {}
                }
            });
            *app.state::<Folder>().0.lock().unwrap() = saved_folder(&h);
            if app.state::<Folder>().0.lock().unwrap().is_some() {
                open_main(&h).map_err(|e| -> Box<dyn std::error::Error> { e.into() })?;
            } else {
                open_setup(&h)?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running work assistant");
}
