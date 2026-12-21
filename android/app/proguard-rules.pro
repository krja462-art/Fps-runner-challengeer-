# Keep Capacitor Bridge & Plugin annotations intact for release builds
-keep class com.getcapacitor.** { *; }
-keep class com.rgmstudio.runnerground.** { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-dontwarn com.getcapacitor.**
