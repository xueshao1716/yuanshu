import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("rust")
}

// Build both shells from the same phone implementation. Do not depend on
// untracked generated Android sources or on a previously built APK.
val mobileSource = file("../../../../../android/app/src/main")
val shared = layout.buildDirectory.dir("generated/yuanshu")
val syncPhone by tasks.registering(Sync::class) {
    from(mobileSource.resolve("java/com/pixinyu/app")) {
        include("Phone*.java", "Confirm*.java", "Assist*.java", "Routes.java",
            "PushService.java", "YuanshuAccess.java", "YuanshuBubble.java", "YuanshuNotifs.java",
            "YuanshuDisplay.java", "YuanshuFlash.java", "YuanshuPhone.java", "YuanshuUpdate.java")
        into("java/com/yuanshu/app")
    }
    from(mobileSource.resolve("res")) {
        include("drawable/*assist*.xml", "layout/*assist*.xml", "xml/assist_widget_info.xml",
            "xml/accessibility_config.xml", "xml/shortcuts.xml")
        into("res")
    }
    filteringCharset = "UTF-8"
    filter { line: String -> line.replace("com.pixinyu.app", "com.yuanshu.app") }
    into(shared)
    doFirst { check(mobileSource.resolve("java/com/pixinyu/app/PhoneControl.java").isFile) }
}
tasks.named("preBuild") { dependsOn(syncPhone) }

val tauriProperties = Properties().apply {
    val propFile = file("tauri.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

android {
    compileSdk = 36
    namespace = "com.yuanshu.app"
    sourceSets.getByName("main") {
        java.srcDir(shared.map { it.dir("java") })
        res.srcDir(shared.map { it.dir("res") })
    }
    defaultConfig {
        // 荣耀连电脑 8787 是明文 HTTP；正式包也必须放行，否则只能走 https 公网。
        manifestPlaceholders["usesCleartextTraffic"] = "true"
        applicationId = "com.yuanshu.app"
        minSdk = 24
        targetSdk = 36
        versionCode = tauriProperties.getProperty("tauri.android.versionCode", "1").toInt()
        versionName = tauriProperties.getProperty("tauri.android.versionName", "1.0")
    }
    buildTypes {
        getByName("debug") {
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            isDebuggable = true
            isJniDebuggable = true
            isMinifyEnabled = false
            packaging {                jniLibs.keepDebugSymbols.add("*/arm64-v8a/*.so")
                jniLibs.keepDebugSymbols.add("*/armeabi-v7a/*.so")
                jniLibs.keepDebugSymbols.add("*/x86/*.so")
                jniLibs.keepDebugSymbols.add("*/x86_64/*.so")
            }
        }
        getByName("release") {
            isMinifyEnabled = true
            proguardFiles(
                *fileTree(".") { include("**/*.pro") }
                    .plus(getDefaultProguardFile("proguard-android-optimize.txt"))
                    .toList().toTypedArray()
            )
        }
    }
    kotlinOptions {
        jvmTarget = "1.8"
    }
    buildFeatures {
        buildConfig = true
    }
}

rust {
    rootDirRel = "../../../"
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.lifecycle:lifecycle-process:2.10.0")
    implementation("androidx.biometric:biometric:1.1.0")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.0")
}

apply(from = "tauri.build.gradle.kts")
