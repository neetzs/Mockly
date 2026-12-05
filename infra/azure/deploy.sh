#!/usr/bin/env bash
# Deploy de Mockly en Azure. Se puede correr de nuevo: crea lo que falta y actualiza API y front.
#
#   Front  → Azure Container Apps (frontend/Dockerfile: nginx con los estáticos de Vite)
#   API    → Azure Container Apps (escala a 0 cuando no se usa; 1 réplica máx. por SignalR)
#   Imagen → Azure Container Registry (Basic), compilada en local con podman (Students no permite ACR Tasks)
#   Base   → Azure Database for PostgreSQL Flexible Server (B1ms)
#
# Requisitos: `az login` hecho y OPENAI_API_KEY en el entorno, en .deploy.env o en los user-secrets de la API.
# La suscripción Azure for Students solo permite algunas regiones (y no Static Web Apps): brazilsouth es la más cercana.
# Uso:  OPENAI_API_KEY=sk-... infra/azure/deploy.sh
#       MIN_REPLICAS=1 infra/azure/deploy.sh   # el día de la demo, para evitar el arranque en frío
set -euo pipefail

cd "$(dirname "$0")/../.."
ENV_FILE=infra/azure/.deploy.env

# Secretos generados una sola vez y guardados localmente (gitignored): si se regeneraran,
# la password de Postgres dejaría de coincidir con la del servidor ya creado.
if [[ ! -f $ENV_FILE ]]; then
  umask 077
  cat > "$ENV_FILE" <<EOF
SUFFIX=$(openssl rand -hex 3)
PG_PASSWORD=Mk$(openssl rand -hex 16)
JWT_SECRET_KEY=$(openssl rand -base64 48)
EOF
fi
set -a; source "$ENV_FILE"; set +a

# Si no viene por entorno, se toma la misma key que usa la API en local (dotnet user-secrets).
OPENAI_API_KEY=${OPENAI_API_KEY:-$(dotnet user-secrets list --project backend/src/WebApi 2>/dev/null | sed -n 's/^OpenAI:ApiKey = //p')}
: "${OPENAI_API_KEY:?Definí OPENAI_API_KEY (en el entorno o en $ENV_FILE)}"
LOCATION=${LOCATION:-brazilsouth}
MIN_REPLICAS=${MIN_REPLICAS:-0}
RG=mockly-rg
ACR=mocklyacr$SUFFIX
PG=mockly-pg-$SUFFIX
CAE=mockly-env
API=mockly-api
WEB=mockly-web
PG_USER=mockly_admin
TAG=$(git rev-parse --short HEAD)

# Las imágenes se compilan desde una copia limpia del commit actual: se deploya lo commiteado, no cambios a medias.
SRC=$(mktemp -d)
trap 'rm -rf "$SRC"' EXIT
git archive HEAD backend frontend | tar -x -C "$SRC"

exists() { "$@" --output none 2>/dev/null; }
step() { echo -e "\n==> $*"; }

step "Extensión y proveedores"
az extension add --name containerapp --upgrade --only-show-errors
for ns in Microsoft.App Microsoft.OperationalInsights Microsoft.ContainerRegistry Microsoft.DBforPostgreSQL; do
  az provider register --namespace "$ns" --wait --output none
done

step "Grupo de recursos $RG"
exists az group show -n "$RG" || az group create --name "$RG" --location "$LOCATION" --output none

step "PostgreSQL $PG ($LOCATION; la primera vez tarda ~5-10 min)"
if ! exists az postgres flexible-server show -g "$RG" -n "$PG"; then
  # --public-access 0.0.0.0 = solo servicios de Azure (Container Apps) pueden conectarse.
  az postgres flexible-server create -g "$RG" -n "$PG" --location "$LOCATION" \
    --tier Burstable --sku-name Standard_B1ms --storage-size 32 --version 17 \
    --admin-user "$PG_USER" --admin-password "$PG_PASSWORD" \
    --public-access 0.0.0.0 --yes --output none
fi
exists az postgres flexible-server db show -g "$RG" --server-name "$PG" --name mockly_db ||
  az postgres flexible-server db create -g "$RG" --server-name "$PG" --name mockly_db --output none
CONNECTION="Host=$PG.postgres.database.azure.com;Database=mockly_db;Username=$PG_USER;Password=$PG_PASSWORD;SSL Mode=Require"

