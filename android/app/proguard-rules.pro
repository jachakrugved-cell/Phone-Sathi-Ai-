# Keep Phone Saathi JavaScript bridge methods intact
-keepclassmembers class com.phonesaathi.ai.MainActivity$PhoneSaathiBridge {
    @android.webkit.JavascriptInterface <methods>;
}
