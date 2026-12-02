-- V7: logo de la agencia (almacenado en la misma fila, igual que la imagen de promocion)

ALTER TABLE ventas.agencia ADD COLUMN IF NOT EXISTS logo BYTEA;
ALTER TABLE ventas.agencia ADD COLUMN IF NOT EXISTS logo_content_type VARCHAR(100);
ALTER TABLE ventas.agencia ADD COLUMN IF NOT EXISTS logo_nombre VARCHAR(255);
