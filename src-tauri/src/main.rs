// 배포용 Windows 빌드에서 콘솔 창이 함께 열리지 않게 한다.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, Monitor, Position, WebviewWindow};

/// 창을 처음 열 때, 세로로 세운 모니터가 있으면 그 모니터에 가득 채운다.
fn fill_portrait_monitor(window: &WebviewWindow) -> tauri::Result<()> {
    let portrait = window
        .available_monitors()?
        .into_iter()
        .find(|m| m.size().height > m.size().width);
    if let Some(monitor) = portrait {
        window.set_position(corner(&monitor))?;
        window.maximize()?;
    }
    Ok(())
}

/// macOS는 물리 좌표를 창이 지금 있는 모니터의 배율로 나누므로, 배율이 다른 모니터로 옮길 때 자리가 어긋난다.
/// 그래서 그 모니터의 배율로 미리 나눈 논리 좌표를 쓴다.
#[cfg(target_os = "macos")]
fn corner(monitor: &Monitor) -> Position {
    Position::Logical(monitor.position().to_logical(monitor.scale_factor()))
}

#[cfg(not(target_os = "macos"))]
fn corner(monitor: &Monitor) -> Position {
    Position::Physical(*monitor.position())
}

/// 마지막 창 자리를 되살리고, 저장된 자리가 없으면 처음 자리를 정한다.
///
/// window-state 플러그인은 물리 좌표를 저장하여 위와 같은 문제가 있으므로, macOS에서는 운영체제의 기능을 쓴다.
#[cfg(target_os = "macos")]
fn place(window: &WebviewWindow) -> tauri::Result<()> {
    use objc2_app_kit::NSWindow;
    use objc2_foundation::NSString;

    // SAFETY: setup은 주 스레드에서 실행되고, 창은 이 함수가 끝날 때까지 살아 있다.
    let native = unsafe { &*window.ns_window()?.cast::<NSWindow>() };
    let name = NSString::from_str("main");
    let placed = if native.setFrameUsingName(&name) {
        Ok(())
    } else {
        fill_portrait_monitor(window)
    };
    // 이후에 바뀌는 자리와 크기를 운영체제가 저장한다.
    native.setFrameAutosaveName(&name);
    placed
}

#[cfg(not(target_os = "macos"))]
fn place(window: &WebviewWindow) -> tauri::Result<()> {
    use tauri_plugin_window_state::{AppHandleExt, WindowExt};

    let app = window.app_handle();
    let first = !app.path().app_config_dir()?.join(app.filename()).exists();
    // 저장된 자리가 없으면 지금 크기를 기록한다. 그래야 최대화를 풀 때 돌아갈 크기가 남는다.
    window.restore_state(REMEMBERED)?;
    if first {
        fill_portrait_monitor(window)?;
    }
    Ok(())
}

/// 보이는지 여부는 저장하지 않는다. 창은 자리를 잡은 뒤에 보여 준다.
#[cfg(not(target_os = "macos"))]
const REMEMBERED: tauri_plugin_window_state::StateFlags = {
    use tauri_plugin_window_state::StateFlags;
    StateFlags::POSITION.union(StateFlags::SIZE).union(StateFlags::MAXIMIZED)
};

fn main() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_fs::init());
    #[cfg(not(target_os = "macos"))]
    let builder = builder.plugin(
        tauri_plugin_window_state::Builder::default()
            .with_state_flags(REMEMBERED)
            .skip_initial_state("main")
            .build(),
    );
    builder
        .setup(|app| {
            let window = app.get_webview_window("main").expect("main window");
            // 창의 자리를 정하지 못해도 앱은 기본 자리에서 열려야 한다.
            if let Err(e) = place(&window) {
                eprintln!("창의 자리를 정하지 못했습니다: {e}");
            }
            window.show()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
