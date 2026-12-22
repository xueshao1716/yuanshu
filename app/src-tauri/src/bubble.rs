use std::sync::Mutex;
use tauri::{Manager, WebviewWindow};

#[derive(Default)]
struct Bubble {
    enabled: bool,
    ready: bool,
    portrait: String,
}

#[cfg(windows)]
fn sync(main: &WebviewWindow, focused: bool) {
    use windows::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_HIDE, SW_SHOWNOACTIVATE};
    let Some(ball) = main.get_webview_window("bubble") else { return };
    let state = main.state::<Mutex<Bubble>>();
    let show = {
        let data = state.lock().unwrap();
        data.enabled && data.ready && !focused
    };
    if let Ok(hwnd) = ball.hwnd() {
        // 每次显示都不激活窗口，保留用户在其他软件里的键盘焦点。
        unsafe { let _ = ShowWindow(hwnd, if show { SW_SHOWNOACTIVATE } else { SW_HIDE }); }
    }
}

#[cfg(windows)]
pub fn attach(main: &WebviewWindow) -> tauri::Result<()> {
    use tauri::{WebviewUrl, WebviewWindowBuilder, WindowEvent, PhysicalPosition};
    main.manage(Mutex::new(Bubble::default()));
    let ball = WebviewWindowBuilder::new(main.app_handle(), "bubble", WebviewUrl::App("bubble.html".into()))
        .title("返回元枢").inner_size(44.0, 44.0)
        .visible(false).focused(false).focusable(false)
        .transparent(true).decorations(false).shadow(false)
        .resizable(false).always_on_top(true).skip_taskbar(true)
        .build()?;
    if let Some(monitor) = main.current_monitor()? {
        let area = monitor.work_area();
        let gap = (60.0 * monitor.scale_factor()).round() as i32;
        ball.set_position(PhysicalPosition::new(
            area.position.x + area.size.width as i32 - gap,
            area.position.y + area.size.height as i32 / 2,
        ))?;
    }
    let app = main.app_handle().clone();
    main.on_window_event(move |event| match event {
        WindowEvent::Focused(focused) => {
            if let Some(win) = app.get_webview_window("main") { sync(&win, *focused); }
        }
        WindowEvent::Destroyed => {
            if let Some(ball) = app.get_webview_window("bubble") { let _ = ball.destroy(); }
        }
        _ => {}
    });
    Ok(())
}

#[tauri::command]
pub fn configure_bubble(window: WebviewWindow, enabled: bool, portrait: Option<String>) -> Result<(), String> {
    if window.label() != "main" { return Err("main only".into()); }
    let ball = window.get_webview_window("bubble").ok_or("unavailable")?;
    let state = window.state::<Mutex<Bubble>>();
    let mut data = state.lock().unwrap();
    data.enabled = enabled;
    let update = if let Some(src) = portrait {
        if src.len() > 150000 || !(src.is_empty() || src.starts_with("data:image/png;base64,")) {
            return Err("invalid portrait".into());
        }
        data.portrait = src;
        data.ready.then(|| data.portrait.clone())
    } else { None };
    drop(data);
    if let Some(src) = update {
        let json = serde_json::to_string(&src).map_err(|e| e.to_string())?;
        let _ = ball.eval(format!("window.setPortrait({json})"));
    }
    #[cfg(windows)]
    sync(&window, window.is_focused().unwrap_or(true));
    Ok(())
}

#[tauri::command]
pub fn bubble_ready(window: WebviewWindow) -> Result<String, String> {
    if window.label() != "bubble" { return Err("bubble only".into()); }
    let state = window.state::<Mutex<Bubble>>();
    let mut data = state.lock().unwrap();
    data.ready = true;
    let src = data.portrait.clone();
    drop(data);
    #[cfg(windows)]
    if let Some(main) = window.get_webview_window("main") {
        sync(&main, main.is_focused().unwrap_or(true));
    }
    Ok(src)
}

#[tauri::command]
pub fn restore_workspace(window: WebviewWindow) -> Result<(), String> {
    if window.label() != "bubble" { return Err("bubble only".into()); }
    #[cfg(desktop)]
    {
        let main = window.get_webview_window("main").ok_or("closed")?;
        main.unminimize().and_then(|_| main.show()).and_then(|_| main.set_focus())
            .map_err(|error| error.to_string())
    }
    #[cfg(mobile)]
    {
        Err("unavailable".into())
    }
}
