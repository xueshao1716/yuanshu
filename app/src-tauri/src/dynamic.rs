use std::sync::Mutex;
use tauri::WebviewWindow;

// Only an opaque pair crosses the notification boundary. The server still checks
// identity and workspace when the authenticated page requests the snapshot.
static PENDING: Mutex<Option<String>> = Mutex::new(None);

#[tauri::command]
pub fn peek_dynamic() -> Option<String> {
    PENDING.lock().ok()?.clone()
}

#[tauri::command]
pub fn ack_dynamic(target: String) {
    if let Ok(mut pending) = PENDING.lock() {
        if pending.as_ref() == Some(&target) {
            *pending = None;
        }
    }
}

fn valid(workspace: &str, id: &str) -> bool {
    workspace.len() == 24
        && workspace.bytes().all(|c| c.is_ascii_hexdigit())
        && id.len() == 36
        && id.bytes().enumerate().all(|(i, c)| {
            if matches!(i, 8 | 13 | 18 | 23) {
                c == b'-'
            } else {
                c.is_ascii_hexdigit()
            }
        })
}

#[tauri::command]
pub async fn notify_dynamic(
    window: WebviewWindow,
    workspace: String,
    id: String,
    title: String,
) -> Result<(), String> {
    if window.label() != "main" || !valid(&workspace, &id) || title.len() > 512 {
        return Err("invalid dynamic notification".into());
    }
    #[cfg(any(windows, target_os = "linux"))]
    {
        use notify_rust::{Notification, NotificationResponse};
        use std::sync::atomic::{AtomicUsize, Ordering};
        // A notification daemon may never signal dismissal. Bound outstanding listeners.
        static WAITING: AtomicUsize = AtomicUsize::new(0);
        struct Slot;
        impl Drop for Slot {
            fn drop(&mut self) {
                WAITING.fetch_sub(1, Ordering::Relaxed);
            }
        }
        WAITING
            .fetch_update(Ordering::Relaxed, Ordering::Relaxed, |n| {
                (n < 12).then_some(n + 1)
            })
            .map_err(|_| "busy")?;
        let slot = Slot;
        let mut notice = Notification::new();
        notice
            .summary(&title)
            .body("点击查看本次详情")
            .action("default", "查看详情");
        #[cfg(windows)]
        notice.app_id("com.yuanshu.app");
        let handle = notice.show().map_err(|e| e.to_string())?;
        std::thread::spawn(move || {
            let _slot = slot;
            let _ = handle.wait_for_response(move |response: &NotificationResponse| {
                if matches!(response, NotificationResponse::Default)
                    || matches!(response, NotificationResponse::Action(key) if key == "default")
                {
                    if let Ok(mut pending) = PENDING.lock() {
                        *pending = Some(format!("{workspace}:{id}"));
                    }
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                    let _ =
                        window.eval("window.dispatchEvent(new Event('yuanshu-dynamic-pending'))");
                }
            });
        });
        Ok(())
    }
    #[cfg(not(any(windows, target_os = "linux")))]
    Err("unsupported".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_ids_and_matching_ack() {
        let ws = "a".repeat(24);
        let id = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
        assert!(valid(&ws, id));
        assert!(!valid(&ws, "https://example.org/"));
        assert!(!valid(&ws, &"a".repeat(36)));
        let target = format!("{ws}:{id}");
        *PENDING.lock().unwrap() = Some(target.clone());
        ack_dynamic("earlier".into());
        assert_eq!(peek_dynamic(), Some(target.clone()));
        ack_dynamic(target);
        assert_eq!(peek_dynamic(), None);
    }
}
