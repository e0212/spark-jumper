# Spark Jumper — Game Design Document (GDD)

## 1. Inicio y propósito

- **Nombre:** Spark Jumper
- **Inspiración:** Homenaje directo al clásico arcade **Bomb Jack** (1986), tomando su esencia de acción en pantalla fija, saltos acrobáticos, planeo aéreo y recolección estratégica de cargas en secuencia, bajo una estética fiel a la **Commodore 64** (resolución lógica 320×200 escalada con `pixelated` y paleta oficial de 16 colores).
- **Propósito:** La idea nace de los recuerdos de infancia jugando a diario con la icónica Commodore 64, con el deseo de traer esa magia arcade al presente en un formato accesible y moderno. A nivel técnico, busca construir un videojuego 2D fluido y multiplataforma (notebook y celular) con activos, música y código 100% originales para disfrutarlo desde cualquier dispositivo y exhibirlo como pieza de portafolio en GitHub.

## 2. Objetivo final

- Juego web en **HTML5 Canvas + CSS3 + JavaScript (ES6+)** instalable como **PWA** en celular.
- Controles duales: **teclado** en notebook y **botones táctiles** en pantalla para celular.
- Sistema de niveles progresivos en estructura de datos, multiplicador de puntos por secuencia, enemigos, potenciadores, récords locales (`localStorage`) y audio _chiptune_ generado por código (**Web Audio API**).

## 3. Controles y física del héroe

- **Movimiento lateral:** Flechas Izquierda/Derecha o `A`/`D` (teclado); botones táctiles `◀` / `▶` abajo a la izquierda (celular).
- **Salto y planeo (un único botón de acción):** `Espacio`, `W` o Flecha Arriba (teclado); botón táctil grande `SALTO / PLANEAR` abajo a la derecha (celular).
  - Al pulsar en plataforma/suelo: salto de gran alcance.
  - Al caer: mantener o pulsar repetidamente activa el planeo (caída controlada).
