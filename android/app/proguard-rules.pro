# Keep Capacitor Bridge, AdMob Plugin & Plugin annotations intact for release builds
-keep class com.getcapacitor.** { *; }
-keep class com.getcapacitor.community.admob.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep class com.rgmstudio.runnerground.** { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-dontwarn com.getcapacitor.**
-dontwarn com.google.android.gms.ads.**
