# ONDA 1.4

Reproductor para Android 8 o posterior con biblioteca local, favoritos, playlists, búsqueda, enlaces de YouTube y exportación ZIP. La reproducción de archivos locales funciona sin conexión. El catálogo en línea depende de cada proveedor. Los videos pueden contener anuncios y Apple Music ofrece muestras.

[Descargar ONDA](https://onda-musica-android.free-sole-8379.chatgpt.site/) · [Instalador APK](output/ONDA.apk) · [Copia ZIP](output/ONDA-Android.zip)

![Código QR de descarga](site/onda-qr.png)

## Contenido

- `output/` contiene los archivos de distribución, la aplicación web instalable, su manifiesto y el servicio de caché.
- `work/app` es la plantilla HTML, CSS y JavaScript. Se empaqueta con las bibliotecas Lucide, jsmediatags y JSZip, las imágenes de Unsplash y seis muestras instrumentales. Los nombres de las imágenes corresponden a identificadores de images.unsplash.com. El generador de música utiliza NumPy y FFmpeg.
- `work/android/` contiene el proyecto Java, el manifiesto, los recursos y los scripts para empaquetar la interfaz en Android WebView. El proveedor de archivos permite compartir el APK por separado de la biblioteca.
- `site/` contiene la página pública y el QR. Para desplegarla como sitio estático, copiar también `output/ONDA.apk` a `site/ONDA.apk`. El QR y los enlaces de la página corresponden al dominio publicado.

## Desarrollo

Desde la raíz, con Python 3 y curl instalados, ejecutar lo siguiente.

```sh
(cd work && python3 build.py)
python3 work/server.py
```

Abrir http://localhost:3000/Onda.html. El servidor auxiliar está pensado para desarrollo. Las pruebas de interfaz usan Playwright y Chromium en /usr/bin/chromium. Con el servidor activo ejecutar `python3 work/reg.py`, `python3 work/linktest.py` y `python3 work/check.py`. Las pruebas del contenido del APK y el botón de compartir usan Chromium y una simulación de la interfaz nativa. Queda pendiente probar en dispositivos físicos.

## Compilar para Android

En Linux con Java 21, Python 3 y zip, colocar dentro de `work/android/` las Build Tools 35.0.0 en `android-15/`, la plataforma 35 en `sdk/android.jar` y el compilador Eclipse ECJ 3.36.0 en `ecj.jar`. Usar un almacén de claves privado `onda.p12` y su contraseña en `pass`, ambos fuera de Git. Ejecutar `bash compile.sh` desde esa carpeta para producir `release.apk`. Una actualización de una instalación existente requiere el mismo certificado y un código de versión mayor. Conservar la clave de producción en un respaldo privado.

## Verificar

```sh
sha256sum -c SHA256SUMS
```

La música importada y los datos personales se almacenan en el dispositivo. La distribución no contiene claves privadas ni bibliotecas de usuarios.

## Identificar canción

ONDA 1.3 compara ocho segundos del micrófono con las pistas locales mediante diferencias espectrales. El análisis requiere Android System WebView actualizado, micrófono y permiso del usuario. Las huellas se conservan en memoria durante la sesión. No se guardan grabaciones. La primera comparación puede demorar en bibliotecas grandes. Los resultados usan los metadatos locales. El ruido o las versiones distintas pueden impedir la coincidencia. Para música fuera de la biblioteca, la opción externa abre la búsqueda de canciones de Google en Android, con Shazam como alternativa. El proveedor muestra el resultado.

Prueba desde la raíz con FFmpeg y Playwright

```sh
ffmpeg -ss 15 -i work/1.mp3 -t 15 -ar 44100 -ac 1 /tmp/onda-test.wav
python3 work/recognition_test.py /tmp/onda-test.wav "Ciudad neón"
```

### Diagnóstico en Samsung

En Identificar canción, elige Google o Shazam para música externa. Si no se inicia la escucha automática, usa Abrir Google manualmente, toca el micrófono y selecciona Buscar canción. El permiso de cada servicio es independiente. Para los archivos de ONDA, el indicador de nivel muestra si llega sonido y hay mensajes distintos para permisos, silencio y captura interrumpida.

Prueba de interfaz con micrófono y puente de Android simulados, desde la raíz del proyecto

```sh
mkdir -p work/ux
cd work/ux
ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 12 silent.wav
python3 ../recognition_ux.py ../../output/ONDA.apk
```

## Actualizaciones desde ONDA 1.4

La primera instalación de 1.4 se hace sobre la versión anterior con el APK firmado. Al iniciar la app Android, ONDA comprueba la versión pública si han pasado 24 horas desde la consulta correcta anterior. Si hay una oferta pendiente, se vuelve a verificar al abrir. No se ejecuta ningún servicio en segundo plano. Se puede desactivar la consulta en Menú → Actualizaciones o buscar manualmente.

El botón Actualizar ahora guarda una copia interna de toda la biblioteca antes de descargar. El instalador verifica SHA-256, identificador, versión superior y certificado coincidente. El usuario elige dónde guardar el APK y confirma la actualización desde Mis archivos. No se requiere acceso general al almacenamiento.

La copia interna se guarda en IndexedDB en el mismo origen de la versión 1.3. Se conserva un punto de recuperación y restaurarlo intercambia la copia y la biblioteca actual. El respaldo manual reemplaza el anterior. Si se desinstala ONDA o se borran los datos del sistema se pierde la copia interna. Exportar ZIP antes de cambiar de teléfono. Los ZIP grandes requieren espacio y memoria disponibles, con un límite de importación de 512 MiB.

Para publicar otra versión, aumentar el código y el nombre en el manifiesto, sincronizar el historial y la versión en el código y firmar con la misma clave privada. Publicar juntos ONDA.apk y site/version.json con los nuevos valores code, version, notes y sha256 en la raíz del sitio. Conservar el mismo dominio. No incluir ninguna clave en el repositorio.

La prueba de migración usa dos APK y un puente simulado de actualizaciones en Chromium. Ejecutar desde la raíz con el APK 1.3 guardado fuera del repositorio.

```sh
python3 work/update_test.py /tmp/ONDA-1.3.apk output/ONDA.apk
```
