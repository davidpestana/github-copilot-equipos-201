# Alta técnica del evento de Club Maera Alta

Registro de la configuración realizada para **Salto de la sardina**. El backoffice actual no permite crear eventos; este alta se hizo mediante un script técnico de la API.

## Registro de la incidencia

- **Fecha:** 24 de noviembre de 2026.
- **Motivación:** el promotor Club Maera Alta quería vender entradas en Teatralia, pero el backoffice no permite crear eventos. Se solicitó el alta técnica del evento como borrador para revisar recinto, butacas y condiciones antes de publicarlo.

## Datos creados

| Campo | Valor |
|---|---|
| Promotor | Club Maera Alta (`club-maera-alta`) |
| Evento | Salto de la sardina (`EV-MAERAALTA-20261127`) |
| Recinto | Salón de actos, Valencia (`VN-MAERAALTA`) |
| Fecha | 27 de noviembre de 2026, 22:00, hora de Madrid |
| Categoría | Humor |
| Entradas | 45 butacas numeradas: filas A-D con 10 cada una y fila E con 5 |
| Precio | 18,50 € por butaca (`1850` céntimos) |
| Gastos de gestión | 0 céntimos |
| Comisión | 750 puntos básicos (7,5 %) |
| Publicación | Borrador (`published = false`) |

El recinto se creó con `accessible_seats = 0` porque no se proporcionó el número de plazas accesibles. Hay que confirmar y corregir ese dato antes de publicar.

## Script y ejecución

El script está en [`services/api/src/scripts/alta-evento-maera.ts`](../services/api/src/scripts/alta-evento-maera.ts). Usa la conexión PostgreSQL configurada para la API (`DATABASE_URL`) y crea el recinto, el evento, su página y el mapa de asientos en una transacción. No requiere Docker CLI si la base de datos configurada ya es accesible desde el proceso Node.

Desde `teatralia/services/api`:

```bash
npm exec -- tsx src/scripts/alta-evento-maera.ts
```

La creación comprueba que existe el promotor y que los IDs del recinto y evento no estén ya ocupados. Si la transacción falla, no conserva los insertados parcialmente. El modo de creación no es idempotente: no debe ejecutarse otra vez después de crear correctamente el evento.

## Publicación

Antes de publicar:

1. Confirmar el número de butacas accesibles y corregir `accessible_seats` en el recinto si corresponde.
2. Revisar la fecha, precio, mapa de asientos y página del evento.
3. Probar la compra en el entorno adecuado.

Después de esa revisión, desde `teatralia/services/api`:

```bash
npm exec -- tsx src/scripts/alta-evento-maera.ts --publicar
```

Este modo marca como publicado únicamente el evento esperado para el slug `club-maera-alta`. No publica otros eventos. Mientras `published` sea `false`, el escaparate no lo muestra.