step "Registry $ACR y entorno $CAE"
exists az acr show -g "$RG" -n "$ACR" ||
  az acr create -g "$RG" -n "$ACR" --location "$LOCATION" --sku Basic --admin-enabled true --output none
exists az containerapp env show -g "$RG" -n "$CAE" ||
  az containerapp env create -g "$RG" -n "$CAE" --location "$LOCATION" --output none

# Las URLs se conocen antes de crear las apps (<app>.<dominio del entorno>): la API necesita
# la del front para el CORS y el front necesita la de la API al compilar.
DOMAIN=$(az containerapp env show -g "$RG" -n "$CAE" --query properties.defaultDomain -o tsv)
API_URL="https://$API.$DOMAIN"
WEB_URL="https://$WEB.$DOMAIN"

# deploy_app <nombre> <imagen> <puerto> <cpu> <memoria> [args extra de create/update...]
deploy_app() {
  local name=$1 image=$2 port=$3 cpu=$4 memory=$5; shift 5
  if exists az containerapp show -g "$RG" -n "$name"; then
    az containerapp update -g "$RG" -n "$name" --image "$image" \
      --min-replicas "$MIN_REPLICAS" --max-replicas 1 "$@" --output none
  else
    az containerapp create -g "$RG" -n "$name" --environment "$CAE" --image "$image" \
      --registry-server "$ACR.azurecr.io" \
      --registry-username "$(az acr credential show -n "$ACR" --query username -o tsv)" \
      --registry-password "$(az acr credential show -n "$ACR" --query 'passwords[0].value' -o tsv)" \
      --ingress external --target-port "$port" --cpu "$cpu" --memory "$memory" \
      --min-replicas "$MIN_REPLICAS" --max-replicas 1 "$@" --output none
  fi
}

# build_push <imagen> <carpeta> [args de build...]
build_push() {
  local image=$ACR.azurecr.io/$1:$TAG dir=$2; shift 2
  podman build --quiet -t "$image" "$@" "$dir" >/dev/null
  podman push --quiet "$image"
}
az acr credential show -n "$ACR" --query "passwords[0].value" -o tsv |
  podman login "$ACR.azurecr.io" -u "$(az acr credential show -n "$ACR" --query username -o tsv)" --password-stdin >/dev/null

step "API: imagen $TAG y Container App $API"
build_push mockly-api "$SRC/backend"
SECRETS=(db="$CONNECTION" jwt="$JWT_SECRET_KEY" openai="$OPENAI_API_KEY")
ENV_VARS=(
  ConnectionStrings__DefaultConnection=secretref:db
  Jwt__SecretKey=secretref:jwt
  OpenAI__ApiKey=secretref:openai
  Cors__AllowedOrigins__0="$WEB_URL"
  # Una sola réplica: migrar al arrancar es seguro, y el seed deja las cuentas demo para la presentación.
  Database__MigrateOnStartup=true
  Database__SeedDemoData=true
)
if exists az containerapp show -g "$RG" -n "$API"; then
  az containerapp secret set -g "$RG" -n "$API" --secrets "${SECRETS[@]}" --output none
  deploy_app "$API" "$ACR.azurecr.io/mockly-api:$TAG" 8080 0.5 1Gi --set-env-vars "${ENV_VARS[@]}"
else
  deploy_app "$API" "$ACR.azurecr.io/mockly-api:$TAG" 8080 0.5 1Gi --secrets "${SECRETS[@]}" --env-vars "${ENV_VARS[@]}"
fi

step "Health check de la API (el primer arranque puede tardar)"
curl -fsS --retry 12 --retry-delay 10 --retry-all-errors "$API_URL/health" && echo

step "Front: imagen $TAG (con la URL de la API) y Container App $WEB"
build_push mockly-web "$SRC/frontend" --build-arg VITE_API_BASE_URL="$API_URL/api/v1"
deploy_app "$WEB" "$ACR.azurecr.io/mockly-web:$TAG" 80 0.25 0.5Gi
curl -fsS --retry 12 --retry-delay 10 --retry-all-errors -o /dev/null "$WEB_URL/login"

echo -e "\nListo.\n  Front: $WEB_URL\n  API:   $API_URL  (health: $API_URL/health)"
