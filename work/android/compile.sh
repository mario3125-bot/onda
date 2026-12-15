set -e
mkdir -p assets classes dex
python make.py
java -jar ecj.jar -8 -proc:none -warn:none -bootclasspath sdk/android.jar:android-15/core-lambda-stubs.jar -d classes Main.java Installer.java Updates.java
android-15/d8 --min-api 26 --lib sdk/android.jar --output dex classes/app/onda/localmusic/*.class
android-15/aapt package -f -M AndroidManifest.xml -S res -A assets -I sdk/android.jar -F new.apk
zip -qj new.apk dex/classes.dex
android-15/zipalign -f 4 new.apk align11.apk
android-15/apksigner sign --ks onda.p12 --ks-pass file:pass --out release.apk align11.apk
android-15/apksigner verify --verbose release.apk
for f in ../../output/ONDA.apk release.apk;do android-15/apksigner verify --print-certs "$f"|grep 'certificate SHA-256';done
android-15/aapt dump badging release.apk|head -5
