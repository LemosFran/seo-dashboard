# Guía de diseño — Aurum Studio SEO & Design Audit

Este documento registra el lenguaje visual que ya usa el proyecto, para servir como referencia al rediseñar o ampliar la interfaz. Está basado en la implementación de `src/App.jsx`, `src/main.jsx` y los recursos de `public/`.

## Identidad y dirección visual

La interfaz combina una estética editorial sobria con una herramienta de análisis clara y funcional. El fondo gris muy claro, las superficies blancas, el texto casi negro y el verde lima crean una base contenida con un acento enérgico. La tipografía serif condensada en cursiva aporta personalidad en titulares y nombres; la sans serif mantiene la lectura de datos y controles precisa.

La composición prioriza jerarquía, aire y lectura por bloques: una entrada centrada, paneles de resultados organizados en secciones, y una llamada comercial destacada al cierre. El tono visual es profesional, accesible y ligeramente editorial; evitar añadir decoración que compita con los datos.

## Paleta

| Uso | Color | Valor |
|---|---|---|
| Fondo general | Gris claro | `#F5F5F5` |
| Superficie | Blanco | `#FFFFFF` |
| Texto principal / carbón | Casi negro | `#1D1A1B` |
| Texto secundario | Gris cálido | `#474244` |
| Texto auxiliar | Gris medio | `#5C5658` |
| Bordes | Gris pálido | `#E8E8E8` |
| Acento principal | Verde lima | `#96FF58` |
| Acento para texto/enlaces | Verde oscuro | `#377512` |
| Fondo verde suave | Verde muy pálido | `#F0FAE8` |
| Ámbar de puntuación | Ocre | `#C98A1F` |
| Puntuación baja | Rojo | `#C62828` |

Estados semánticos se expresan con fondos suaves y texto de color: severidad crítica `#FDEBEF` / `#D64060`, alta `#FDEEE0` / `#C8701B`, media `#FDF6DC` / `#9E7C15`, baja `#E8F1FD` / `#3C74B8`. Los estados de comprobación usan verde para correcto, azul para advertencia y rosa/rojo para error.

La tarjeta de CTA agrega una excepción cromática: azul `#398EDFEB`, texto blanco, nubes decorativas y controles carbón. Mantenerla como zona visual diferenciada.

## Tipografía

- **Display:** `Libre Caslon Condensed`, Georgia como fallback. Se usa normalmente en cursiva y peso 400 para el título principal, el dominio auditado, títulos de secciones y CTA. En el hero mide 44 px en escritorio y 30 px en móvil; su interlineado es compacto (1.1).
- **Interfaz y lectura:** `Neue Montreal`, con `Inter` y sans-serif como alternativas. Pesos 400–700. Se usa en navegación, formularios, datos, descripciones y botones.
- **Etiquetas:** sans serif pequeña, a menudo en mayúsculas, peso 600–700 y tracking de `0.06em` a `0.11em`.
- **Datos técnicos:** tipografía monoespaciada para etiquetas HTML y valores de benchmark.

## Forma, bordes y elevación

- Controles y badges suelen ser píldoras (`border-radius: 999px`).
- Inputs: radio de 8 px; botones principales de formularios: radio de 4 px.
- Tarjetas de entrada: radio de 12 px, borde fino y sombra tenue (`0 1px 3px rgba(29,26,27,.06), 0 4px 16px rgba(29,26,27,.04)`).
- Paneles de resultados: radios de 14 px, borde de 1 px y divisores internos finos.
- Métricas compactas: radio de 11 px. Avisos: 8 px.
- Evitar sombras marcadas; la separación se resuelve principalmente mediante fondos, bordes y espacio.

## Espaciado y estructura

- Contenedor central de hasta 1200 px, con 48 px de margen interior horizontal en escritorio y 20 px en móvil.
- Ritmo vertical de secciones de resultados: alrededor de 56 px; el CTA aparece tras unos 80 px.
- Tarjeta de entrada: padding 36 px, reducido a 24 px en móvil.
- Cabeceras de panel: aproximadamente 18–24 px de padding; filas de contenido: 16–24 px.
- Cuadrícula de estado: 6 columnas, luego 3 y 2 en anchos menores.
- Paneles principales: dos columnas que pasan a una debajo de 760 px.
- Resumen estratégico: dos columnas y una columna debajo de 640 px.

## Componentes y patrones

### Navegación

