// 배포용 Windows 빌드에서 콘솔 창이 함께 열리지 않게 한다.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, WebviewWindow};
use tauri_plugin_window_state::{AppHandleExt, StateFlags, WindowExt};

/// 창을 처음 열 때, 세로로 세운 모니터가 있으면 그 모니터에 가득 채운다.
fn fill_portrait_monitor(window: &WebviewWindow) -> tauri::Result<()> {
    let portrait = window
        .available_monitors()?
        .into_iter()
        .find(|m| m.size().height > m.size().width);
    if let Some(monitor) = portrait {
        window.set_position(*monitor.position())?;
        window.maximize()?;
    }
    Ok(())
}

fn main() {
    // 보이는지 여부는 저장하지 않는다. 창은 자리를 잡은 뒤에 보여 준다.
    let remembered = StateFlags::POSITION | StateFlags::SIZE | StateFlags::MAXIMIZED;
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(remembered)
                .skip_initial_state("main")
                .build(),
        )
        .setup(move |app| {
            let window = app.get_webview_window("main").expect("main window");
            let saved = app.path().app_config_dir()?.join(app.handle().filename());
            // 창의 자리를 정하지 못해도 앱은 기본 자리에서 열려야 한다.
            let placed = if saved.exists() {
                window.restore_state(remembered).map_err(|e| e.to_string())
            } else {
                fill_portrait_monitor(&window).map_err(|e| e.to_string())
            };
            if let Err(e) = placed {
                eprintln!("창의 자리를 정하지 못했습니다: {e}");
            }
            window.show()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
