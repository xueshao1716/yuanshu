# Add project specific ProGuard rules here.
-keepattributes RuntimeVisibleAnnotations
-keepclasseswithmembers class com.yuanshu.app.** {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.yuanshu.app.PhoneCommands { *; }
-keep class com.yuanshu.app.PhoneGrant { *; }
# Native Tauri looks up this method by its exact name at startup. Protect
# it even when a cached Cargo build skips generating proguard-tauri.pro.
-keep class com.yuanshu.app.TauriActivity {
    public app.tauri.plugin.PluginManager getPluginManager();
}
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile
