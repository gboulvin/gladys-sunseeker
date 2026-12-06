# Sunseeker

Controle sus cortacéspedes robot Sunseeker desde Gladys: iniciar, pausa, volver a la base, batería y estado.

Esta integración no está afiliada a Sunseeker. Se basa en la API no oficial de la app de Sunseeker, como la [integración de Home Assistant](https://github.com/Sdahl1234/Sunseeker-lawn-mower).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Sunseeker** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Correo** y **Contraseña**: la cuenta de la app móvil de Sunseeker.
- **Familia de cortacésped**: _Inalámbrico_ (series V, X, S) o _Con cable_ (modelos antiguos).
- **Región**: Europa o Estados Unidos (solo modelos inalámbricos).
- **Intervalo de actualización**: frecuencia de lectura de batería y estado (mínimo 60 s, 300 s por defecto).

El botón **Probar la conexión** comprueba la cuenta e indica cuántos cortacéspedes se encontraron. La integración usa la **nube de Sunseeker** (no hay conexión local), así que los cortacéspedes deben estar en línea. Gladys guarda la contraseña y nunca se escribe en los logs.

## Uso

Cada cortacésped de la cuenta aparece como un dispositivo con:

- **Batería** (%);
- **Estado** (texto): `idle`, `working`, `paused`, `returning`, `charging`, `charged`, `error`, `stuck`, `offline`, `sleeping`...;
- tres botones: **Iniciar el corte**, **Pausa** y **Volver a la base**.

Para ver sus cortacéspedes, abra la integración, lance la búsqueda y añada los dispositivos.

## Escenas y paneles

**Disparadores**

- _Estado del cortacésped cambiado_: filtro por cortacésped y nuevo estado. Variables: `status`, `previous_status`, `battery`.
- _Cortacésped necesita ayuda_: se dispara con `error`, `stuck` u `offline`. Variables: `status`, `battery`.

**Acciones**: _Iniciar el corte_, _Pausar el cortacésped_, _Volver a la base_ (salida `sent`) y _Actualizar el estado_ (salidas `status`, `battery`).

**Widget** _Cortacésped robot_: batería, estado y botones Iniciar / Pausa / Base. Elija el cortacésped en los ajustes del widget (el primero por defecto).

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-sunseeker/issues).
