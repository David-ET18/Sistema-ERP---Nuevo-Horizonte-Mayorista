-- V6: una linea de cotizacion puede ser una tarifa o un paquete.
-- id_tarifa deja de ser obligatorio y se agrega id_paquete. La restriccion
-- ck_cotizacion_detalle_producto garantiza que se guarde exactamente uno.

ALTER TABLE ventas.cotizacion_detalle ALTER COLUMN id_tarifa DROP NOT NULL;
ALTER TABLE ventas.cotizacion_detalle ADD COLUMN IF NOT EXISTS id_paquete bigint;

ALTER TABLE ventas.cotizacion_detalle DROP CONSTRAINT IF EXISTS fk_cotizacion_detalle_paquete;
ALTER TABLE ventas.cotizacion_detalle
    ADD CONSTRAINT fk_cotizacion_detalle_paquete
    FOREIGN KEY (id_paquete) REFERENCES catalogo.paquete(id_paquete);

ALTER TABLE ventas.cotizacion_detalle DROP CONSTRAINT IF EXISTS ck_cotizacion_detalle_producto;
ALTER TABLE ventas.cotizacion_detalle
    ADD CONSTRAINT ck_cotizacion_detalle_producto
    CHECK (num_nonnulls(id_tarifa, id_paquete) = 1);
