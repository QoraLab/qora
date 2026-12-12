//! Qora desktop shell. The interface lives in ../src (React); this crate only
//! hosts the window for now. Key storage (OS keychain) and signing commands
//! are added here when the app is wired to the contracts.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Qora");
}