Franja superior carbón. A la izquierda, punto lima, nombre del producto y descriptor pequeño; atribución a Aurum Studio separada por una línea sutil. A la derecha, selector ES/EN en cápsula oscura con la opción activa en lima. La atribución se oculta en pantallas muy estrechas.

### Hero y formulario de auditoría

Hero centrado, con altura mínima amplia y líneas verticales casi imperceptibles como guía de composición. Incluye badge verde pálido, titular display en cursiva, bajada de ancho limitado y tarjeta blanca para la URL. El botón de acción es lima, ancho completo y de alto contraste. Debajo, cuatro capacidades con iconos lineales y etiquetas; pasan de cuatro columnas a dos y luego una.

### Carga y estados de error

La carga utiliza una barra fina lima y una lista progresiva de fases; los pasos terminados llevan indicador circular verde. Los errores se presentan en un bloque compacto, centrado, con icono sobre fondo rosado, título, explicación y acciones. Un resultado parcial se anuncia en una banda ámbar clara.

### Cabecera del informe y métricas

Cabecera carbón con dominio en display, plataforma en texto auxiliar y tarjeta oscura de puntuación. El score se representa con un anillo circular de gradiente cónico, cuyo color cambia según el valor (rojo bajo 50, ámbar bajo 70, lima desde 70). Los indicadores SEO aparecen en tarjetas blancas con etiqueta, valor y badge semántico.

### Paneles de análisis

Paneles blancos con borde fino y encabezado separado por divisor. El título usa serif display en cursiva y un icono dentro de un círculo verde pálido. Las filas tienen separadores sutiles, títulos en negrita y descripciones de menor tamaño y contraste. La severidad se expresa mediante badges de color, no mediante bloques saturados.

### Oportunidades estratégicas

Bloque carbón de ancho completo con badge lima, título editorial blanco y celdas ordenadas. Cada punto lleva un índice sobre cuadrado lima. En móvil se apilan y se conservan los divisores.

### Estructura, victorias rápidas y benchmark

Las recomendaciones técnicas usan etiquetas de código sobre gris neutro y una solución marcada en verde. Las victorias rápidas son filas seleccionables con checkbox personalizado y contador de progreso. El benchmark usa barras horizontales grises, lima para el sitio auditado y valor monoespaciado alineado al final.

### CTA y pie

CTA centrado sobre fondo azul, con nubes laterales como recurso de marca (ocultas en móvil). Titular display, texto blanco y controles carbón/lima. El pie es discreto, separado por línea superior, con metodología y versión en texto auxiliar.

## Iconografía y recursos

Los iconos son lineales, de trazo redondeado, normalmente de 13–20 px. La aplicación contiene un pequeño set SVG inspirado en Lucide; mantener un grosor uniforme cercano a 2 px y evitar mezclar estilos de relleno.

Recursos de marca presentes en `public/`: `nube-izquierda.png`, `nube-derecha.png`, variantes de logotipo y `aurum-mini.png`. Las nubes se usan actualmente en el CTA. El navbar implementado usa el punto de color y texto; los logos disponibles pueden informar futuras iteraciones, pero no reemplazan el patrón sin una decisión explícita de rediseño.

## Interacción y accesibilidad

- Mantener estados hover discretos y foco visible de 2 px en verde oscuro, con separación de 2 px.
- La selección de texto usa el verde lima con texto carbón.
- Conservar contraste entre texto y fondos suaves; reservar el verde lima principalmente para superficies pequeñas, progreso y acciones.
- Los controles deben tener estados claros de seleccionado, completado, advertencia y error.
- Diseñar primero para la lectura en móvil: cuadrículas apilables, botones de CTA a ancho completo y decoración lateral oculta.

## Principios para una futura mejora

1. Conservar el contraste entre base neutra, tipografía editorial y acento lima.
2. Usar la serif para momentos de identidad y la sans serif para tareas, lectura y datos.
3. Mantener consistencia de radios, divisores, badges y densidad de información.
4. Hacer que el score y las prioridades sean lo primero que se entienda en el informe.
5. Respetar los cortes responsive existentes como punto de partida: 760 px, 640 px, 600 px, 560 px, 480 px y 420 px.
6. Tratar el CTA azul con nubes como un patrón de marca específico, no como color general del sistema.

## Referencia de implementación

Los tokens base están declarados como `DS` en `src/App.jsx`; los breakpoints, contenedores y grillas están definidos en el bloque `<style>` del mismo archivo. Las fuentes de display se importan en `src/main.jsx` y la sans serif se carga desde Bunny Fonts en tiempo de ejecución.
