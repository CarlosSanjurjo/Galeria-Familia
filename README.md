# Galería Torre de Hércules

Una sala blanca para recorrer los cuadros de casa. Cada cuadro tiene su ficha con vuestra descripción y un texto ampliado con lo que se encuentra en internet (Wikipedia).

## Dónde se guarda cada cosa

- **Fotos y fichas**: solo en una carpeta de vuestro Google Drive, «Galería familiar». La app la crea la primera vez que entras. Dentro hay un archivo `galeria-familiar.json` con las fichas y tres fotos por cuadro: la foto del móvil tal cual, el cuadro recortado y enderezado, y una copia más ligera para la sala.
- **Retoque**: el recorte, el enderezado y los ajustes de luz y contraste se hacen en el propio móvil u ordenador, dentro del navegador. La foto no pasa por ningún servidor ni por ninguna inteligencia artificial.
- **La app** (`index.html`) es una página sin servidor y sin base de datos. No guarda nada en el móvil ni en el ordenador: las fotos se descargan de Drive al entrar y se olvidan al salir.
- **Quién la ve**: solo quien tenga la carpeta compartida en Drive y esté apuntado como usuario de prueba en Google (paso 1). Aunque alguien encuentre la dirección de la página, sin eso no ve nada.
- **Internet**: el botón «Buscar información» envía a Wikipedia solo el título y el autor, nunca la foto.

## Ponerla en marcha (una sola vez, unos 15 minutos)

### 1. Pedir a Google un «ID de cliente»

1. Entra en <https://console.cloud.google.com/> con tu cuenta y crea un proyecto llamado «Galería familiar».
2. Menú › *APIs y servicios* › *Biblioteca* › busca **Google Drive API** › *Habilitar*.
3. *APIs y servicios* › *Pantalla de consentimiento de OAuth* (o *Google Auth Platform*):
   - Tipo de usuario: **Externo**. Nombre: «Galería familiar». Tu correo como contacto.
   - Permisos (scopes): `drive.readonly` y `drive.file`.
   - **Usuarios de prueba**: añade el Gmail de cada persona de la familia. Solo ellos podrán entrar. Deja la app en estado «Prueba»; no hace falta publicarla.
4. *Credenciales* › *Crear credenciales* › *ID de cliente de OAuth* › tipo **Aplicación web**.
   - En *Orígenes de JavaScript autorizados* pon la dirección donde vayas a colgar la página (paso 2), por ejemplo `https://carlossanjurjo.github.io`.
5. Copia el ID de cliente (termina en `.apps.googleusercontent.com`) y pégalo al principio de `index.html`:

   ```js
   const GOOGLE_CLIENT_ID = '1234-abcd.apps.googleusercontent.com';
   ```

Google avisará de que «la app no está verificada». Es normal en una app familiar: pulsa *Continuar*.

### 2. Colgar la página

La página necesita una dirección `https`. Lo más sencillo es GitHub Pages, igual que la bodega:

1. Crea un repositorio, por ejemplo `galeria-familiar`, y sube `index.html`, `manifest.webmanifest`, `icon-192.png` e `icon-512.png`. Solo es el código: no hay ninguna foto ni dato.
2. *Settings* › *Pages* › rama `main` › *Save*. Queda en `https://TU_USUARIO.github.io/galeria-familiar/`.

### 3. Compartir con la familia

1. Entra en la página, pulsa *Entrar con Google* y acepta crear la galería. Se crea la carpeta «Galería familiar» en tu Drive.
2. En Google Drive, comparte esa carpeta con cada persona de la familia como **Lector**. No actives «Cualquier persona con el enlace».
3. Mándales la dirección de la página. En el móvil se puede añadir a la pantalla de inicio (Compartir › Añadir a pantalla de inicio).

Las personas con permiso de Lector ven la galería. Solo quien creó la galería puede añadir y editar cuadros.

## Uso

- **Recorrer la sala**: deslizar, flechas del teclado o la rueda del ratón. Pulsa un cuadro para ver su ficha; en el ordenador, un clic en la imagen la amplía.
- **Índice** (icono de cuadrícula): todos los cuadros, buscador y, si puedes editar, flechas para cambiar el orden en la sala.
- **Añadir** (+): eliges la foto y la app busca el cuadro sola. Ajustas las cuatro esquinas (sale una lupa para afinar), la luz y el contraste, y queda recto sobre la pared blanca. Con «Recortar de nuevo» se puede repetir más tarde a partir de la foto del móvil. Después rellenas: título, autor, año, técnica, medidas, dónde está, procedencia, marco y descripción. Con las medidas (alto × ancho en cm) los cuadros se cuelgan a escala entre sí.
- **Ampliar con internet**: busca en Wikipedia el autor y la obra, marcas lo que te sirva y se añade al texto con su fuente.
- **Demostración**: en la pantalla de entrada se puede probar con cuadros inventados sin cuenta de Google. No se guarda nada.
