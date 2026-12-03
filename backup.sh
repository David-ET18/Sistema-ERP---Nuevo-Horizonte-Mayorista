#!/bin/bash
# Respaldo diario: vuelca las bases de datos (Postgres del ERP, MySQL de
# osTicket), los archivos subidos, los workflows de n8n y el .env, todo en
# un solo paquete comprimido que se sube a Google Drive con rclone.
#
# Uso:
#   1. Instala y configura rclone una vez (remoto llamado "gdrive").
#   2. ./backup.sh                 (prueba manual)
#   3. Agrega a crontab para que corra solo todos los dias.
#
# No necesita leer el .env en bash: cada volcado se hace dentro del propio
# contenedor, usando las variables de entorno que ya tiene (evita problemas
# si alguna clave del .env contiene un "$").
set -e

cd "$(dirname "$0")"

CARPETA_REMOTA="${RCLONE_REMOTE:-gdrive:NuevoHorizonte-Backups}"
FECHA=$(date +%Y%m%d_%H%M%S)
TMP=$(mktemp -d)
PAQUETE="respaldo_${FECHA}.tar.gz"

echo "[$(date)] Respaldando PostgreSQL (ERP)..."
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$TMP/postgres.sql.gz"

echo "[$(date)] Respaldando MySQL (osTicket)..."
docker compose exec -T osticket_db sh -c 'exec mysqldump -u "$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' | gzip > "$TMP/osticket.sql.gz"

echo "[$(date)] Respaldando archivos subidos (promociones/agencias)..."
docker compose exec -T backend tar czf - -C /app/uploads . > "$TMP/backend_uploads.tar.gz" 2>/dev/null || echo "  (sin archivos subidos todavia, se omite)"

echo "[$(date)] Respaldando workflows de n8n..."
docker compose exec -T n8n tar czf - -C /home/node/.n8n . > "$TMP/n8n_data.tar.gz" 2>/dev/null || echo "  (no se pudo respaldar n8n, se omite)"

echo "[$(date)] Copiando .env (contiene claves; el paquete final no debe compartirse)..."
cp .env "$TMP/env.bak"

echo "[$(date)] Empaquetando..."
tar czf "/tmp/$PAQUETE" -C "$TMP" .
rm -rf "$TMP"

echo "[$(date)] Subiendo a $CARPETA_REMOTA ..."
rclone copy "/tmp/$PAQUETE" "$CARPETA_REMOTA" --progress

echo "[$(date)] Limpiando copia local..."
rm -f "/tmp/$PAQUETE"

echo "[$(date)] Borrando respaldos remotos de mas de 14 dias..."
rclone delete "$CARPETA_REMOTA" --min-age 14d

echo "[$(date)] Listo: $PAQUETE"
