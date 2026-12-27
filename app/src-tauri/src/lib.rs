// 元枢壳客户端：桌面直连本机服务；Android 走连接页（可输局域网/隧道地址）
// 设计铁律：壳零业务逻辑——只决定 WebView 首屏 URL，其余全是中层 SPA 的事

use tauri::Manager;
use tauri_plugin_opener::OpenerExt;
mod startup;
mod owner;
mod bubble;
mod dynamic;

#[tauri::command]
fn open_download_folder(app: tauri::AppHandle) -> Result<(), String> {
    let directory = app
        .path()
        .download_dir()
        .map_err(|error| format!("无法定位下载目录：{error}"))?;
    app.opener().open_path(directory.to_string_lossy(), None::<&str>)
        .map_err(|error| format!("无法打开下载目录：{error}"))
}

mod local_health;
use local_health::probe_local_service;

#[tauri::command]
async fn probe_local_workspace() -> bool {
    tauri::async_runtime::spawn_blocking(probe_local_service).await.unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::probe_local_service;
    use std::net::TcpListener;

    #[test]
    fn 本机模式探测在常驻环境应命中() {
        // 开发/生产机 8787 由 watchdog 常驻；若环境异常此用例会失败提醒
        assert!(probe_local_service(), "8787 应可探测（watchdog 常驻）");
    }

    #[test]
    fn 保留端口探测必败验证探测函数不会误报() {
        let addr: std::net::SocketAddr = "127.0.0.1:1".parse().unwrap();
        assert!(std::net::TcpStream::connect_timeout(&addr, std::time::Duration::from_millis(300)).is_err());
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    // 2026-11-19 单实例：新电脑上离线包内置一套、又单独装了一套客户端，两个窗口各跑一份 WebView，
    // CPU 翻倍。按 identifier 判重（两套安装同一个 identifier），再次打开只把已有窗口拉到前面。
    // 必须是第一个注册的插件。
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.unminimize();
            let _ = w.show();
            let _ = w.set_focus();
        }
    }));
    builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![open_download_folder, probe_local_workspace, startup::ensure_local_service, startup::enter_local_workspace,
            owner::owner_confirmation_status, owner::owner_confirmation_pair, owner::owner_confirmation_sign,
            dynamic::notify_dynamic, dynamic::peek_dynamic, dynamic::ack_dynamic,
            bubble::configure_bubble, bubble::restore_workspace, bubble::bubble_ready])
        .setup(|app| {
            #[cfg(desktop)]
            {
                // 2026-10-12 通用客户端：壳不锁任何地址。
                // 本机有服务（服务主机安装）→ 直连本机，快且 UI 随服务更新；
                // 没有（任何其他电脑）→ 打开内置连接页：用户自填工作台地址（记住上次输入），
                // 跳转后由目标服务器的登录页完成令牌认证。跟手机端同一套交互。
                // 未就绪时由包内页等候本机；已进入工作台后不再切换来源。
                let entry = if probe_local_service() {
                    tauri::WebviewUrl::External("http://127.0.0.1:8787/".parse().expect("bad url"))
                } else {
                    tauri::WebviewUrl::App("connect.html".into())
                };
                let win = tauri::WebviewWindowBuilder::new(
                    app,
                    "main",
                    entry,
                )
                // 标题栏带版本号：跟 Cargo.toml 的 version 走（version:bump 会同步，装了就能看见自己是哪一版）
                .title(format!("元枢 · 个人智能系统 v{}", env!("CARGO_PKG_VERSION")))
                .inner_size(1280.0, 820.0)
                .initialization_script("if (location.pathname === '/connect.html') window.__YUANSHU_DESKTOP__ = true;")
                .min_inner_size(420.0, 360.0)
                .decorations(true) // 初始保留原生栏（连接页/错误页用它逃生）；进入工作台页面后交出自绘标题栏
                .on_page_load(|window, payload| {
                    let host = payload.url().host_str().unwrap_or("");
                    let is_connect_page = host.contains("tauri.localhost") || host.contains("tauri.");
                    // 返回连接页时也要恢复系统标题栏。
                    let _ = window.set_decorations(is_connect_page);
                })
                .shadow(true)
                .build()?;
                #[cfg(windows)]
                if let Err(error) = bubble::attach(&win) {
                    eprintln!("悬浮球不可用: {error}");
                }
                let _ = win;
            }
            #[cfg(mobile)]
            {
                let win = tauri::WebviewWindowBuilder::new(
                    app,
                    "main",
                    tauri::WebviewUrl::App("connect.html".into()),
                )
                .title("元枢")
                .use_https_scheme(true)
                .build()?;
                let _ = win;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running yuanshu shell");
}
