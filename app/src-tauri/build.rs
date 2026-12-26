fn main() {
    // 2026-10-08 delay-load webauthn.dll：旧版 Windows（1903以下）没有 WebAuthNCancelCurrentOperation
    // 等入口，静态链接会导致 exe 启动即报「无法定位程序输入点」。改成延迟加载后，
    // 找不到 webauthn.dll 入口点不影响启动，只在实际调用 Windows Hello 时才失败。
    // build.rs 在宿主机运行，交叉编译 Android 时必须按目标系统选择链接参数。
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        println!("cargo:rustc-link-arg=/DELAYLOAD:webauthn.dll");
        println!("cargo:rustc-link-arg=delayimp.lib");
    }
    // NDK 27 默认仍是 4 KB。zipalign 只处理 APK，不能修复 ELF 的 LOAD 段。
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("android") {
        println!("cargo:rustc-link-arg=-Wl,-z,max-page-size=16384");
    }
    let manifest = tauri_build::AppManifest::new()
        .commands(&["probe_local_workspace", "ensure_local_service", "enter_local_workspace", "owner_confirmation_status", "owner_confirmation_pair", "owner_confirmation_sign",
            "notify_dynamic", "peek_dynamic", "ack_dynamic",
            "configure_bubble", "restore_workspace", "bubble_ready"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("failed to build app permissions");
}
