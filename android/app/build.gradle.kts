import java.io.File

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val ciRunNumber = System.getenv("GITHUB_RUN_NUMBER")?.toIntOrNull() ?: 1
val releaseKeystorePath = System.getenv("KEYSTORE_FILE")

android {
    namespace = "com.phonesaathi.ai"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.phonesaathi.ai"
        minSdk = 26
        targetSdk = 34
        versionCode = ciRunNumber
        versionName = System.getenv("APP_VERSION_NAME") ?: "1.0.$ciRunNumber"
    }

    signingConfigs {
        create("release") {
            if (!releaseKeystorePath.isNullOrBlank() && File(releaseKeystorePath).exists()) {
                storeFile = File(releaseKeystorePath)
                storePassword = System.getenv("KEYSTORE_PASSWORD") ?: "phonesaathi"
                keyAlias = System.getenv("KEY_ALIAS") ?: "phonesaathi"
                keyPassword = System.getenv("KEY_PASSWORD") ?: "phonesaathi"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            signingConfig = if (!releaseKeystorePath.isNullOrBlank() && File(releaseKeystorePath).exists()) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
