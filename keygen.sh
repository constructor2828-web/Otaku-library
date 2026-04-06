#!/bin/bash
# Keygen for Otaku Library
# Generates a random 12-character alphanumeric key and registers it on the server.
# Requires admin authentication.

# Configuration
SERVER_URL="http://localhost:3000"
AUTH_ENDPOINT="$SERVER_URL/api/auth/login"
REGISTER_ENDPOINT="$SERVER_URL/api/admin/register"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "=========================================="
echo "   Otaku Library - Key Generator"
echo "=========================================="
echo ""

# Check for credentials file
CRED_FILE="$HOME/.otakulib_credentials"
if [ -f "$CRED_FILE" ]; then
    source "$CRED_FILE"
fi

# Login prompt if credentials not provided
if [ -z "$ADMIN_USER" ] || [ -z "$ADMIN_PASS" ]; then
    echo -e "${YELLOW}Introduce las credenciales de administrador:${NC}"
    read -p "Usuario: " ADMIN_USER
    read -s -p "Contraseña: " ADMIN_PASS
    echo ""
    echo ""
    
    # Option to save credentials
    read -p "¿Guardar credenciales? (s/n): " SAVE
    if [ "$SAVE" = "s" ] || [ "$SAVE" = "S" ]; then
        echo "ADMIN_USER=\"$ADMIN_USER\"" > "$CRED_FILE"
        echo "ADMIN_PASS=\"$ADMIN_PASS\"" >> "$CRED_FILE"
        chmod 600 "$CRED_FILE"
        echo -e "${GREEN}Credenciales guardadas en ~/.otakulib_credentials${NC}"
    fi
fi

# Login to get token
echo -e "${YELLOW}Autenticando con el servidor...${NC}"
LOGIN_RESPONSE=$(curl -s -X POST -H "Content-Type: application/json" \
    -d "{\"username\":\"$ADMIN_USER\",\"password\":\"$ADMIN_PASS\"}" \
    "$AUTH_ENDPOINT")

if [[ $LOGIN_RESPONSE == *"\"success\":true"* ]]; then
    TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    USER_ROLE=$(echo $LOGIN_RESPONSE | grep -o '"role":"[^"]*"' | cut -d'"' -f4)
    
    if [ "$USER_ROLE" != "admin" ]; then
        echo -e "${RED}❌ ERROR: Necesitas ser administrador para generar claves.${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ Autenticación exitosa como $USER_ROLE${NC}"
else
    echo -e "${RED}❌ ERROR: Credenciales inválidas.${NC}"
    echo "Respuesta: $LOGIN_RESPONSE"
    exit 1
fi

# Generate random key
echo -e "${YELLOW}Generando nueva clave...${NC}"
KEY=$(cat /dev/urandom | tr -dc 'A-Z0-9' | fold -w 12 | head -n 1)

if [ -z "$KEY" ]; then
    KEY=$(openssl rand -hex 6 | tr '[:lower:]' '[:upper:]')
fi

# Register on server with auth token
echo -e "${YELLOW}Registrando clave en el servidor...${NC}"
REGISTER_RESPONSE=$(curl -s -X POST \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"code\":\"$KEY\"}" \
    "$REGISTER_ENDPOINT")

if [[ $REGISTER_RESPONSE == *"\"success\":true"* ]]; then
    echo ""
    echo "=========================================="
    echo -e "${GREEN}✅ EXITO: Nueva clave registrada${NC}"
    echo -e "${GREEN}TU NUEVA CLAVE: ${YELLOW}$KEY${NC}"
    echo "=========================================="
    echo ""
    echo "Comparte esta clave con los usuarios para"
    echo "desbloquear el contenido premium."
else
    echo -e "${RED}❌ ERROR: No se pudo registrar la clave.${NC}"
    echo "Respuesta: $REGISTER_RESPONSE"
    exit 1
fi
