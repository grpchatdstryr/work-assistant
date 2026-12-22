fn main() {
    // the page may only call the commands listed here, and only the ones capabilities/main.json allows
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "fs_read", "fs_write", "fs_list", "fs_exists", "fs_remove", "fs_move", "fs_mkdir", "choose_folder", "update_check",
            "update_install",
        ]),
    ))
    .expect("failed to run tauri-build");
}
